import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  analyzeResearchGapsSchema,
  attachToProjectSchema,
  createGapItemSchema,
  gapCategorySchema,
  generateGapQuestionsSchema,
  updateGapItemSchema,
  type AnalyzeResearchGapsInput,
  type CreateGapItemInput,
  type UpdateGapItemInput,
} from '../../validation/schemas.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  attachGapToProject,
  createGapAnalysisRecord,
  createGapItemForUser,
  deleteGapAnalysisForUser,
  deleteGapItemForUser,
  getGapItemByIdForUser,
  listGapAnalysesForUser,
  listGapItemsForUser,
  loadOwnedReferencesForAi,
  updateGapItemForUser,
} from '../../db/repositories/researchGapRepository.ts';
import {
  analyzeResearchGaps,
  generateGapResearchQuestions,
} from '../services/researchAssistantAi.ts';
import type { SupportedLocale } from '../../types/index.ts';

export const researchGapRouter = Router();

researchGapRouter.use(requireAuth);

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

researchGapRouter.post(
  '/analyze',
  validateBody(analyzeResearchGapsSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    if (!user.allowAiDataProcessing) {
      throw new HttpError(
        403,
        'AI data processing is disabled in your account Settings. Re-enable it to run research gap analysis.',
        'AI_DISABLED_BY_USER',
      );
    }

    const input = req.body as AnalyzeResearchGapsInput;
    const refs = await loadOwnedReferencesForAi(user.id, input.referenceIds);
    const aiResult = await analyzeResearchGaps(input, refs);
    const analysis = await createGapAnalysisRecord(
      user.id,
      input,
      refs.map((r) => r.id),
      aiResult.epistemicNote,
      aiResult.modelUsed,
    );

    res.status(201).json({
      data: {
        analysis,
        proposedGaps: aiResult.proposedGaps,
        epistemicNote: aiResult.epistemicNote,
        verifiedReferenceCount: refs.length,
        modelUsed: aiResult.modelUsed,
      },
    });
  }),
);

researchGapRouter.get(
  '/analyses',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const analyses = await listGapAnalysesForUser(user.id);
    res.json({ data: analyses });
  }),
);

researchGapRouter.delete(
  '/analyses/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'analysis identifier');
    const user = await resolveUser(req);
    const deleted = await deleteGapAnalysisForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Analysis record not found.', 'ANALYSIS_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

researchGapRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const filters: {
      projectId?: number;
      category?: CreateGapItemInput['category'];
      analysisId?: number;
    } = {};

    const projectIdRaw = req.query['projectId'];
    if (typeof projectIdRaw === 'string' && projectIdRaw && projectIdRaw !== 'all') {
      filters.projectId = parsePositiveId(projectIdRaw, 'project identifier');
    }

    const analysisIdRaw = req.query['analysisId'];
    if (typeof analysisIdRaw === 'string' && analysisIdRaw && analysisIdRaw !== 'all') {
      filters.analysisId = parsePositiveId(analysisIdRaw, 'analysis identifier');
    }

    const catRaw = req.query['category'];
    if (typeof catRaw === 'string' && catRaw && catRaw !== 'all') {
      const parsed = gapCategorySchema.safeParse(catRaw);
      if (parsed.success) filters.category = parsed.data;
    }

    const items = await listGapItemsForUser(user.id, filters);
    res.json({ data: items });
  }),
);

researchGapRouter.post(
  '/',
  validateBody(createGapItemSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const result = await createGapItemForUser(user.id, req.body as CreateGapItemInput);
    if ('error' in result) {
      throw new HttpError(
        404,
        result.error === 'PROJECT_NOT_FOUND'
          ? 'Target project not found.'
          : 'Linked gap analysis not found.',
        result.error,
      );
    }
    res.status(201).json({ data: result.item });
  }),
);

researchGapRouter.patch(
  '/:id',
  validateBody(updateGapItemSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'gap identifier');
    const user = await resolveUser(req);
    const result = await updateGapItemForUser(user.id, id, req.body as UpdateGapItemInput);
    if (!result) {
      throw new HttpError(404, 'Research gap not found.', 'GAP_NOT_FOUND');
    }
    if ('error' in result) {
      throw new HttpError(404, 'Target project not found.', result.error);
    }
    res.json({ data: result.item });
  }),
);

researchGapRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'gap identifier');
    const user = await resolveUser(req);
    const deleted = await deleteGapItemForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Research gap not found.', 'GAP_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

researchGapRouter.post(
  '/:id/questions',
  validateBody(generateGapQuestionsSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'gap identifier');
    const user = await resolveUser(req);
    if (!user.allowAiDataProcessing) {
      throw new HttpError(
        403,
        'AI data processing is disabled in your account Settings.',
        'AI_DISABLED_BY_USER',
      );
    }

    const gap = await getGapItemByIdForUser(user.id, id);
    if (!gap) {
      throw new HttpError(404, 'Research gap not found.', 'GAP_NOT_FOUND');
    }

    let refs: Awaited<ReturnType<typeof loadOwnedReferencesForAi>> = [];
    if (gap.analysisId) {
      const analyses = await listGapAnalysesForUser(user.id);
      const match = analyses.find((a) => a.id === gap.analysisId);
      if (match?.referenceIds.length) {
        refs = await loadOwnedReferencesForAi(user.id, match.referenceIds);
      }
    }

    const locale = ((req.body as { locale?: SupportedLocale }).locale ?? 'en') as SupportedLocale;
    const result = await generateGapResearchQuestions(gap, refs, locale);
    const mergedQuestions = Array.from(
      new Set([...(gap.generatedQuestions ?? []), ...result.questions]),
    ).slice(0, 20);

    const updated = await updateGapItemForUser(user.id, id, {
      generatedQuestions: mergedQuestions,
    });

    res.json({
      data: {
        gap: updated && !('error' in updated) ? updated.item : gap,
        questions: result.questions,
        caveat: result.caveat,
        modelUsed: result.modelUsed,
      },
    });
  }),
);

researchGapRouter.post(
  '/:id/add-to-project',
  validateBody(attachToProjectSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'gap identifier');
    const user = await resolveUser(req);
    const { projectId } = req.body as { projectId: number };
    const result = await attachGapToProject(user.id, id, projectId);
    if ('error' in result) {
      throw new HttpError(
        404,
        result.error === 'GAP_NOT_FOUND' ? 'Research gap not found.' : 'Target project not found.',
        result.error,
      );
    }
    res.json({ data: result });
  }),
);
