import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  addLibraryToProjectSchema,
  literatureSearchSchema,
  resolveDoiSchema,
  saveLiteratureSchema,
  updateLiteratureSchema,
  type AddLibraryToProjectInput,
  type SaveLiteratureInput,
  type UpdateLiteratureInput,
} from '../../validation/schemas.ts';
import { searchCrossref } from '../services/crossrefService.ts';
import { searchOpenAlex } from '../services/openAlexService.ts';
import { resolveDoi } from '../services/doiService.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  addLibraryItemToProject,
  deleteLiteratureForUser,
  listLiteratureForUser,
  saveLiteratureForUser,
  updateLiteratureForUser,
} from '../../db/repositories/literatureRepository.ts';

export const literatureRouter = Router();

function parsePositiveId(raw: string | undefined, label = 'identifier'): number {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `Invalid ${label}.`, 'INVALID_ID');
  }
  return parsed;
}

async function resolveUser(req: AuthRequest) {
  return getOrCreateUser(
    req.user!.uid,
    req.user!.email ?? '',
    typeof req.user!.name === 'string' ? req.user!.name : undefined,
  );
}

/**
 * Public scholarly literature search proxying real Crossref or OpenAlex APIs.
 * Never fabricates or simulates results.
 */
literatureRouter.get(
  '/search',
  asyncHandler(async (req, res) => {
    const parsed = literatureSearchSchema.safeParse(req.query);
    if (!parsed.success) {
      throw parsed.error;
    }

    const input = parsed.data;
    const hasCriteria = Boolean(
      input.q ||
        input.author ||
        input.journal ||
        input.discipline ||
        input.yearFrom ||
        input.yearTo,
    );

    if (!hasCriteria) {
      throw new HttpError(
        400,
        'Enter a keyword, title, author, DOI, journal, discipline, or year range to search.',
        'EMPTY_SEARCH_QUERY',
      );
    }

    if (input.yearFrom && input.yearTo && input.yearFrom > input.yearTo) {
      throw new HttpError(
        400,
        'Start year must be less than or equal to end year.',
        'INVALID_YEAR_RANGE',
      );
    }

    // Route DOI field directly through doiService for authoritative lookup.
    if (input.searchField === 'doi' && input.q.trim()) {
      const resolved = await resolveDoi(input.q.trim());
      res.json({
        data: {
          source: resolved.source,
          query: resolved.doi,
          searchField: 'doi',
          total: 1,
          page: 1,
          pageSize: input.pageSize,
          hasMore: false,
          items: [resolved.article],
          notes: resolved.enrichedFrom
            ? `Resolved via Crossref; missing metadata enriched from OpenAlex.`
            : `Resolved via ${resolved.source === 'crossref' ? 'Crossref' : 'OpenAlex'}.`,
        },
      });
      return;
    }

    const result =
      input.source === 'openalex'
        ? await searchOpenAlex(input)
        : await searchCrossref(input);

    res.json({ data: result });
  }),
);

/**
 * Resolves a single DOI strictly via real Crossref/OpenAlex records.
 */
literatureRouter.get(
  '/resolve-doi',
  asyncHandler(async (req, res) => {
    const parsed = resolveDoiSchema.safeParse(req.query);
    if (!parsed.success) {
      throw parsed.error;
    }
    const resolved = await resolveDoi(parsed.data.doi);
    res.json({ data: resolved });
  }),
);

/* =================== Authenticated Personal Library =================== */

literatureRouter.get(
  '/library',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const readingListOnly =
      req.query['readingList'] === 'true' || req.query['readingList'] === '1';
    const rawProjectId = req.query['projectId'];
    let projectId: number | undefined;
    if (typeof rawProjectId === 'string' && rawProjectId.trim().length > 0) {
      projectId = parsePositiveId(rawProjectId, 'project identifier');
    }

    const items = await listLiteratureForUser(user.id, { readingListOnly, projectId });
    res.json({ data: items });
  }),
);

literatureRouter.post(
  '/library',
  requireAuth,
  validateBody(saveLiteratureSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const result = await saveLiteratureForUser(user.id, req.body as SaveLiteratureInput);
    if ('error' in result && result.error === 'PROJECT_NOT_FOUND') {
      throw new HttpError(404, 'Target research project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(result.alreadyExisted ? 200 : 201).json({ data: result });
  }),
);

literatureRouter.patch(
  '/library/:id',
  requireAuth,
  validateBody(updateLiteratureSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const itemId = parsePositiveId(req.params['id'], 'library item identifier');
    const user = await resolveUser(req);
    const result = await updateLiteratureForUser(
      user.id,
      itemId,
      req.body as UpdateLiteratureInput,
    );
    if (!result) {
      throw new HttpError(404, 'Saved article not found.', 'ITEM_NOT_FOUND');
    }
    if ('error' in result && result.error === 'PROJECT_NOT_FOUND') {
      throw new HttpError(404, 'Target research project not found.', 'PROJECT_NOT_FOUND');
    }
    res.json({ data: result.item });
  }),
);

literatureRouter.post(
  '/library/:id/add-to-project',
  requireAuth,
  validateBody(addLibraryToProjectSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const itemId = parsePositiveId(req.params['id'], 'library item identifier');
    const user = await resolveUser(req);
    const body = req.body as AddLibraryToProjectInput;
    const result = await addLibraryItemToProject(user.id, itemId, body.projectId, body.notes);
    if ('error' in result) {
      throw new HttpError(
        404,
        result.error === 'PROJECT_NOT_FOUND'
          ? 'Target research project not found.'
          : 'Saved article not found.',
        result.error,
      );
    }
    res.json({ data: result });
  }),
);

literatureRouter.delete(
  '/library/:id',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const itemId = parsePositiveId(req.params['id'], 'library item identifier');
    const user = await resolveUser(req);
    const deleted = await deleteLiteratureForUser(user.id, itemId);
    if (!deleted) {
      throw new HttpError(404, 'Saved article not found.', 'ITEM_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);
