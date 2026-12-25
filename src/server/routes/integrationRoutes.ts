import { Router } from 'express';
import { requireAuth } from '../middleware/auth.ts';
import { semanticScholarRateLimiter } from '../middleware/security.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { semanticScholarSearchSchema } from '../../validation/schemas.ts';
import {
  assertOrcidEnabled,
  getIntegrationStatus,
  getOrcidStatus,
  searchSemanticScholar,
} from '../services/externalIntegrations.ts';

export const integrationRouter = Router();

integrationRouter.get('/status', (_req, res) => {
  res.json({ data: getIntegrationStatus() });
});

integrationRouter.get(
  '/semantic-scholar/search',
  requireAuth,
  semanticScholarRateLimiter,
  asyncHandler(async (req, res) => {
    const parsed = semanticScholarSearchSchema.safeParse(req.query);
    if (!parsed.success) {
      throw parsed.error;
    }
    const result = await searchSemanticScholar(parsed.data);
    res.json({ data: result });
  }),
);

integrationRouter.get('/orcid/status', (_req, res) => {
  res.json({ data: getOrcidStatus() });
});

integrationRouter.get(
  '/orcid/authorize',
  asyncHandler(async (_req, _res) => {
    assertOrcidEnabled();
    throw new HttpError(
      501,
      'ORCID OAuth flow is not yet enabled in this workspace phase.',
      'ORCID_NOT_IMPLEMENTED',
    );
  }),
);

integrationRouter.post(
  '/orcid/connect',
  asyncHandler(async (_req, _res) => {
    assertOrcidEnabled();
    throw new HttpError(
      501,
      'ORCID account linking is not yet enabled in this workspace phase.',
      'ORCID_NOT_IMPLEMENTED',
    );
  }),
);
