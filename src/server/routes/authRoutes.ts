import { Router } from 'express';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  completeRegistrationSchema,
  deleteAccountSchema,
  updateProfileSchema,
  updateSettingsSchema,
  type CompleteRegistrationInput,
  type UpdateProfileInput,
  type UpdateSettingsInput,
} from '../../validation/schemas.ts';
import {
  completeUserRegistration,
  countUsersByRole,
  deleteUserByUid,
  getOrCreateUser,
  updateUserProfile,
  updateUserSettings,
} from '../../db/repositories/userRepository.ts';

export const authRouter = Router();

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const displayName = typeof req.user!.name === 'string' ? req.user!.name : undefined;
    const emailVerified = Boolean(req.user!.email_verified);

    const user = await getOrCreateUser(uid, email, displayName, emailVerified);
    res.json({ data: user });
  }),
);

authRouter.post(
  '/register-profile',
  requireAuth,
  validateBody(completeRegistrationSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const emailVerified = Boolean(req.user!.email_verified);
    const input = req.body as CompleteRegistrationInput;

    const user = await completeUserRegistration(uid, email, input, emailVerified);
    res.status(201).json({ data: user });
  }),
);

authRouter.patch(
  '/profile',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const uid = req.user!.uid;
    const input = req.body as UpdateProfileInput;
    const updated = await updateUserProfile(uid, input);
    if (!updated) {
      throw new HttpError(404, 'User profile not found.', 'USER_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

authRouter.patch(
  '/settings',
  requireAuth,
  validateBody(updateSettingsSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const uid = req.user!.uid;
    const input = req.body as UpdateSettingsInput;
    const updated = await updateUserSettings(uid, input);
    if (!updated) {
      throw new HttpError(404, 'User profile not found.', 'USER_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

authRouter.delete(
  '/account',
  requireAuth,
  validateBody(deleteAccountSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const uid = req.user!.uid;
    const deleted = await deleteUserByUid(uid);
    if (!deleted) {
      throw new HttpError(404, 'User account record not found.', 'USER_NOT_FOUND');
    }
    res.json({ data: { deleted: true } });
  }),
);

authRouter.get(
  '/admin/overview',
  requireAuth,
  requireRole(['administrator']),
  asyncHandler(async (_req, res) => {
    const summary = await countUsersByRole();
    res.json({ data: summary });
  }),
);
