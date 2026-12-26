import { Router } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import {
  createDocumentSchema,
  createNoteSchema,
  createProjectSchema,
  createReferenceSchema,
  createTaskSchema,
  projectStatusSchema,
  researchLifecycleStageSchema,
  researchTypeSchema,
  updateDocumentSchema,
  updateNoteSchema,
  updateProjectSchema,
  updateTaskSchema,
  type CreateDocumentInput,
  type CreateNoteInput,
  type CreateProjectInput,
  type CreateReferenceInput,
  type CreateTaskInput,
  type UpdateDocumentInput,
  type UpdateNoteInput,
  type UpdateProjectInput,
  type UpdateTaskInput,
} from '../../validation/schemas.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  archiveProjectForUser,
  createDocumentForProject,
  createNoteForProject,
  createProjectForUser,
  createReferenceForProject,
  createTaskForProject,
  deleteDocumentForProject,
  deleteNoteForProject,
  deleteProjectForUser,
  deleteReferenceForProject,
  deleteTaskForProject,
  duplicateProjectForUser,
  getProjectDocumentByIdForUser,
  getProjectWorkspaceForUser,
  listAllProjectDocumentsForUser,
  listProjectsForUser,
  updateDocumentForProject,
  updateNoteForProject,
  updateProjectForUser,
  updateTaskForProject,
  type ListProjectsFilters,
  type ProjectSortOption,
} from '../../db/repositories/projectRepository.ts';
import {
  buildDocxBuffer,
  buildPdfBuffer,
  plainTextToSafeHtml,
  sanitizeDownloadFilename,
} from '../services/documentExportService.ts';

const PROJECT_DOC_TYPE_LABELS: Record<string, string> = {
  outline: 'Outline',
  draft: 'Draft',
  review: 'Review',
  submission: 'Submission',
  other: 'Project Document',
};

export const projectRouter = Router();

projectRouter.use(requireAuth);

function parsePositiveId(raw: string | undefined, label = 'identifier'): number {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `Invalid ${label}.`, 'INVALID_ID');
  }
  return parsed;
}

async function resolveUser(req: AuthRequest) {
  return getOrCreateUser(
    req.user!.uid,
    req.user!.email ?? '',
    typeof req.user!.name === 'string' ? req.user!.name : undefined,
  );
}

const ALLOWED_SORTS = new Set<ProjectSortOption>([
  'updated_desc',
  'created_desc',
  'title_asc',
  'target_date_asc',
  'progress_desc',
]);

projectRouter.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const filters: ListProjectsFilters = {};

    const searchParam = req.query['search'];
    if (typeof searchParam === 'string' && searchParam.trim().length > 0) {
      filters.search = searchParam.trim().slice(0, 120);
    }

    const statusParam = req.query['status'];
    if (typeof statusParam === 'string' && statusParam.length > 0 && statusParam !== 'all') {
      const parsed = projectStatusSchema.safeParse(statusParam);
      if (parsed.success) filters.status = parsed.data;
    }

    const typeParam = req.query['researchType'];
    if (typeof typeParam === 'string' && typeParam.length > 0 && typeParam !== 'all') {
      const parsed = researchTypeSchema.safeParse(typeParam);
      if (parsed.success) filters.researchType = parsed.data;
    }

    const stageParam = req.query['stage'];
    if (typeof stageParam === 'string' && stageParam.length > 0 && stageParam !== 'all') {
      const parsed = researchLifecycleStageSchema.safeParse(stageParam);
      if (parsed.success) filters.stage = parsed.data;
    }

    const sortParam = req.query['sort'];
    if (typeof sortParam === 'string' && ALLOWED_SORTS.has(sortParam as ProjectSortOption)) {
      filters.sort = sortParam as ProjectSortOption;
    }

    const projects = await listProjectsForUser(user.id, filters);
    res.json({ data: projects });
  }),
);

projectRouter.post(
  '/',
  validateBody(createProjectSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const input = req.body as CreateProjectInput;
    const project = await createProjectForUser(user.id, input);
    res.status(201).json({ data: project });
  }),
);

// Static route MUST be registered before '/:id' so 'documents' is never parsed as an ID.
projectRouter.get(
  '/documents/all',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await resolveUser(req);
    const documents = await listAllProjectDocumentsForUser(user.id);
    res.json({ data: documents });
  }),
);

projectRouter.get(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const workspace = await getProjectWorkspaceForUser(user.id, projectId);
    if (!workspace) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.json({ data: workspace });
  }),
);

projectRouter.patch(
  '/:id',
  validateBody(updateProjectSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const input = req.body as UpdateProjectInput;
    const updated = await updateProjectForUser(user.id, projectId, input);
    if (!updated) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

projectRouter.post(
  '/:id/duplicate',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const duplicated = await duplicateProjectForUser(user.id, projectId);
    if (!duplicated) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(201).json({ data: duplicated });
  }),
);

projectRouter.post(
  '/:id/archive',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const archived = await archiveProjectForUser(user.id, projectId);
    if (!archived) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.json({ data: archived });
  }),
);

projectRouter.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const deleted = await deleteProjectForUser(user.id, projectId);
    if (!deleted) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.json({ data: { id: projectId, deleted: true } });
  }),
);

/* =========================== Tasks =========================== */

projectRouter.post(
  '/:id/tasks',
  validateBody(createTaskSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const result = await createTaskForProject(user.id, projectId, req.body as CreateTaskInput);
    if (!result) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(201).json({ data: result });
  }),
);

projectRouter.patch(
  '/:id/tasks/:taskId',
  validateBody(updateTaskSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const taskId = parsePositiveId(req.params['taskId'], 'task identifier');
    const user = await resolveUser(req);
    const result = await updateTaskForProject(
      user.id,
      projectId,
      taskId,
      req.body as UpdateTaskInput,
    );
    if (!result) {
      throw new HttpError(404, 'Task not found.', 'TASK_NOT_FOUND');
    }
    res.json({ data: result });
  }),
);

projectRouter.delete(
  '/:id/tasks/:taskId',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const taskId = parsePositiveId(req.params['taskId'], 'task identifier');
    const user = await resolveUser(req);
    const result = await deleteTaskForProject(user.id, projectId, taskId);
    if (!result) {
      throw new HttpError(404, 'Task not found.', 'TASK_NOT_FOUND');
    }
    res.json({ data: result });
  }),
);

/* =========================== References =========================== */

projectRouter.post(
  '/:id/references',
  validateBody(createReferenceSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const created = await createReferenceForProject(
      user.id,
      projectId,
      req.body as CreateReferenceInput,
    );
    if (!created) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(201).json({ data: created });
  }),
);

projectRouter.delete(
  '/:id/references/:refId',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const refId = parsePositiveId(req.params['refId'], 'reference identifier');
    const user = await resolveUser(req);
    const deleted = await deleteReferenceForProject(user.id, projectId, refId);
    if (!deleted) {
      throw new HttpError(404, 'Reference not found.', 'REFERENCE_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* =========================== Notes =========================== */

projectRouter.post(
  '/:id/notes',
  validateBody(createNoteSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const created = await createNoteForProject(user.id, projectId, req.body as CreateNoteInput);
    if (!created) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(201).json({ data: created });
  }),
);

projectRouter.patch(
  '/:id/notes/:noteId',
  validateBody(updateNoteSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const noteId = parsePositiveId(req.params['noteId'], 'note identifier');
    const user = await resolveUser(req);
    const updated = await updateNoteForProject(
      user.id,
      projectId,
      noteId,
      req.body as UpdateNoteInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Note not found.', 'NOTE_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

projectRouter.delete(
  '/:id/notes/:noteId',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const noteId = parsePositiveId(req.params['noteId'], 'note identifier');
    const user = await resolveUser(req);
    const deleted = await deleteNoteForProject(user.id, projectId, noteId);
    if (!deleted) {
      throw new HttpError(404, 'Note not found.', 'NOTE_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);

/* =========================== Documents =========================== */

projectRouter.post(
  '/:id/documents',
  validateBody(createDocumentSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const user = await resolveUser(req);
    const created = await createDocumentForProject(
      user.id,
      projectId,
      req.body as CreateDocumentInput,
    );
    if (!created) {
      throw new HttpError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }
    res.status(201).json({ data: created });
  }),
);

projectRouter.patch(
  '/:id/documents/:docId',
  validateBody(updateDocumentSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const docId = parsePositiveId(req.params['docId'], 'document identifier');
    const user = await resolveUser(req);
    const updated = await updateDocumentForProject(
      user.id,
      projectId,
      docId,
      req.body as UpdateDocumentInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Document not found.', 'DOCUMENT_NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

projectRouter.get(
  '/:id/documents/:docId/export',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const docId = parsePositiveId(req.params['docId'], 'document identifier');
    const rawFormat = req.query['format'];
    const format =
      rawFormat === 'docx' || rawFormat === 'pdf' || rawFormat === 'md' ? rawFormat : null;
    if (!format) {
      throw new HttpError(400, 'Specify export format: docx, pdf, or md.', 'INVALID_FORMAT');
    }

    const user = await resolveUser(req);
    const doc = await getProjectDocumentByIdForUser(user.id, projectId, docId);
    if (!doc) {
      throw new HttpError(404, 'Document not found.', 'DOCUMENT_NOT_FOUND');
    }

    const filename = sanitizeDownloadFilename(doc.title, format);
    if (format === 'md') {
      const markdown = `# ${doc.title}\n\n${doc.content ?? ''}\n`;
      const buffer = Buffer.from(markdown, 'utf-8');
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
      return;
    }

    const payload = {
      title: doc.title,
      docTypeLabel: PROJECT_DOC_TYPE_LABELS[doc.docType] ?? 'Project Document',
      contentHtml: plainTextToSafeHtml(doc.content ?? ''),
      projectTitle: doc.projectTitle,
      authorName: user.displayName,
      updatedAt:
        doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
    };

    if (format === 'docx') {
      const buffer = await buildDocxBuffer(payload);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
      return;
    }

    const buffer = await buildPdfBuffer(payload);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  }),
);

projectRouter.delete(
  '/:id/documents/:docId',
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveId(req.params['id'], 'project identifier');
    const docId = parsePositiveId(req.params['docId'], 'document identifier');
    const user = await resolveUser(req);
    const deleted = await deleteDocumentForProject(user.id, projectId, docId);
    if (!deleted) {
      throw new HttpError(404, 'Document not found.', 'DOCUMENT_NOT_FOUND');
    }
    res.json({ data: deleted });
  }),
);
