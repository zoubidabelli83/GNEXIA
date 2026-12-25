import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  attachToProjectSchema,
  createMethodologyPlanSchema,
  methodologyAssistSchema,
  updateMethodologyPlanSchema,
  type CreateMethodologyPlanInput,
  type MethodologyAssistInput,
  type UpdateMethodologyPlanInput,
} from '../../validation/schemas.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import { loadOwnedReferencesForAi } from '../../db/repositories/researchGapRepository.ts';
import {
  createMethodologyPlanForUser,
  deleteMethodologyPlanForUser,
  listMethodologyPlansForUser,
  syncMethodologyToProject,
  updateMethodologyPlanForUser,
} from '../../db/repositories/methodologyRepository.ts';
import { adviseMethodology } from '../services/researchAssistantAi.ts';

export const methodologyRouter = Router();

methodologyRouter.use(requireAuth);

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

methodologyRouter.post(
  '/assist',
  validateBody(methodologyAssistSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    if (!user.allowAiDataProcessing) {
      throw new HttpError(
        403,
        'AI data processing is disabled in your account Settings. Re-enable it to request methodology guidance.',
        'AI_DISABLED_BY_USER',
      );
    }

    const input = req.body as MethodologyAssistInput;
    const refs = await loadOwnedReferencesForAi(user.id, input.referenceIds);
    const result = await adviseMethodology(input, refs);

    res.json({
      data: {
        summaryRationale: result.summaryRationale,
        suggestions: result.suggestions,
        verifiedReferenceCount: refs.length,
        modelUsed: result.modelUsed,
      },
    });
  }),
);

methodologyRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const projectIdRaw = req.query['projectId'];
    let projectId: number | undefined;
    if (typeof projectIdRaw === 'string' && projectIdRaw && projectIdRaw !== 'all') {
      projectId = parsePositiveId(projectIdRaw, 'project identifier');
    }
    const items = await listMethodologyPlansForUser(user.id, projectId);
    res.json({ data: items });
  }),
);

methodologyRouter.post(
  '/',
  validateBody(createMethodologyPlanSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const result = await createMethodologyPlanForUser(
      user.id,
      req.body as CreateMethodologyPlanInput,
    );
    if ('error' in result) {
      throw new HttpError(404, 'Target project not found.', result.error);
    }
    res.status(201).json({ data: result.item });
  }),
);

methodologyRouter.patch(
  '/:id',
  validateBody(updateMethodologyPlanSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'methodology plan identifier');
    const user = await resolveUser(req);
    const result = await updateMethodologyPlanForUser(
      user.id,
      id,
      req.body as UpdateMethodologyPlanInput,
    );
    if (!result) {
      throw new HttpError(404, 'Methodology plan not found.', 'PLAN_NOT_FOUND');
    }
    if ('error' in result) {
      throw new HttpError(404, 'Target project not found.', result.error);
    }
    res.json({ data: result.item });
  }),
);

methodologyRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'methodology plan identifier');
    const user = await resolveUser(req);
    const deleted = await deleteMethodologyPlanForUser(user.id, id);
    if (!deleted) {
      throw new HttpError(404, 'Methodology plan not found.', 'PLAN_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

methodologyRouter.post(
  '/:id/sync-to-project',
  validateBody(attachToProjectSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveId(req.params['id'], 'methodology plan identifier');
    const user = await resolveUser(req);
    const { projectId } = req.body as { projectId: number };
    const result = await syncMethodologyToProject(user.id, id, projectId);
    if ('error' in result) {
      throw new HttpError(
        404,
        result.error === 'PLAN_NOT_FOUND'
          ? 'Methodology plan not found.'
          : 'Target project not found.',
        result.error,
      );
    }
    res.json({ data: result });
  }),
);
