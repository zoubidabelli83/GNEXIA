import { Router, type Response } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  runManuscriptCheckSchema,
  type RunManuscriptCheckInput,
} from '../../validation/schemas.ts';
import {
  deleteManuscriptCheckForUser,
  listManuscriptChecksForUser,
  listProjectDocumentsForUser,
  runAndSaveManuscriptCheck,
} from '../../db/repositories/publicationRepository.ts';

export const manuscriptCheckerRouter = Router();

manuscriptCheckerRouter.use(requireAuth);

function parseId(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, 'Invalid report ID.', 'INVALID_ID');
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

// GET /api/manuscript-checker/my-documents (links My Documents across projects)
manuscriptCheckerRouter.get(
  '/my-documents',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const docs = await listProjectDocumentsForUser(user.id);
    res.json({ data: docs });
  }),
);

// GET /api/manuscript-checker/reports
manuscriptCheckerRouter.get(
  '/reports',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const reports = await listManuscriptChecksForUser(user.id);
    res.json({ data: reports });
  }),
);

// POST /api/manuscript-checker/run
manuscriptCheckerRouter.post(
  '/run',
  validateBody(runManuscriptCheckSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const result = await runAndSaveManuscriptCheck(user.id, req.body as RunManuscriptCheckInput);
    if (result === 'SOURCE_NOT_FOUND') {
      throw new HttpError(404, 'Selected document was not found.', 'SOURCE_NOT_FOUND');
    }
    res.status(201).json({ data: result });
  }),
);

// DELETE /api/manuscript-checker/reports/:id
manuscriptCheckerRouter.delete(
  '/reports/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const deleted = await deleteManuscriptCheckForUser(id, user.id);
    if (!deleted) {
      throw new HttpError(404, 'Check report not found.', 'NOT_FOUND');
    }
    res.json({ data: { deleted: true, id } });
  }),
);
