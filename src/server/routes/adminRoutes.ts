import { Router, type Response } from 'express';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  adminUpdateUserSchema,
  createAnnouncementSchema,
  createFaqSchema,
  createTemplateSchema,
  updateFaqSchema,
  updateTemplateSchema,
} from '../../validation/schemas.ts';
import {
  createAnnouncement,
  createFaq,
  createTemplate,
  deleteAnnouncement,
  deleteFaq,
  deleteTemplate,
  getAdminMetrics,
  listAdminJournals,
  listAdminUsers,
  listAllAnnouncements,
  listAllFaqs,
  listAllTemplates,
  listSystemLogs,
  updateAdminUser,
  updateFaq,
  updateTemplate,
} from '../../db/repositories/platformRepository.ts';
import { getIntegrationStatus } from '../services/externalIntegrations.ts';
import { isGeminiConfigured } from '../config/env.ts';
import { ACADEMIC_PHRASE_BANK, PHRASE_CATEGORIES, PHRASE_CATEGORY_LABELS } from '../../data/academicPhraseBank.ts';

export const adminRouter = Router();

// Strictly enforce authentication AND PostgreSQL administrator role on every route
adminRouter.use(requireAuth, requireRole(['administrator']));

function parseId(raw: string | string[] | undefined): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(val ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) throw new HttpError(400, 'Invalid ID.', 'INVALID_ID');
  return num;
}

async function resolveAdmin(req: AuthRequest) {
  return getOrCreateUser(
    req.user!.uid,
    req.user!.email ?? '',
    typeof req.user!.name === 'string' ? req.user!.name : undefined,
  );
}

// GET /api/admin/metrics
adminRouter.get(
  '/metrics',
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const metrics = await getAdminMetrics();
    res.json({ data: metrics });
  }),
);

// GET /api/admin/users
adminRouter.get(
  '/users',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const rows = await listAdminUsers({ q, role, status });
    res.json({ data: rows });
  }),
);

// PATCH /api/admin/users/:id
adminRouter.patch(
  '/users/:id',
  validateBody(adminUpdateUserSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const id = parseId(req.params.id);
    const result = await updateAdminUser(id, actor.id, req.body);
    if (!result) throw new HttpError(404, 'User not found.', 'NOT_FOUND');
    if (result === 'CANNOT_SUSPEND_SELF') {
      throw new HttpError(400, 'You cannot suspend your own administrator account.', 'SELF_SUSPEND');
    }
    res.json({ data: result });
  }),
);

// GET /api/admin/content
adminRouter.get(
  '/content',
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const [templates, faqs, announcements, journals] = await Promise.all([
      listAllTemplates(),
      listAllFaqs(),
      listAllAnnouncements(),
      listAdminJournals(),
    ]);
    const phraseCategories = PHRASE_CATEGORIES.map((cat) => ({
      key: cat,
      label: PHRASE_CATEGORY_LABELS[cat].en,
      entryCount: ACADEMIC_PHRASE_BANK.filter((p) => p.category === cat).length,
    }));
    res.json({ data: { templates, faqs, announcements, journals, phraseCategories } });
  }),
);

// Templates CRUD
adminRouter.post(
  '/templates',
  validateBody(createTemplateSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const created = await createTemplate(actor.id, req.body);
    res.status(201).json({ data: created });
  }),
);

adminRouter.patch(
  '/templates/:id',
  validateBody(updateTemplateSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const updated = await updateTemplate(parseId(req.params.id), actor.id, req.body);
    if (!updated) throw new HttpError(404, 'Template not found.', 'NOT_FOUND');
    res.json({ data: updated });
  }),
);

adminRouter.delete(
  '/templates/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const deleted = await deleteTemplate(parseId(req.params.id), actor.id);
    if (!deleted) throw new HttpError(404, 'Template not found.', 'NOT_FOUND');
    res.json({ data: { deleted: true } });
  }),
);

// FAQs CRUD
adminRouter.post(
  '/faqs',
  validateBody(createFaqSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const created = await createFaq(actor.id, req.body);
    res.status(201).json({ data: created });
  }),
);

adminRouter.patch(
  '/faqs/:id',
  validateBody(updateFaqSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const updated = await updateFaq(parseId(req.params.id), actor.id, req.body);
    if (!updated) throw new HttpError(404, 'FAQ item not found.', 'NOT_FOUND');
    res.json({ data: updated });
  }),
);

adminRouter.delete(
  '/faqs/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const deleted = await deleteFaq(parseId(req.params.id), actor.id);
    if (!deleted) throw new HttpError(404, 'FAQ item not found.', 'NOT_FOUND');
    res.json({ data: { deleted: true } });
  }),
);

// Announcements CRUD
adminRouter.post(
  '/announcements',
  validateBody(createAnnouncementSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const created = await createAnnouncement(actor.id, req.body);
    res.status(201).json({ data: created });
  }),
);

adminRouter.delete(
  '/announcements/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const actor = await resolveAdmin(req);
    const deleted = await deleteAnnouncement(parseId(req.params.id), actor.id);
    if (!deleted) throw new HttpError(404, 'Announcement not found.', 'NOT_FOUND');
    res.json({ data: { deleted: true } });
  }),
);

// GET /api/admin/system
adminRouter.get(
  '/system',
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const logs = await listSystemLogs();
    const integrations = getIntegrationStatus();
    res.json({
      data: {
        ...logs,
        integrations: {
          ...integrations,
          geminiConfigured: isGeminiConfigured(),
        },
      },
    });
  }),
);
