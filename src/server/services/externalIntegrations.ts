import {
  isOrcidConfigured,
  isSemanticScholarKeyConfigured,
  serverEnv,
} from '../config/env.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  ExternalIntegrationsStatus,
  OrcidIntegrationStatus,
  SemanticScholarPaper,
  SemanticScholarSearchResponse,
} from '../../types/index.ts';
import type { SemanticScholarSearchInput } from '../../validation/schemas.ts';

const SEMANTIC_SCHOLAR_SEARCH_URL = 'https://api.semanticscholar.org/graph/v1/paper/search';
const SEMANTIC_SCHOLAR_FIELDS =
  'paperId,title,year,authors,venue,citationCount,abstract,url,openAccessPdf,externalIds';

function sanitizeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Returns non-sensitive readiness status for optional external academic integrations.
 * Missing Semantic Scholar or ORCID credentials never block server startup.
 */
export function getIntegrationStatus(): ExternalIntegrationsStatus {
  const s2KeyConfigured = isSemanticScholarKeyConfigured();
  const orcidConfigured = isOrcidConfigured();

  return {
    crossref: true,
    openalex: true,
    semanticScholar: {
      available: true,
      mode: s2KeyConfigured ? 'authenticated' : 'public',
      apiKeyConfigured: s2KeyConfigured,
    },
    orcid: {
      enabled: orcidConfigured,
      clientIdConfigured: orcidConfigured,
      message: orcidConfigured
        ? 'ORCID client identifier is configured.'
        : 'ORCID authentication is disabled until ORCID_CLIENT_ID is configured.',
    },
  };
}

export function getOrcidStatus(): OrcidIntegrationStatus {
  return getIntegrationStatus().orcid;
}

export function assertOrcidEnabled(): void {
  if (!isOrcidConfigured()) {
    throw new HttpError(
      503,
      'ORCID authentication is currently disabled because ORCID_CLIENT_ID is not configured.',
      'ORCID_NOT_CONFIGURED',
    );
  }
}

interface RawSemanticScholarResponse {
  total?: number;
  offset?: number;
  data?: Array<{
    paperId?: string;
    title?: string;
    year?: number | null;
    authors?: Array<{ authorId?: string | null; name?: string }>;
    venue?: string | null;
    citationCount?: number | null;
    abstract?: string | null;
    url?: string | null;
    openAccessPdf?: { url?: string | null } | null;
    externalIds?: { DOI?: string } | null;
  }>;
}

/**
 * Searches Semantic Scholar using the fixed public Graph API endpoint.
 * Attaches `x-api-key` only when SEMANTIC_SCHOLAR_API_KEY is configured;
 * otherwise queries the public unauthenticated tier gracefully.
 */
export async function searchSemanticScholar(
  input: SemanticScholarSearchInput,
): Promise<SemanticScholarSearchResponse> {
  const apiKey = serverEnv.integrations.semanticScholarApiKey;
  const mode = apiKey ? 'authenticated' : 'public';

  const params = new URLSearchParams({
    query: input.q,
    limit: String(input.limit),
    offset: String(input.offset),
    fields: SEMANTIC_SCHOLAR_FIELDS,
  });

  if (input.yearFrom) {
    params.set('year', `${input.yearFrom}-`);
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'GNEXIA-Academic-Platform/1.0',
  };

  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  let response: Response;
  try {
    response = await fetch(`${SEMANTIC_SCHOLAR_SEARCH_URL}?${params.toString()}`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    console.error('[SemanticScholar] Network request failed:', error);
    throw new HttpError(
      502,
      'Could not reach Semantic Scholar right now. Please try again shortly.',
      'SEMANTIC_SCHOLAR_UNREACHABLE',
    );
  }

  if (response.status === 429) {
    throw new HttpError(
      429,
      mode === 'public'
        ? 'Semantic Scholar public endpoint rate limit reached. Please wait a moment and try again, or add SEMANTIC_SCHOLAR_API_KEY later for higher limits.'
        : 'Semantic Scholar API rate limit reached. Please wait a moment and try again.',
      'SEMANTIC_SCHOLAR_RATE_LIMITED',
    );
  }

  if (!response.ok) {
    console.error(`[SemanticScholar] Upstream HTTP ${response.status}`);
    throw new HttpError(
      502,
      'Semantic Scholar returned an unexpected error. Please try again later.',
      'SEMANTIC_SCHOLAR_ERROR',
    );
  }

  const payload = (await response.json()) as RawSemanticScholarResponse;
  const papers: SemanticScholarPaper[] = (payload.data ?? [])
    .filter((item) => typeof item.paperId === 'string' && typeof item.title === 'string')
    .map((item) => ({
      paperId: item.paperId!,
      title: item.title!,
      year: typeof item.year === 'number' ? item.year : null,
      authors: (item.authors ?? [])
        .filter((author) => typeof author.name === 'string' && author.name.trim().length > 0)
        .map((author) => ({
          authorId: typeof author.authorId === 'string' ? author.authorId : null,
          name: author.name!.trim(),
        })),
      venue: typeof item.venue === 'string' && item.venue.trim() ? item.venue.trim() : null,
      citationCount: typeof item.citationCount === 'number' ? item.citationCount : null,
      abstract:
        typeof item.abstract === 'string' && item.abstract.trim() ? item.abstract.trim() : null,
      url: sanitizeExternalUrl(item.url),
      openAccessPdfUrl: sanitizeExternalUrl(item.openAccessPdf?.url),
      doi: typeof item.externalIds?.DOI === 'string' ? item.externalIds.DOI : null,
    }));

  return {
    mode,
    query: input.q,
    total: typeof payload.total === 'number' ? payload.total : papers.length,
    offset: typeof payload.offset === 'number' ? payload.offset : input.offset,
    papers,
  };
}
