import { serverEnv } from '../config/env.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  LiteratureSearchResponse,
  PublicationTypeFilter,
  ScholarlyArticle,
} from '../../types/index.ts';
import type { LiteratureSearchInput } from '../../validation/schemas.ts';

const OPENALEX_WORKS_URL = 'https://api.openalex.org/works';

interface OpenAlexAuthorship {
  author?: {
    display_name?: string | null;
  } | null;
}

interface OpenAlexWork {
  id?: string;
  doi?: string | null;
  title?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  publication_date?: string | null;
  type?: string | null;
  cited_by_count?: number | null;
  authorships?: OpenAlexAuthorship[];
  primary_location?: {
    landing_page_url?: string | null;
    pdf_url?: string | null;
    source?: {
      display_name?: string | null;
      host_organization_name?: string | null;
    } | null;
  } | null;
  best_oa_location?: {
    landing_page_url?: string | null;
    pdf_url?: string | null;
  } | null;
  open_access?: {
    is_oa?: boolean;
    oa_status?: string | null;
    oa_url?: string | null;
  } | null;
  biblio?: {
    volume?: string | null;
    issue?: string | null;
    first_page?: string | null;
    last_page?: string | null;
  } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
  primary_topic?: {
    display_name?: string | null;
    field?: {
      display_name?: string | null;
    } | null;
  } | null;
}

interface OpenAlexListPayload {
  meta?: {
    count?: number;
    page?: number;
    per_page?: number;
  };
  results?: OpenAlexWork[];
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Reconstructs plain abstract text directly from OpenAlex's inverted index.
 * Returns null when OpenAlex does not provide an abstract.
 */
function reconstructAbstract(index: Record<string, number[]> | null | undefined): string | null {
  if (!index || typeof index !== 'object') return null;
  const words: Array<{ pos: number; word: string }> = [];
  for (const [word, positions] of Object.entries(index)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === 'number' && Number.isInteger(pos) && pos >= 0 && pos < 5000) {
        words.push({ pos, word });
      }
    }
  }
  if (words.length === 0) return null;
  words.sort((a, b) => a.pos - b.pos);
  const text = words.map((item) => item.word).join(' ').trim();
  return text.length > 0 ? text : null;
}

function stripDoiPrefix(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const stripped = raw
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();
  return stripped.length > 0 ? stripped : null;
}

function mapPublicationTypeToOpenAlex(type: PublicationTypeFilter): string | null {
  switch (type) {
    case 'journal-article':
      return 'article';
    case 'proceedings-article':
      return 'proceedings-article';
    case 'book-chapter':
      return 'book-chapter';
    case 'book':
      return 'book';
    case 'preprint':
      return 'preprint';
    case 'dissertation':
      return 'dissertation';
    case 'all':
    default:
      return null;
  }
}

function buildHeaders(): Record<string, string> {
  const mailto = serverEnv.integrations.openalexMailto;
  return {
    Accept: 'application/json',
    'User-Agent': mailto
      ? `GNEXIA-Academic-Platform/1.0 (mailto:${mailto})`
      : 'GNEXIA-Academic-Platform/1.0',
  };
}

export function normalizeOpenAlexWork(work: OpenAlexWork): ScholarlyArticle {
  const title =
    typeof work.title === 'string' && work.title.trim()
      ? work.title.trim()
      : typeof work.display_name === 'string' && work.display_name.trim()
        ? work.display_name.trim()
        : 'Untitled record';

  const authors = (work.authorships ?? [])
    .map((a) => a.author?.display_name?.trim() ?? '')
    .filter((name) => name.length > 0);

  const doi = stripDoiPrefix(work.doi);
  const year = typeof work.publication_year === 'number' ? work.publication_year : null;
  const publicationDate =
    typeof work.publication_date === 'string' && work.publication_date.trim()
      ? work.publication_date.trim()
      : year
        ? String(year)
        : null;

  const journal = work.primary_location?.source?.display_name?.trim() || null;
  const publisher = work.primary_location?.source?.host_organization_name?.trim() || null;

  const firstPage = work.biblio?.first_page?.trim() ?? '';
  const lastPage = work.biblio?.last_page?.trim() ?? '';
  const pages = firstPage ? (lastPage ? `${firstPage}-${lastPage}` : firstPage) : null;

  const isOa = typeof work.open_access?.is_oa === 'boolean' ? work.open_access.is_oa : null;
  const oaUrl =
    sanitizeHttpUrl(work.best_oa_location?.pdf_url) ??
    sanitizeHttpUrl(work.open_access?.oa_url) ??
    sanitizeHttpUrl(work.best_oa_location?.landing_page_url) ??
    null;

  const landingUrl =
    sanitizeHttpUrl(work.primary_location?.landing_page_url) ??
    (doi ? `https://doi.org/${encodeURIComponent(doi)}` : null) ??
    sanitizeHttpUrl(work.id);

  const disciplineParts = [
    work.primary_topic?.field?.display_name?.trim(),
    work.primary_topic?.display_name?.trim(),
  ].filter(Boolean);

  return {
    externalId: work.id ?? doi ?? `openalex:${title.slice(0, 64)}:${year ?? 'nd'}`,
    source: 'openalex',
    title,
    authors,
    year,
    publicationDate,
    journal,
    publisher,
    volume: work.biblio?.volume?.trim() || null,
    issue: work.biblio?.issue?.trim() || null,
    pages,
    doi,
    url: landingUrl,
    abstract: reconstructAbstract(work.abstract_inverted_index),
    publicationType: typeof work.type === 'string' && work.type.trim() ? work.type.trim() : null,
    discipline: disciplineParts.length > 0 ? disciplineParts.join(' · ') : null,
    isOpenAccess: isOa,
    openAccessStatus: work.open_access?.oa_status?.trim() || null,
    openAccessUrl: oaUrl,
    citationCount: typeof work.cited_by_count === 'number' ? work.cited_by_count : null,
  };
}

export async function searchOpenAlex(
  input: LiteratureSearchInput,
): Promise<LiteratureSearchResponse> {
  const params = new URLSearchParams();
  params.set('page', String(input.page));
  params.set('per-page', String(input.pageSize));

  if (serverEnv.integrations.openalexMailto) {
    params.set('mailto', serverEnv.integrations.openalexMailto);
  }

  const trimmedQuery = input.q.trim();
  const filters: string[] = [];

  if (trimmedQuery) {
    switch (input.searchField) {
      case 'title':
        filters.push(`title.search:${trimmedQuery.replace(/[,:]/g, ' ')}`);
        break;
      case 'author':
        filters.push(`raw_author_name.search:${trimmedQuery.replace(/[,:]/g, ' ')}`);
        break;
      case 'journal':
        params.set('search', trimmedQuery);
        break;
      case 'year': {
        const yearNum = Number(trimmedQuery);
        if (Number.isInteger(yearNum) && yearNum >= 1500 && yearNum <= 2100) {
          filters.push(`publication_year:${yearNum}`);
        } else {
          params.set('search', trimmedQuery);
        }
        break;
      }
      case 'topic':
      case 'keywords':
      default:
        params.set('search', trimmedQuery);
        break;
    }
  }

  if (input.author && input.searchField !== 'author') {
    filters.push(`raw_author_name.search:${input.author.replace(/[,:]/g, ' ')}`);
  }
  if (input.journal && input.searchField !== 'journal') {
    const existing = params.get('search');
    params.set('search', existing ? `${existing} ${input.journal}` : input.journal);
  }
  if (input.discipline) {
    const existing = params.get('search');
    params.set('search', existing ? `${existing} ${input.discipline}` : input.discipline);
  }

  if (input.yearFrom && input.yearTo) {
    filters.push(`publication_year:${input.yearFrom}-${input.yearTo}`);
  } else if (input.yearFrom) {
    filters.push(`from_publication_date:${input.yearFrom}-01-01`);
  } else if (input.yearTo) {
    filters.push(`to_publication_date:${input.yearTo}-12-31`);
  }

  const oaType = mapPublicationTypeToOpenAlex(input.publicationType);
  if (oaType) {
    filters.push(`type:${oaType}`);
  }

  if (input.openAccessOnly) {
    filters.push('is_oa:true');
  }

  if (filters.length > 0) {
    params.set('filter', filters.join(','));
  }

  switch (input.sort) {
    case 'newest':
      params.set('sort', 'publication_date:desc');
      break;
    case 'oldest':
      params.set('sort', 'publication_date:asc');
      break;
    case 'citations':
      params.set('sort', 'cited_by_count:desc');
      break;
    case 'relevance':
    default:
      if (params.has('search')) {
        params.set('sort', 'relevance_score:desc');
      } else {
        params.set('sort', 'cited_by_count:desc');
      }
      break;
  }

  let response: Response;
  try {
    response = await fetch(`${OPENALEX_WORKS_URL}?${params.toString()}`, {
      method: 'GET',
      headers: buildHeaders(),
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    console.error('[OpenAlex] Network error:', error);
    throw new HttpError(
      502,
      'Could not reach the OpenAlex API right now. Please retry shortly.',
      'OPENALEX_UNREACHABLE',
    );
  }

  if (response.status === 429) {
    throw new HttpError(
      429,
      'OpenAlex rate limit reached. Please wait a moment and retry.',
      'OPENALEX_RATE_LIMITED',
    );
  }

  if (!response.ok) {
    console.error(`[OpenAlex] Upstream HTTP ${response.status}`);
    throw new HttpError(
      502,
      `OpenAlex returned HTTP ${response.status}. Please refine your query or retry.`,
      'OPENALEX_ERROR',
    );
  }

  const payload = (await response.json()) as OpenAlexListPayload;
  const results = payload.results ?? [];
  const total = typeof payload.meta?.count === 'number' ? payload.meta.count : results.length;
  const items = results.map(normalizeOpenAlexWork);

  return {
    source: 'openalex',
    query: trimmedQuery,
    searchField: input.searchField,
    total,
    page: input.page,
    pageSize: input.pageSize,
    hasMore: input.page * input.pageSize < total && input.page < 50,
    items,
  };
}

export async function getOpenAlexWorkByDoi(doi: string): Promise<ScholarlyArticle | null> {
  const params = new URLSearchParams();
  if (serverEnv.integrations.openalexMailto) {
    params.set('mailto', serverEnv.integrations.openalexMailto);
  }
  const suffix = params.toString() ? `?${params.toString()}` : '';
  const url = `${OPENALEX_WORKS_URL}/https://doi.org/${encodeURIComponent(doi)}${suffix}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: buildHeaders(),
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    console.error('[OpenAlex] DOI lookup network error:', error);
    return null;
  }

  if (response.status === 404 || !response.ok) {
    return null;
  }

  const work = (await response.json()) as OpenAlexWork;
  if (!work || !work.id) return null;
  return normalizeOpenAlexWork(work);
}
