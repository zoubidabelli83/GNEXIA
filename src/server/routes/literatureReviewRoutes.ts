import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createLiteratureReviewSchema,
  createReviewRecordSchema,
  createReviewSearchLogSchema,
  createSynthesisItemSchema,
  importReferencesIntoReviewSchema,
  sendReviewSummaryToDocSchema,
  supportedLocaleSchema,
  updateLiteratureReviewSchema,
  updateReviewScreeningSchema,
  updateSynthesisItemSchema,
  upsertReviewExtractionSchema,
  type CreateLiteratureReviewInput,
  type CreateReviewRecordInput,
  type CreateReviewSearchLogInput,
  type CreateSynthesisItemInput,
  type UpdateLiteratureReviewInput,
  type UpdateReviewScreeningInput,
  type UpdateSynthesisItemInput,
  type UpsertReviewExtractionInput,
} from '../../validation/schemas.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  addRecordToReview,
  createReviewForUser,
  createSearchLogForReview,
  createSynthesisItem,
  deleteRecordFromReview,
  deleteReviewForUser,
  deleteSearchLogForReview,
  deleteSynthesisItem,
  getReviewDetailForUser,
  importReferencesIntoReview,
  listReviewsForUser,
  runAutoDeduplication,
  saveRecordAiSuggestion,
  saveReviewSummaryToProjectDocument,
  updateRecordScreening,
  updateReviewForUser,
  updateSynthesisItem,
  upsertExtractionForRecord,
} from '../../db/repositories/literatureReviewRepository.ts';
import { suggestRecordScreening } from '../services/researchAssistantAi.ts';
import { computePrismaStats } from '../../utils/prismaCalculator.ts';

export const literatureReviewRouter = Router();

literatureReviewRouter.use(requireAuth);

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

/* ==================== Reviews CRUD ==================== */

literatureReviewRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const reviews = await listReviewsForUser(user.id);
    res.json({ data: reviews });
  }),
);

literatureReviewRouter.post(
  '/',
  validateBody(createLiteratureReviewSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const result = await createReviewForUser(user.id, req.body as CreateLiteratureReviewInput);
    if ('error' in result) {
      throw new HttpError(404, 'Linked research project not found.', result.error);
    }
    res.status(201).json({ data: result.item });
  }),
);

literatureReviewRouter.get(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const detail = await getReviewDetailForUser(user.id, id);
    if (!detail) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.json({ data: detail });
  }),
);

literatureReviewRouter.patch(
  '/:id',
  validateBody(updateLiteratureReviewSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const result = await updateReviewForUser(user.id, id, req.body as UpdateLiteratureReviewInput);
    if (!result) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    if ('error' in result) {
      throw new HttpError(404, 'Linked research project not found.', result.error);
    }
    res.json({ data: result.item });
  }),
);

literatureReviewRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const deleted = await deleteReviewForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* ==================== PRISMA Summary ==================== */

literatureReviewRouter.get(
  '/:id/prisma',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const detail = await getReviewDetailForUser(user.id, id);
    if (!detail) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    const stats = computePrismaStats(detail.records);
    res.json({ data: stats });
  }),
);

/* ==================== Search Logs ==================== */

literatureReviewRouter.post(
  '/:id/searches',
  validateBody(createReviewSearchLogSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const created = await createSearchLogForReview(
      user.id,
      id,
      req.body as CreateReviewSearchLogInput,
    );
    if (!created) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.status(201).json({ data: created });
  }),
);

literatureReviewRouter.delete(
  '/:id/searches/:logId',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const logId = parsePositiveId(req.params['logId'], 'search log identifier');
    const user = await resolveUser(req);
    const deleted = await deleteSearchLogForReview(user.id, id, logId);
    if (!deleted) {
      throw new HttpError(404, 'Search log not found.', 'SEARCH_LOG_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* ==================== Records, Import, Dedup & Screening ==================== */

literatureReviewRouter.post(
  '/:id/records',
  validateBody(createReviewRecordSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const result = await addRecordToReview(user.id, id, req.body as CreateReviewRecordInput);
    if (!result) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.status(201).json({ data: result });
  }),
);

literatureReviewRouter.post(
  '/:id/records/import-references',
  validateBody(importReferencesIntoReviewSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const { referenceIds } = req.body as { referenceIds: number[] };
    const result = await importReferencesIntoReview(user.id, id, referenceIds);
    if (!result) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.status(201).json({ data: result });
  }),
);

literatureReviewRouter.post(
  '/:id/deduplicate',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const result = await runAutoDeduplication(user.id, id);
    if (!result) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.json({ data: result });
  }),
);

literatureReviewRouter.patch(
  '/:id/records/:recordId',
  validateBody(updateReviewScreeningSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const recordId = parsePositiveId(req.params['recordId'], 'record identifier');
    const user = await resolveUser(req);
    const updated = await updateRecordScreening(
      user.id,
      id,
      recordId,
      req.body as UpdateReviewScreeningInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Screening record not found.', 'RECORD_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

literatureReviewRouter.post(
  '/:id/records/:recordId/ai-suggest',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const recordId = parsePositiveId(req.params['recordId'], 'record identifier');
    const user = await resolveUser(req);
    if (!user.allowAiDataProcessing) {
      throw new HttpError(
        403,
        'AI data processing is disabled in your account Settings.',
        'AI_DISABLED_BY_USER',
      );
    }

    const detail = await getReviewDetailForUser(user.id, id);
    if (!detail) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    const record = detail.records.find((r) => r.id === recordId);
    if (!record) {
      throw new HttpError(404, 'Screening record not found.', 'RECORD_NOT_FOUND');
    }

    const localeParsed = supportedLocaleSchema.safeParse(req.body?.locale);
    const locale = localeParsed.success ? localeParsed.data : 'en';

    const suggestion = await suggestRecordScreening({
      reviewTitle: detail.review.title,
      researchQuestion: detail.review.researchQuestion,
      inclusionCriteria: detail.review.inclusionCriteria,
      exclusionCriteria: detail.review.exclusionCriteria,
      record: {
        title: record.title,
        authors: record.authors,
        year: record.year,
        abstract: record.abstract,
        journal: record.journal,
      },
      locale,
    });

    const updated = await saveRecordAiSuggestion(user.id, id, recordId, suggestion);
    res.json({ data: { record: updated, suggestion } });
  }),
);

literatureReviewRouter.delete(
  '/:id/records/:recordId',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const recordId = parsePositiveId(req.params['recordId'], 'record identifier');
    const user = await resolveUser(req);
    const deleted = await deleteRecordFromReview(user.id, id, recordId);
    if (!deleted) {
      throw new HttpError(404, 'Screening record not found.', 'RECORD_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* ==================== Data Extraction ==================== */

literatureReviewRouter.put(
  '/:id/records/:recordId/extraction',
  validateBody(upsertReviewExtractionSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const recordId = parsePositiveId(req.params['recordId'], 'record identifier');
    const user = await resolveUser(req);
    const saved = await upsertExtractionForRecord(
      user.id,
      id,
      recordId,
      req.body as UpsertReviewExtractionInput,
    );
    if (!saved) {
      throw new HttpError(404, 'Record not found in this review.', 'RECORD_NOT_FOUND');
    }
    res.json({ data: saved });
  }),
);

/* ==================== Evidence Synthesis ==================== */

literatureReviewRouter.post(
  '/:id/synthesis',
  validateBody(createSynthesisItemSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const created = await createSynthesisItem(
      user.id,
      id,
      req.body as CreateSynthesisItemInput,
    );
    if (!created) {
      throw new HttpError(404, 'Literature review not found.', 'REVIEW_NOT_FOUND');
    }
    res.status(201).json({ data: created });
  }),
);

literatureReviewRouter.patch(
  '/:id/synthesis/:itemId',
  validateBody(updateSynthesisItemSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const itemId = parsePositiveId(req.params['itemId'], 'synthesis item identifier');
    const user = await resolveUser(req);
    const updated = await updateSynthesisItem(
      user.id,
      id,
      itemId,
      req.body as UpdateSynthesisItemInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Synthesis item not found.', 'SYNTHESIS_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

literatureReviewRouter.delete(
  '/:id/synthesis/:itemId',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const itemId = parsePositiveId(req.params['itemId'], 'synthesis item identifier');
    const user = await resolveUser(req);
    const deleted = await deleteSynthesisItem(user.id, id, itemId);
    if (!deleted) {
      throw new HttpError(404, 'Synthesis item not found.', 'SYNTHESIS_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* ==================== Integration: Send to Project Documents ==================== */

literatureReviewRouter.post(
  '/:id/send-to-document',
  validateBody(sendReviewSummaryToDocSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'review identifier');
    const user = await resolveUser(req);
    const { title, markdown } = req.body as { title?: string; markdown: string };
    const result = await saveReviewSummaryToProjectDocument(user.id, id, title, markdown);
    if ('error' in result) {
      throw new HttpError(
        result.error === 'REVIEW_NOT_FOUND' ? 404 : 400,
        result.error === 'REVIEW_NOT_FOUND'
          ? 'Literature review not found.'
          : 'Link this review to a research project before sending a summary to Project Documents.',
        result.error,
      );
    }
    res.status(201).json({ data: result });
  }),
);
