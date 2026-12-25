import { Router, type Response } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import { updateNotificationReadSchema } from '../../validation/schemas.ts';
import {
  deleteNotificationForUser,
  markAllNotificationsRead,
  markNotificationReadState,
  syncAndListNotifications,
} from '../../db/repositories/platformRepository.ts';

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

function parseId(raw: string | string[] | undefined): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(val ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, 'Invalid notification ID.', 'INVALID_ID');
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

// GET /api/notifications
notificationRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const unreadOnly = req.query.unreadOnly === 'true' || req.query.unreadOnly === '1';
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const result = await syncAndListNotifications(user.id, { unreadOnly, type });
    res.json({ data: result });
  }),
);

// POST /api/notifications/mark-all-read
notificationRouter.post(
  '/mark-all-read',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    await markAllNotificationsRead(user.id);
    res.json({ data: { ok: true } });
  }),
);

// PATCH /api/notifications/:id
notificationRouter.patch(
  '/:id',
  validateBody(updateNotificationReadSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const updated = await markNotificationReadState(id, user.id, Boolean(req.body.isRead));
    if (!updated) throw new HttpError(404, 'Notification not found.', 'NOT_FOUND');
    res.json({ data: updated });
  }),
);

// DELETE /api/notifications/:id
notificationRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const deleted = await deleteNotificationForUser(id, user.id);
    if (!deleted) throw new HttpError(404, 'Notification not found.', 'NOT_FOUND');
    res.json({ data: { deleted: true, id } });
  }),
);
