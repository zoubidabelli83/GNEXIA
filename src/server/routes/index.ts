import { Router } from 'express';
import { healthRouter } from './healthRoutes.ts';
import { authRouter } from './authRoutes.ts';
import { dashboardRouter } from './dashboardRoutes.ts';
import { projectRouter } from './projectRoutes.ts';
import { literatureRouter } from './literatureRoutes.ts';
import { literatureReviewRouter } from './literatureReviewRoutes.ts';
import { referenceRouter } from './referenceRoutes.ts';
import { researchGapRouter } from './researchGapRoutes.ts';
import { methodologyRouter } from './methodologyRoutes.ts';
import { writingRouter } from './writingRoutes.ts';
import { writingAssistantRouter } from './writingAssistantRoutes.ts';
import { journalRouter } from './journalRoutes.ts';
import { manuscriptCheckerRouter } from './manuscriptCheckerRoutes.ts';
import { aiAssistantRouter } from './aiAssistantRoutes.ts';
import { notificationRouter } from './notificationRoutes.ts';
import { adminRouter } from './adminRoutes.ts';
import { inquiryRouter } from './inquiryRoutes.ts';
import { aiRouter } from './aiRoutes.ts';
import { integrationRouter } from './integrationRoutes.ts';
import { contactRouter } from './contactRoutes.ts';
import { publicApiRateLimiter } from '../middleware/security.ts';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/projects', projectRouter);
apiRouter.use('/literature', publicApiRateLimiter, literatureRouter);
apiRouter.use('/literature-reviews', literatureReviewRouter);
apiRouter.use('/references', referenceRouter);
apiRouter.use('/research-gaps', researchGapRouter);
apiRouter.use('/methodologies', methodologyRouter);
apiRouter.use('/writing', writingRouter);
apiRouter.use('/writing-assistant', writingAssistantRouter);
apiRouter.use('/journals', journalRouter);
apiRouter.use('/manuscript-checker', manuscriptCheckerRouter);
apiRouter.use('/ai-assistant', aiAssistantRouter);
apiRouter.use('/notifications', notificationRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/inquiries', publicApiRateLimiter, inquiryRouter);
apiRouter.use('/contact', publicApiRateLimiter, contactRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/integrations', integrationRouter);

apiRouter.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.', code: 'API_NOT_FOUND' });
});
