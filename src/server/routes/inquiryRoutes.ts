import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { createInquirySchema, type CreateInquiryInput } from '../../validation/schemas.ts';
import { createInstitutionalInquiry } from '../../db/repositories/inquiryRepository.ts';

export const inquiryRouter = Router();

inquiryRouter.post(
  '/',
  validateBody(createInquirySchema),
  asyncHandler(async (req, res) => {
    const input = req.body as CreateInquiryInput;
    const inquiry = await createInstitutionalInquiry(input);
    res.status(201).json({ data: inquiry });
  }),
);
