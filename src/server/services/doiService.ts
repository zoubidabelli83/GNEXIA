import { HttpError } from '../middleware/errorHandler.ts';
import { getCrossrefWorkByDoi } from './crossrefService.ts';
import { getOpenAlexWorkByDoi } from './openAlexService.ts';
import type { DoiResolveResponse } from '../../types/index.ts';

const DOI_REGEX = /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i;

export function normalizeDoi(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();

  if (!DOI_REGEX.test(cleaned)) {
    throw new HttpError(
      400,
      'Invalid DOI format. Expected a value such as 10.1038/s41586-020-2649-2.',
      'INVALID_DOI',
    );
  }
  return cleaned;
}

/**
 * Resolves a DOI strictly against real Crossref and OpenAlex APIs.
 * Never fabricates bibliographic records.
 */
export async function resolveDoi(rawDoi: string): Promise<DoiResolveResponse> {
  const doi = normalizeDoi(rawDoi);
  const resolverUrl = `https://doi.org/${doi}`;

  const crossrefArticle = await getCrossrefWorkByDoi(doi);

  if (crossrefArticle) {
    // Opportunistically enrich missing abstract / open-access info from OpenAlex only when actually present.
    let enrichedFrom: 'openalex' | undefined;
    if (!crossrefArticle.abstract || crossrefArticle.isOpenAccess === null) {
      const oaArticle = await getOpenAlexWorkByDoi(doi);
      if (oaArticle) {
        let changed = false;
        if (!crossrefArticle.abstract && oaArticle.abstract) {
          crossrefArticle.abstract = oaArticle.abstract;
          changed = true;
        }
        if (crossrefArticle.isOpenAccess === null && oaArticle.isOpenAccess !== null) {
          crossrefArticle.isOpenAccess = oaArticle.isOpenAccess;
          crossrefArticle.openAccessStatus = oaArticle.openAccessStatus;
          crossrefArticle.openAccessUrl = oaArticle.openAccessUrl ?? crossrefArticle.openAccessUrl;
          changed = true;
        }
        if (!crossrefArticle.discipline && oaArticle.discipline) {
          crossrefArticle.discipline = oaArticle.discipline;
          changed = true;
        }
        if (changed) enrichedFrom = 'openalex';
      }
    }

    return {
      doi,
      resolverUrl,
      source: 'crossref',
      enrichedFrom,
      article: {
        ...crossrefArticle,
        doi,
      },
    };
  }

  const openAlexArticle = await getOpenAlexWorkByDoi(doi);
  if (openAlexArticle) {
    return {
      doi,
      resolverUrl,
      source: 'openalex',
      article: {
        ...openAlexArticle,
        doi,
      },
    };
  }

  throw new HttpError(
    404,
    `No scholarly record was found for DOI "${doi}" in Crossref or OpenAlex.`,
    'DOI_NOT_FOUND',
  );
}
