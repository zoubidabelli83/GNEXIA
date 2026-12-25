import { Router, type Response } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  createWritingRevisionSchema,
  phraseAlternativesSchema,
  saveFavoritePhraseSchema,
  scientificWritingReviseSchema,
  sendRevisionToStudioSchema,
  updateWritingRevisionSchema,
  type CreateWritingRevisionInput,
  type PhraseAlternativesInput,
  type ScientificWritingReviseInput,
  type UpdateWritingRevisionInput,
} from '../../validation/schemas.ts';
import {
  analyzeScientificWriting,
  generatePhraseAlternatives,
} from '../services/scientificWritingAiService.ts';
import {
  createRevisionForUser,
  deleteFavoritePhrase,
  deleteRevisionForUser,
  listFavoritePhrases,
  listRevisionsForUser,
  sendRevisionToWritingStudio,
  updateRevisionForUser,
  upsertFavoritePhrase,
} from '../../db/repositories/writingAssistantRepository.ts';
import { getPhraseByKey } from '../../data/academicPhraseBank.ts';

export const writingAssistantRouter = Router();

writingAssistantRouter.use(requireAuth);

function parseId(raw: string | string[] | undefined, label = 'revision ID'): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, `Invalid ${label}.`, 'INVALID_ID');
  }
  return num;
}

async function resolveUser(req: AuthRequest) {
  return getOrCreateUser(
    req.user!.uid,
    req.user!.email ?? '',
    typeof req.user!.name === 'string' ? req.user!.name : undefined,
  );
}

// POST /api/writing-assistant/revise
writingAssistantRouter.post(
  '/revise',
  validateBody(scientificWritingReviseSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await resolveUser(req);
    const result = await analyzeScientificWriting(req.body as ScientificWritingReviseInput);
    res.json({ data: result });
  }),
);

// POST /api/writing-assistant/alternatives
writingAssistantRouter.post(
  '/alternatives',
  validateBody(phraseAlternativesSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await resolveUser(req);
    const result = await generatePhraseAlternatives(req.body as PhraseAlternativesInput);
    res.json({ data: result });
  }),
);

// GET /api/writing-assistant/favorites
writingAssistantRouter.get(
  '/favorites',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const favorites = await listFavoritePhrases(user.id);
    res.json({ data: favorites });
  }),
);

// POST /api/writing-assistant/favorites
writingAssistantRouter.post(
  '/favorites',
  validateBody(saveFavoritePhraseSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const body = req.body as {
      phraseKey: string;
      category:
        | 'introducing_topic'
        | 'establishing_context'
        | 'identifying_problem'
        | 'identifying_gap'
        | 'stating_objectives'
        | 'describing_methodology'
        | 'reporting_results'
        | 'comparing_findings'
        | 'discussing_findings'
        | 'expressing_limitations'
        | 'drawing_conclusions'
        | 'suggesting_future_research';
      customNote?: string | null;
    };

    const entry = getPhraseByKey(body.phraseKey);
    if (!entry) {
      throw new HttpError(404, 'Academic phrase template not found.', 'PHRASE_NOT_FOUND');
    }

    const saved = await upsertFavoritePhrase(user.id, {
      phraseKey: entry.key,
      category: entry.category,
      customNote: body.customNote,
    });
    res.status(201).json({ data: saved });
  }),
);

// DELETE /api/writing-assistant/favorites/:phraseKey
writingAssistantRouter.delete(
  '/favorites/:phraseKey',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const rawKey = Array.isArray(req.params.phraseKey)
      ? req.params.phraseKey[0]
      : req.params.phraseKey;
    const phraseKey = (rawKey ?? '').trim();
    if (!phraseKey || phraseKey.length > 60) {
      throw new HttpError(400, 'Invalid phrase key.', 'INVALID_PHRASE_KEY');
    }
    await deleteFavoritePhrase(user.id, phraseKey);
    res.json({ data: { deleted: true, phraseKey } });
  }),
);

// GET /api/writing-assistant/revisions
writingAssistantRouter.get(
  '/revisions',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const action = typeof req.query.action === 'string' ? req.query.action : undefined;
    const items = await listRevisionsForUser(user.id, { q, action });
    res.json({ data: items });
  }),
);

// POST /api/writing-assistant/revisions
writingAssistantRouter.post(
  '/revisions',
  validateBody(createWritingRevisionSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const created = await createRevisionForUser(user.id, req.body as CreateWritingRevisionInput);
    res.status(201).json({ data: created });
  }),
);

// PATCH /api/writing-assistant/revisions/:id
writingAssistantRouter.patch(
  '/revisions/:id',
  validateBody(updateWritingRevisionSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const updated = await updateRevisionForUser(
      id,
      user.id,
      req.body as UpdateWritingRevisionInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Saved revision not found.', 'NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

// DELETE /api/writing-assistant/revisions/:id
writingAssistantRouter.delete(
  '/revisions/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const deleted = await deleteRevisionForUser(id, user.id);
    if (!deleted) {
      throw new HttpError(404, 'Saved revision not found.', 'NOT_FOUND');
    }
    res.json({ data: { deleted: true, id } });
  }),
);

// POST /api/writing-assistant/revisions/:id/send-to-studio
writingAssistantRouter.post(
  '/revisions/:id/send-to-studio',
  validateBody(sendRevisionToStudioSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const body = req.body as {
      mode: 'append' | 'create';
      targetDocumentId?: number | null;
      newDocumentTitle?: string;
    };

    const result = await sendRevisionToWritingStudio(id, user.id, body);
    if (!result) {
      throw new HttpError(404, 'Saved revision not found.', 'NOT_FOUND');
    }
    if (result === 'TARGET_NOT_FOUND') {
      throw new HttpError(404, 'Target Writing Studio document not found.', 'TARGET_NOT_FOUND');
    }
    res.json({ data: result });
  }),
);
