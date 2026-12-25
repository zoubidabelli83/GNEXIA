import { Router, type Response } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  createSavedJournalSchema,
  journalMatchSchema,
  journalSearchSchema,
  updateSavedJournalSchema,
  type CreateSavedJournalInput,
  type JournalMatchInput,
  type JournalSearchInput,
  type UpdateSavedJournalInput,
} from '../../validation/schemas.ts';
import { matchJournalsWithGemini, searchJournals } from '../services/journalFinderService.ts';
import {
  createSavedJournalForUser,
  deleteSavedJournalForUser,
  listSavedJournalsForUser,
  updateSavedJournalForUser,
} from '../../db/repositories/publicationRepository.ts';

export const journalRouter = Router();

journalRouter.use(requireAuth);

function parseId(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, 'Invalid journal ID.', 'INVALID_ID');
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

// POST /api/journals/search (live OpenAlex Sources lookup)
journalRouter.post(
  '/search',
  validateBody(journalSearchSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await resolveUser(req);
    const results = await searchJournals(req.body as JournalSearchInput);
    res.json({ data: results });
  }),
);

// POST /api/journals/match (Gemini ranking over real OpenAlex journals)
journalRouter.post(
  '/match',
  validateBody(journalMatchSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await resolveUser(req);
    const result = await matchJournalsWithGemini(req.body as JournalMatchInput);
    res.json({ data: result });
  }),
);

// GET /api/journals/saved
journalRouter.get(
  '/saved',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const rows = await listSavedJournalsForUser(user.id, q);
    res.json({ data: rows });
  }),
);

// POST /api/journals/saved
journalRouter.post(
  '/saved',
  validateBody(createSavedJournalSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const created = await createSavedJournalForUser(user.id, req.body as CreateSavedJournalInput);
    res.status(201).json({ data: created });
  }),
);

// PATCH /api/journals/saved/:id
journalRouter.patch(
  '/saved/:id',
  validateBody(updateSavedJournalSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const updated = await updateSavedJournalForUser(
      id,
      user.id,
      req.body as UpdateSavedJournalInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Saved journal not found.', 'NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

// DELETE /api/journals/saved/:id
journalRouter.delete(
  '/saved/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const deleted = await deleteSavedJournalForUser(id, user.id);
    if (!deleted) {
      throw new HttpError(404, 'Saved journal not found.', 'NOT_FOUND');
    }
    res.json({ data: { deleted: true, id } });
  }),
);
