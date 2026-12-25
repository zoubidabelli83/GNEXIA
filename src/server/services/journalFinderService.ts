import { DEFAULT_MODEL, getGeminiClient } from './aiService.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  JournalCandidate,
  JournalMatchResponse,
  JournalMatchSuggestion,
  PublicationModel,
  SupportedLocale,
} from '../../types/index.ts';
import type { JournalMatchInput, JournalSearchInput } from '../../validation/schemas.ts';

const OPENALEX_SOURCES_URL = 'https://api.openalex.org/sources';

interface OpenAlexSourceTopic {
  display_name?: string | null;
}

interface OpenAlexSource {
  id?: string | null;
  display_name?: string | null;
  issn_l?: string | null;
  issn?: string[] | null;
  host_organization_name?: string | null;
  homepage_url?: string | null;
  country_code?: string | null;
  is_oa?: boolean | null;
  is_in_doaj?: boolean | null;
  apc_usd?: number | null;
  works_count?: number | null;
  type?: string | null;
  updated_date?: string | null;
  topics?: OpenAlexSourceTopic[] | null;
}

interface OpenAlexSourcesPayload {
  meta?: {
    count?: number;
  };
  results?: OpenAlexSource[];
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

function inferPublicationModel(src: OpenAlexSource): PublicationModel {
  if (src.is_oa === true) {
    if (typeof src.apc_usd === 'number' && src.apc_usd === 0) return 'diamond_oa';
    if (typeof src.apc_usd === 'number' && src.apc_usd > 0) return 'gold_oa';
    return 'gold_oa';
  }
  if (src.is_oa === false) {
    return 'subscription';
  }
  return 'unknown';
}

function mapOpenAlexSource(src: OpenAlexSource): JournalCandidate | null {
  const id = typeof src.id === 'string' ? src.id.trim() : '';
  const title = typeof src.display_name === 'string' ? src.display_name.trim() : '';
  if (!id || !title) return null;

  const issns = Array.isArray(src.issn)
    ? src.issn.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    : [];
  const primaryIssn =
    typeof src.issn_l === 'string' && src.issn_l.trim() ? src.issn_l.trim() : (issns[0] ?? null);

  const subjectAreas = Array.isArray(src.topics)
    ? Array.from(
        new Set(
          src.topics
            .map((t) => (typeof t?.display_name === 'string' ? t.display_name.trim() : ''))
            .filter(Boolean),
        ),
      ).slice(0, 6)
    : [];

  const isOpenAccess = typeof src.is_oa === 'boolean' ? src.is_oa : null;
  const isInDoaj = typeof src.is_in_doaj === 'boolean' ? src.is_in_doaj : null;
  const publicationModel = inferPublicationModel(src);
  const openAccessPolicy =
    isOpenAccess === true
      ? 'Open Access (reported by OpenAlex)'
      : isOpenAccess === false
        ? 'Subscription / Non-OA (check official site for hybrid options)'
        : 'Not specified in OpenAlex';

  const indexingInfo =
    isInDoaj === true
      ? 'Listed in DOAJ (reported by OpenAlex). Verify Scopus, Web of Science, or PubMed indexing on the official journal website.'
      : 'Not confirmed in DOAJ via OpenAlex. Verify Scopus, Web of Science, PubMed, or other indexing directly on the official journal website.';

  const verifiedApc =
    typeof src.apc_usd === 'number' && Number.isFinite(src.apc_usd) && src.apc_usd >= 0
      ? Math.round(src.apc_usd)
      : null;

  const lastVerifiedAt =
    typeof src.updated_date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(src.updated_date)
      ? src.updated_date.slice(0, 10)
      : new Date().toISOString().slice(0, 10);

  return {
    openalexSourceId: id,
    title,
    publisher:
      typeof src.host_organization_name === 'string' && src.host_organization_name.trim()
        ? src.host_organization_name.trim()
        : null,
    issn: primaryIssn,
    issns,
    countryCode:
      typeof src.country_code === 'string' && src.country_code.trim()
        ? src.country_code.trim().toUpperCase()
        : null,
    websiteUrl: sanitizeHttpUrl(src.homepage_url),
    // OpenAlex does not reliably expose separate author-guidelines or submission endpoints;
    // users may verify and save official links in their shortlist.
    authorGuidelinesUrl: null,
    submissionUrl: null,
    subjectAreas,
    openAccessPolicy,
    isOpenAccess,
    isInDoaj,
    publicationModel,
    indexingInfo,
    apcUsd: verifiedApc,
    apcSource: verifiedApc !== null ? 'openalex' : null,
    worksCount:
      typeof src.works_count === 'number' && Number.isFinite(src.works_count)
        ? src.works_count
        : null,
    lastVerifiedAt,
    verificationStatus: 'verified_openalex',
  };
}

/**
 * Searches real scholarly journals from the free OpenAlex Sources API (no key required).
 */
export async function searchJournals(input: JournalSearchInput): Promise<{
  items: JournalCandidate[];
  total: number;
  dataSource: 'openalex';
  checkedAt: string;
}> {
  const queryTerms = [
    input.title,
    input.query,
    input.discipline,
    input.subjectArea,
    input.keywords,
    input.publisher,
  ]
    .map((v) => (v ?? '').trim())
    .filter(Boolean)
    .join(' ')
    .trim();

  const filters: string[] = ['type:journal'];
  if (input.openAccess === 'oa') filters.push('is_oa:true');
  if (input.openAccess === 'non_oa') filters.push('is_oa:false');
  if (input.indexing === 'doaj') filters.push('is_in_doaj:true');
  if (input.country && /^[a-zA-Z]{2}$/.test(input.country.trim())) {
    filters.push(`country_code:${input.country.trim().toUpperCase()}`);
  }
  if (input.publicationModel === 'gold_oa') {
    filters.push('is_oa:true');
  } else if (input.publicationModel === 'diamond_oa') {
    filters.push('is_oa:true');
    filters.push('apc_usd:0');
  } else if (input.publicationModel === 'subscription') {
    filters.push('is_oa:false');
  }

  const params = new URLSearchParams();
  if (queryTerms) {
    params.set('search', queryTerms);
  }
  params.set('filter', filters.join(','));
  params.set('per-page', String(Math.min(Math.max(input.perPage, 1), 25)));
  params.set('sort', queryTerms ? 'relevance_score:desc' : 'works_count:desc');

  const url = `${OPENALEX_SOURCES_URL}?${params.toString()}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'GNEXIA-Academic-Research-Platform/1.0 (https://gnexia.app)',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (response.status === 429) {
      return await fetchCrossrefJournalsFallback(queryTerms, input.perPage);
    }

    if (!response.ok) {
      throw new HttpError(
        502,
        `OpenAlex journal lookup returned status ${response.status}. Please retry in a moment.`,
        'OPENALEX_ERROR',
      );
    }

    const payload = (await response.json()) as OpenAlexSourcesPayload;
    const rawItems = Array.isArray(payload.results) ? payload.results : [];
    let mapped = rawItems
      .map(mapOpenAlexSource)
      .filter((item): item is JournalCandidate => item !== null);

    // Light post-filter for explicit publisher or author requirement string when requested
    if (input.publisher?.trim()) {
      const pubNeedle = input.publisher.trim().toLowerCase();
      const filteredPub = mapped.filter(
        (j) =>
          (j.publisher ?? '').toLowerCase().includes(pubNeedle) ||
          j.title.toLowerCase().includes(pubNeedle),
      );
      if (filteredPub.length > 0) mapped = filteredPub;
    }

    if (input.publicationModel === 'hybrid') {
      // OpenAlex does not reliably distinguish hybrid from closed subscription, so keep non-OA
      // candidates and label clearly for official verification.
      mapped = mapped.filter((j) => j.isOpenAccess === false || j.isOpenAccess === null);
    }

    return {
      items: mapped,
      total: Number(payload.meta?.count ?? mapped.length),
      dataSource: 'openalex',
      checkedAt: new Date().toISOString().slice(0, 10),
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('[JournalFinder] OpenAlex sources request failed:', error);
    try {
      return await fetchCrossrefJournalsFallback(queryTerms, input.perPage);
    } catch {
      throw new HttpError(
        502,
        'Unable to reach OpenAlex or Crossref journal directories right now. Please try again shortly.',
        'JOURNAL_DIRECTORY_UNREACHABLE',
      );
    }
  }
}

interface CrossrefJournalItem {
  title?: string;
  publisher?: string;
  ISSN?: string[];
}

async function fetchCrossrefJournalsFallback(
  queryTerms: string,
  perPage: number,
): Promise<{
  items: JournalCandidate[];
  total: number;
  dataSource: 'openalex';
  checkedAt: string;
}> {
  const params = new URLSearchParams();
  if (queryTerms) {
    params.set('query', queryTerms);
  }
  params.set('rows', String(Math.min(Math.max(perPage, 1), 25)));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const res = await fetch(`https://api.crossref.org/journals?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'GNEXIA-Academic-Research-Platform/1.0 (https://gnexia.app)',
    },
    signal: controller.signal,
  });
  clearTimeout(timeout);

  if (!res.ok) {
    throw new HttpError(
      502,
      'OpenAlex is temporarily rate-limiting requests and Crossref journal lookup failed. Please retry shortly.',
      'JOURNAL_DIRECTORY_RATE_LIMITED',
    );
  }

  const data = (await res.json()) as {
    message?: { 'total-results'?: number; items?: CrossrefJournalItem[] };
  };
  const today = new Date().toISOString().slice(0, 10);
  const raw = Array.isArray(data.message?.items) ? data.message!.items! : [];

  const items: JournalCandidate[] = raw
    .map((j, idx): JournalCandidate | null => {
      const title = (j.title ?? '').trim();
      if (!title) return null;
      const issns = Array.isArray(j.ISSN)
        ? j.ISSN.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        : [];
      const primaryIssn = issns[0] ?? null;
      const crossrefId = primaryIssn
        ? `https://api.crossref.org/journals/${encodeURIComponent(primaryIssn)}`
        : `https://api.crossref.org/journals?query=${encodeURIComponent(title)}#${idx}`;

      return {
        openalexSourceId: crossrefId,
        title,
        publisher: j.publisher?.trim() || null,
        issn: primaryIssn,
        issns,
        countryCode: null,
        websiteUrl: null,
        authorGuidelinesUrl: null,
        submissionUrl: null,
        subjectAreas: [],
        openAccessPolicy: 'Not reported by Crossref — verify on official journal website',
        isOpenAccess: null,
        isInDoaj: null,
        publicationModel: 'unknown' as PublicationModel,
        indexingInfo:
          'Metadata returned via Crossref Journals fallback (OpenAlex temporarily rate-limited). Verify DOAJ, Scopus, or Web of Science indexing directly on the official journal website.',
        apcUsd: null,
        apcSource: null,
        worksCount: null,
        lastVerifiedAt: today,
        verificationStatus: 'needs_review' as const,
      };
    })
    .filter((x): x is JournalCandidate => x !== null);

  return {
    items,
    total: Number(data.message?.['total-results'] ?? items.length),
    dataSource: 'openalex',
    checkedAt: today,
  };
}

function getLanguageDirective(locale: SupportedLocale): string {
  if (locale === 'fr') return 'Write fitSummary, scopeAlignment, verifyBeforeSubmitting, and disclaimer in French.';
  if (locale === 'ar') return 'Write fitSummary, scopeAlignment, verifyBeforeSubmitting, and disclaimer in Modern Standard Arabic.';
  return 'Write fitSummary, scopeAlignment, verifyBeforeSubmitting, and disclaimer in clear academic English.';
}

/**
 * Matches a manuscript against REAL journals retrieved live from OpenAlex using Gemini.
 * Strictly re-joins recommendations against the live candidate map so no journal metadata,
 * ISSN, fee, URL, or indexing claim can ever be fabricated.
 */
export async function matchJournalsWithGemini(
  input: JournalMatchInput,
): Promise<JournalMatchResponse> {
  const keywordsSeed = (input.keywords ?? '')
    .split(/[,;]/)
    .map((k) => k.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' ');

  const candidateResponse = await searchJournals({
    discipline: input.discipline,
    keywords: keywordsSeed || input.manuscriptTitle.split(/\s+/).slice(0, 4).join(' '),
    openAccess: input.openAccessPreference,
    publicationModel: 'all',
    indexing: 'all',
    perPage: 15,
  });

  if (candidateResponse.items.length === 0) {
    // Broaden search to discipline only before giving up
    const fallback = await searchJournals({
      discipline: input.discipline,
      openAccess: input.openAccessPreference,
      publicationModel: 'all',
      indexing: 'all',
      perPage: 12,
    });
    candidateResponse.items = fallback.items;
  }

  const candidates = candidateResponse.items;
  if (candidates.length === 0) {
    return {
      suggestions: [],
      disclaimer:
        'No matching journals were found in the OpenAlex directory for those criteria. Try broadening the discipline or keywords.',
      sourceCheckedCount: 0,
      modelUsed: DEFAULT_MODEL,
    };
  }

  const candidateMap = new Map(candidates.map((c) => [c.openalexSourceId, c]));
  const ai = getGeminiClient();

  const compactCandidates = candidates.map((c) => ({
    openalexSourceId: c.openalexSourceId,
    title: c.title,
    publisher: c.publisher ?? 'Not listed',
    subjectAreas: c.subjectAreas,
    isOpenAccess: c.isOpenAccess,
    isInDoaj: c.isInDoaj,
    apcUsd: c.apcUsd,
  }));

  const systemInstruction = [
    'You are GNEXIA, an academic publishing mentor helping scholars shortlist potentially suitable journals.',
    getLanguageDirective(input.locale),
    'Strict integrity rules (mandatory):',
    '- Choose ONLY from the provided candidate journals using their exact openalexSourceId.',
    '- Do NOT invent new journals, ISSNs, URLs, impact factors, Scopus/Web of Science rankings, acceptance rates, or fees.',
    '- Never guarantee acceptance or promise fast peer review.',
    '- Explain specifically why each shortlisted journal may align with the manuscript topic, article type, and discipline.',
    '- In verifyBeforeSubmitting, remind the author what to confirm on the official journal website (current aims & scope, indexing, APC/waivers, word limits, and submission guidelines).',
    '- Recommend 3 to 6 journals ordered from closest thematic fit to broader fit.',
  ].join('\n');

  const prompt = [
    `Manuscript title: ${input.manuscriptTitle}`,
    `Discipline: ${input.discipline}`,
    `Article type: ${input.articleType}`,
    input.keywords ? `Keywords: ${input.keywords}` : null,
    `Abstract: ${input.abstract}`,
    '---',
    'Verified OpenAlex candidate journals (pick strictly from these IDs):',
    JSON.stringify(compactCandidates, null, 2),
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  openalexSourceId: { type: 'string' },
                  fitSummary: { type: 'string' },
                  scopeAlignment: { type: 'string' },
                  verifyBeforeSubmitting: { type: 'string' },
                },
                required: [
                  'openalexSourceId',
                  'fitSummary',
                  'scopeAlignment',
                  'verifyBeforeSubmitting',
                ],
              },
            },
            disclaimer: { type: 'string' },
          },
          required: ['matches', 'disclaimer'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new HttpError(502, 'Journal matching returned an empty response.', 'AI_EMPTY_RESPONSE');
    }

    const parsed = JSON.parse(raw) as {
      matches?: Array<{
        openalexSourceId?: string;
        fitSummary?: string;
        scopeAlignment?: string;
        verifyBeforeSubmitting?: string;
      }>;
      disclaimer?: string;
    };

    const seen = new Set<string>();
    const suggestions: JournalMatchSuggestion[] = [];
    for (const m of parsed.matches ?? []) {
      const id = typeof m.openalexSourceId === 'string' ? m.openalexSourceId.trim() : '';
      const journal = candidateMap.get(id);
      if (!journal || seen.has(id)) continue;
      seen.add(id);
      suggestions.push({
        journal,
        fitSummary: (m.fitSummary ?? '').trim(),
        scopeAlignment: (m.scopeAlignment ?? '').trim(),
        verifyBeforeSubmitting:
          (m.verifyBeforeSubmitting ?? '').trim() ||
          'Verify aims & scope, current indexing, APC/waivers, and author instructions on the official journal website.',
      });
    }

    return {
      suggestions,
      disclaimer:
        parsed.disclaimer?.trim() ||
        'Suggestions are based solely on live OpenAlex metadata and your manuscript summary. Acceptance is never guaranteed; verify indexing, fees, and author guidelines on each journal’s official website.',
      sourceCheckedCount: candidates.length,
      modelUsed: DEFAULT_MODEL,
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('[JournalFinder] Gemini matching failed:', error);
    throw new HttpError(
      502,
      'Unable to complete journal matching right now. Please try searching OpenAlex directly or retry shortly.',
      'AI_REQUEST_FAILED',
    );
  }
}
