import { serverEnv } from '../config/env.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  LiteratureSearchResponse,
  PublicationTypeFilter,
  ScholarlyArticle,
} from '../../types/index.ts';
import type { LiteratureSearchInput } from '../../validation/schemas.ts';

const CROSSREF_WORKS_URL = 'https://api.crossref.org/works';

interface CrossrefAuthor {
  given?: string;
  family?: string;
  name?: string;
}

interface CrossrefDatePart {
  'date-parts'?: Array<Array<number | string>>;
}

interface CrossrefWork {
  DOI?: string;
  title?: string[];
  author?: CrossrefAuthor[];
  'container-title'?: string[];
  publisher?: string;
  volume?: string;
  issue?: string;
  page?: string;
  URL?: string;
  abstract?: string;
  type?: string;
  subject?: string[];
  license?: Array<{ URL?: string; 'content-version'?: string }>;
  link?: Array<{ URL?: string; 'content-type'?: string; 'intended-application'?: string }>;
  'is-referenced-by-count'?: number;
  issued?: CrossrefDatePart;
  published?: CrossrefDatePart;
  'published-print'?: CrossrefDatePart;
  'published-online'?: CrossrefDatePart;
}

interface CrossrefListPayload {
  message?: {
    'total-results'?: number;
    items?: CrossrefWork[];
  };
}

interface CrossrefSinglePayload {
  message?: CrossrefWork;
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
 * Strips Crossref JATS/XML tags from real returned abstracts without altering meaning.
 * Returns null if no abstract text is present.
 */
function stripJatsAbstract(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const cleaned = raw
    .replace(/<jats:title[^>]*>.*?<\/jats:title>/gis, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

function extractPublicationDate(work: CrossrefWork): {
  year: number | null;
  publicationDate: string | null;
} {
  const candidates = [
    work.issued,
    work.published,
    work['published-online'],
    work['published-print'],
  ];
  for (const cand of candidates) {
    const parts = cand?.['date-parts']?.[0];
    if (parts && parts.length > 0) {
      const yearNum = Number(parts[0]);
      if (Number.isInteger(yearNum) && yearNum >= 1500 && yearNum <= 2100) {
        const month =
          parts.length > 1 ? String(Number(parts[1])).padStart(2, '0') : null;
        const day =
          parts.length > 2 ? String(Number(parts[2])).padStart(2, '0') : null;
        const publicationDate = month
          ? day
            ? `${yearNum}-${month}-${day}`
            : `${yearNum}-${month}`
          : String(yearNum);
        return { year: yearNum, publicationDate };
      }
    }
  }
  return { year: null, publicationDate: null };
}

function buildCrossrefHeaders(): Record<string, string> {
  const mailto = serverEnv.integrations.crossrefMailto;
  const ua = mailto
    ? `GNEXIA-Academic-Platform/1.0 (mailto:${mailto})`
    : 'GNEXIA-Academic-Platform/1.0';
  return {
    Accept: 'application/json',
    'User-Agent': ua,
  };
}

function mapPublicationTypeToCrossref(type: PublicationTypeFilter): string | null {
  switch (type) {
    case 'journal-article':
      return 'journal-article';
    case 'proceedings-article':
      return 'proceedings-article';
    case 'book-chapter':
      return 'book-chapter';
    case 'book':
      return 'book';
    case 'preprint':
      return 'posted-content';
    case 'dissertation':
      return 'dissertation';
    case 'all':
    default:
      return null;
  }
}

export function normalizeCrossrefWork(work: CrossrefWork): ScholarlyArticle {
  const rawTitle = Array.isArray(work.title) ? work.title[0] : undefined;
  const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : 'Untitled record';

  const authors: string[] = (work.author ?? [])
    .map((a) => {
      if (a.name && a.name.trim()) return a.name.trim();
      const parts = [a.given?.trim(), a.family?.trim()].filter(Boolean);
      return parts.join(' ');
    })
    .filter((name) => name.length > 0);

  const { year, publicationDate } = extractPublicationDate(work);
  const doi = typeof work.DOI === 'string' && work.DOI.trim() ? work.DOI.trim() : null;
  const journal =
    Array.isArray(work['container-title']) && typeof work['container-title'][0] === 'string'
      ? work['container-title'][0].trim() || null
      : null;

  const publisher =
    typeof work.publisher === 'string' && work.publisher.trim() ? work.publisher.trim() : null;

  const licenseUrl = sanitizeHttpUrl(work.license?.[0]?.URL);
  const isKnownOpenLicense = Boolean(
    licenseUrl &&
      (/creativecommons\.org/i.test(licenseUrl) ||
        /open/i.test(work.license?.[0]?.['content-version'] ?? '')),
  );
  const pdfLink =
    work.link?.find((l) => l['content-type'] === 'application/pdf')?.URL ?? null;

  const safeUrl =
    sanitizeHttpUrl(work.URL) ?? (doi ? `https://doi.org/${encodeURIComponent(doi)}` : null);

  return {
    externalId: doi ?? `crossref:${title.slice(0, 64)}:${year ?? 'nd'}`,
    source: 'crossref',
    title,
    authors,
    year,
    publicationDate,
    journal,
    publisher,
    volume: typeof work.volume === 'string' && work.volume.trim() ? work.volume.trim() : null,
    issue: typeof work.issue === 'string' && work.issue.trim() ? work.issue.trim() : null,
    pages: typeof work.page === 'string' && work.page.trim() ? work.page.trim() : null,
    doi,
    url: safeUrl,
    abstract: stripJatsAbstract(work.abstract),
    publicationType: typeof work.type === 'string' && work.type.trim() ? work.type.trim() : null,
    discipline:
      Array.isArray(work.subject) && work.subject.length > 0
        ? work.subject.slice(0, 3).join(', ')
        : null,
    // Crossref does not consistently provide OA flags; only mark true when an explicit open license is present.
    isOpenAccess: isKnownOpenLicense ? true : null,
    openAccessStatus: isKnownOpenLicense ? 'open_license' : null,
    openAccessUrl: isKnownOpenLicense ? sanitizeHttpUrl(pdfLink) ?? safeUrl : null,
    citationCount:
      typeof work['is-referenced-by-count'] === 'number'
        ? work['is-referenced-by-count']
        : null,
  };
}

export async function searchCrossref(
  input: LiteratureSearchInput,
): Promise<LiteratureSearchResponse> {
  const params = new URLSearchParams();
  const offset = (input.page - 1) * input.pageSize;

  params.set('rows', String(input.pageSize));
  params.set('offset', String(offset));

  if (serverEnv.integrations.crossrefMailto) {
    params.set('mailto', serverEnv.integrations.crossrefMailto);
  }

  const trimmedQuery = input.q.trim();
  const filters: string[] = [];

  if (trimmedQuery) {
    switch (input.searchField) {
      case 'title':
        params.set('query.title', trimmedQuery);
        break;
      case 'author':
        params.set('query.author', trimmedQuery);
        break;
      case 'journal':
        params.set('query.container-title', trimmedQuery);
        break;
      case 'year': {
        const yearNum = Number(trimmedQuery);
        if (Number.isInteger(yearNum) && yearNum >= 1500 && yearNum <= 2100) {
          filters.push(`from-pub-date:${yearNum}`, `until-pub-date:${yearNum}`);
        } else {
          params.set('query.bibliographic', trimmedQuery);
        }
        break;
      }
      case 'topic':
      case 'keywords':
      default:
        params.set('query.bibliographic', trimmedQuery);
        break;
    }
  }

  if (input.author && input.searchField !== 'author') {
    params.set('query.author', input.author);
  }
  if (input.journal && input.searchField !== 'journal') {
    params.set('query.container-title', input.journal);
  }
  if (input.discipline) {
    const existing = params.get('query.bibliographic');
    params.set(
      'query.bibliographic',
      existing ? `${existing} ${input.discipline}` : input.discipline,
    );
  }

  if (input.yearFrom) filters.push(`from-pub-date:${input.yearFrom}`);
  if (input.yearTo) filters.push(`until-pub-date:${input.yearTo}`);

  const crType = mapPublicationTypeToCrossref(input.publicationType);
  if (crType) filters.push(`type:${crType}`);

  if (input.openAccessOnly) {
    filters.push('has-license:true');
  }

  if (filters.length > 0) {
    params.set('filter', filters.join(','));
  }

  switch (input.sort) {
    case 'newest':
      params.set('sort', 'published');
      params.set('order', 'desc');
      break;
    case 'oldest':
      params.set('sort', 'published');
      params.set('order', 'asc');
      break;
    case 'citations':
      params.set('sort', 'is-referenced-by-count');
      params.set('order', 'desc');
      break;
    case 'relevance':
    default:
      params.set('sort', 'score');
      params.set('order', 'desc');
      break;
  }

  let response: Response;
  try {
    response = await fetch(`${CROSSREF_WORKS_URL}?${params.toString()}`, {
      method: 'GET',
      headers: buildCrossrefHeaders(),
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    console.error('[Crossref] Network error:', error);
    throw new HttpError(
      502,
      'Could not reach the Crossref API right now. Please retry shortly.',
      'CROSSREF_UNREACHABLE',
    );
  }

  if (response.status === 429) {
    throw new HttpError(
      429,
      'Crossref rate limit reached. Please wait a moment and retry.',
      'CROSSREF_RATE_LIMITED',
    );
  }

  if (!response.ok) {
    console.error(`[Crossref] Upstream HTTP ${response.status}`);
    throw new HttpError(
      502,
      `Crossref returned HTTP ${response.status}. Please refine your query or retry.`,
      'CROSSREF_ERROR',
    );
  }

  const payload = (await response.json()) as CrossrefListPayload;
  const rawItems = payload.message?.items ?? [];
  const total =
    typeof payload.message?.['total-results'] === 'number'
      ? payload.message['total-results']
      : rawItems.length;

  const items = rawItems.map(normalizeCrossrefWork);

  return {
    source: 'crossref',
    query: trimmedQuery,
    searchField: input.searchField,
    total,
    page: input.page,
    pageSize: input.pageSize,
    hasMore: offset + items.length < total && input.page < 50,
    items,
    notes: input.openAccessOnly
      ? 'Crossref filters open-access results by license metadata (has-license). Switch to OpenAlex for full open-access status filtering.'
      : undefined,
  };
}

export async function getCrossrefWorkByDoi(doi: string): Promise<ScholarlyArticle | null> {
  const params = new URLSearchParams();
  if (serverEnv.integrations.crossrefMailto) {
    params.set('mailto', serverEnv.integrations.crossrefMailto);
  }
  const suffix = params.toString() ? `?${params.toString()}` : '';
  const url = `${CROSSREF_WORKS_URL}/${encodeURIComponent(doi)}${suffix}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: buildCrossrefHeaders(),
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    console.error('[Crossref] DOI lookup network error:', error);
    throw new HttpError(
      502,
      'Could not reach Crossref to resolve this DOI. Please retry shortly.',
      'CROSSREF_UNREACHABLE',
    );
  }

  if (response.status === 404) {
    return null;
  }

  if (response.status === 429) {
    throw new HttpError(
      429,
      'Crossref rate limit reached. Please wait a moment and retry.',
      'CROSSREF_RATE_LIMITED',
    );
  }

  if (!response.ok) {
    throw new HttpError(
      502,
      `Crossref returned HTTP ${response.status} while resolving DOI.`,
      'CROSSREF_ERROR',
    );
  }

  const payload = (await response.json()) as CrossrefSinglePayload;
  if (!payload.message) return null;
  return normalizeCrossrefWork(payload.message);
}
