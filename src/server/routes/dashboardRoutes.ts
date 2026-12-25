import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import { getDashboardSummaryForUser } from '../../db/repositories/projectRepository.ts';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const user = await getOrCreateUser(
      uid,
      email,
      typeof req.user!.name === 'string' ? req.user!.name : undefined,
    );
    const summary = await getDashboardSummaryForUser(user.id);
    res.json({ data: summary });
  }),
);
