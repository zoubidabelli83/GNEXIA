import { Router } from 'express';
import { getHealthStatus } from '../services/healthService.ts';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ data: getHealthStatus() });
});
