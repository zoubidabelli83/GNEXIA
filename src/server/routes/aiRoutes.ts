import { Router } from 'express';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { mentorQuestionSchema, type MentorQuestionInput } from '../../validation/schemas.ts';
import { refineResearchQuestion } from '../services/aiService.ts';

export const aiRouter = Router();

aiRouter.post(
  '/research-question',
  requireAuth,
  validateBody(mentorQuestionSchema),
  asyncHandler(async (req, res) => {
    const input = req.body as MentorQuestionInput;
    const result = await refineResearchQuestion(input);
    res.json({ data: result });
  }),
);
