import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createCollectionSchema,
  createManagedReferenceSchema,
  createTagSchema,
  importDoiReferenceSchema,
  referenceTypeSchema,
  updateCollectionSchema,
  updateManagedReferenceSchema,
  type CreateCollectionInput,
  type CreateManagedReferenceInput,
  type CreateTagInput,
  type UpdateCollectionInput,
  type UpdateManagedReferenceInput,
} from '../../validation/schemas.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  createCollectionForUser,
  createManagedReferenceForUser,
  createTagForUser,
  deleteCollectionForUser,
  deleteManagedReferenceForUser,
  deleteTagForUser,
  findDuplicateReferencesForUser,
  listCollectionsForUser,
  listManagedReferencesForUser,
  listTagsForUser,
  mapSourceTypeToReferenceType,
  updateCollectionForUser,
  updateManagedReferenceForUser,
  type ListReferencesFilters,
  type ReferenceSortOption,
} from '../../db/repositories/referenceRepository.ts';
import { resolveDoi } from '../services/doiService.ts';

export const referenceRouter = Router();

referenceRouter.use(requireAuth);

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

const ALLOWED_SORTS = new Set<ReferenceSortOption>([
  'updated_desc',
  'created_desc',
  'title_asc',
  'year_desc',
  'year_asc',
  'author_asc',
]);

/* ==================== Collections ==================== */

referenceRouter.get(
  '/collections',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const collections = await listCollectionsForUser(user.id);
    res.json({ data: collections });
  }),
);

referenceRouter.post(
  '/collections',
  validateBody(createCollectionSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const created = await createCollectionForUser(user.id, req.body as CreateCollectionInput);
    res.status(201).json({ data: created });
  }),
);

referenceRouter.patch(
  '/collections/:id',
  validateBody(updateCollectionSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'collection identifier');
    const user = await resolveUser(req);
    const updated = await updateCollectionForUser(user.id, id, req.body as UpdateCollectionInput);
    if (!updated) {
      throw new HttpError(404, 'Collection not found.', 'COLLECTION_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

referenceRouter.delete(
  '/collections/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'collection identifier');
    const user = await resolveUser(req);
    const deleted = await deleteCollectionForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Collection not found.', 'COLLECTION_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* ==================== Tags ==================== */

referenceRouter.get(
  '/tags',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const tags = await listTagsForUser(user.id);
    res.json({ data: tags });
  }),
);

referenceRouter.post(
  '/tags',
  validateBody(createTagSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const created = await createTagForUser(user.id, req.body as CreateTagInput);
    res.status(201).json({ data: created });
  }),
);

referenceRouter.delete(
  '/tags/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'tag identifier');
    const user = await resolveUser(req);
    const deleted = await deleteTagForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Tag not found.', 'TAG_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* ==================== Duplicate Detection ==================== */

referenceRouter.get(
  '/duplicates',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const groups = await findDuplicateReferencesForUser(user.id);
    res.json({ data: groups });
  }),
);

/* ==================== DOI Import ==================== */

referenceRouter.post(
  '/import-doi',
  validateBody(importDoiReferenceSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const body = req.body as { doi: string; projectId?: number | null; collectionIds?: number[] };
    const resolved = await resolveDoi(body.doi);
    const article = resolved.article;

    const result = await createManagedReferenceForUser(user.id, {
      source: resolved.source,
      referenceType: mapSourceTypeToReferenceType(article.publicationType),
      title: article.title,
      authors: article.authors.length > 0 ? article.authors.join(', ') : null,
      year: article.year,
      publicationDate: article.publicationDate,
      journal: article.journal,
      publisher: article.publisher,
      volume: article.volume,
      issue: article.issue,
      pages: article.pages,
      doi: resolved.doi,
      url: article.url ?? resolved.resolverUrl,
      abstract: article.abstract,
      discipline: article.discipline,
      isOpenAccess: article.isOpenAccess,
      openAccessStatus: article.openAccessStatus,
      openAccessUrl: article.openAccessUrl,
      inReadingList: false,
      isRead: false,
      isImportant: false,
      projectId: body.projectId ?? null,
      collectionIds: body.collectionIds,
    });

    if ('error' in result) {
      if (result.error === 'DUPLICATE_DOI') {
        throw new HttpError(
          409,
          `This DOI is already in your reference library ("${result.existing.title}").`,
          'DUPLICATE_DOI',
        );
      }
      throw new HttpError(404, 'Target project not found.', 'PROJECT_NOT_FOUND');
    }

    res.status(201).json({ data: result.item });
  }),
);

/* ==================== References CRUD ==================== */

referenceRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const filters: ListReferencesFilters = {};

    const search = req.query['search'];
    if (typeof search === 'string' && search.trim()) filters.search = search.trim().slice(0, 120);

    const author = req.query['author'];
    if (typeof author === 'string' && author.trim()) filters.author = author.trim().slice(0, 120);

    const yearRaw = req.query['year'];
    if (typeof yearRaw === 'string' && yearRaw.trim()) {
      const y = Number(yearRaw);
      if (Number.isInteger(y) && y >= 1500 && y <= 2100) filters.year = y;
    }

    const typeRaw = req.query['referenceType'];
    if (typeof typeRaw === 'string' && typeRaw && typeRaw !== 'all') {
      const parsed = referenceTypeSchema.safeParse(typeRaw);
      if (parsed.success) filters.referenceType = parsed.data;
    }

    const projectIdRaw = req.query['projectId'];
    if (typeof projectIdRaw === 'string' && projectIdRaw && projectIdRaw !== 'all') {
      filters.projectId = parsePositiveId(projectIdRaw, 'project identifier');
    }

    const collectionIdRaw = req.query['collectionId'];
    if (typeof collectionIdRaw === 'string' && collectionIdRaw && collectionIdRaw !== 'all') {
      filters.collectionId = parsePositiveId(collectionIdRaw, 'collection identifier');
    }

    const tagIdRaw = req.query['tagId'];
    if (typeof tagIdRaw === 'string' && tagIdRaw && tagIdRaw !== 'all') {
      filters.tagId = parsePositiveId(tagIdRaw, 'tag identifier');
    }

    const isReadRaw = req.query['isRead'];
    if (isReadRaw === 'true') filters.isRead = true;
    if (isReadRaw === 'false') filters.isRead = false;

    const isImportantRaw = req.query['isImportant'];
    if (isImportantRaw === 'true') filters.isImportant = true;

    const sortRaw = req.query['sort'];
    if (typeof sortRaw === 'string' && ALLOWED_SORTS.has(sortRaw as ReferenceSortOption)) {
      filters.sort = sortRaw as ReferenceSortOption;
    }

    const items = await listManagedReferencesForUser(user.id, filters);
    res.json({ data: items });
  }),
);

referenceRouter.post(
  '/',
  validateBody(createManagedReferenceSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const result = await createManagedReferenceForUser(
      user.id,
      req.body as CreateManagedReferenceInput,
    );
    if ('error' in result) {
      if (result.error === 'DUPLICATE_DOI') {
        throw new HttpError(
          409,
          `This DOI is already saved in your library ("${result.existing.title}").`,
          'DUPLICATE_DOI',
        );
      }
      throw new HttpError(404, 'Target project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(201).json({ data: result.item });
  }),
);

referenceRouter.patch(
  '/:id',
  validateBody(updateManagedReferenceSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'reference identifier');
    const user = await resolveUser(req);
    const result = await updateManagedReferenceForUser(
      user.id,
      id,
      req.body as UpdateManagedReferenceInput,
    );
    if (!result) {
      throw new HttpError(404, 'Reference not found.', 'REFERENCE_NOT_FOUND');
    }
    if ('error' in result) {
      if (result.error === 'DUPLICATE_DOI') {
        throw new HttpError(
          409,
          `Another reference already uses this DOI ("${result.existing.title}").`,
          'DUPLICATE_DOI',
        );
      }
      throw new HttpError(404, 'Target project not found.', 'PROJECT_NOT_FOUND');
    }
    res.json({ data: result.item });
  }),
);

referenceRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'reference identifier');
    const user = await resolveUser(req);
    const deleted = await deleteManagedReferenceForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Reference not found.', 'REFERENCE_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);
