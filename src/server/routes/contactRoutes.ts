import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createContactMessageSchema,
  type CreateContactMessageInput,
} from '../../validation/schemas.ts';
import { createContactMessage } from '../../db/repositories/contactRepository.ts';

export const contactRouter = Router();

contactRouter.post(
  '/',
  validateBody(createContactMessageSchema),
  asyncHandler(async (req, res) => {
    const input = req.body as CreateContactMessageInput;
    const record = await createContactMessage(input);
    res.status(201).json({ data: record });
  }),
);
