import { Router, type Response } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  createVersionSnapshotSchema,
  createWritingDocumentSchema,
  updateWritingDocumentSchema,
  writingAiAssistSchema,
  type CreateWritingDocumentInput,
  type UpdateWritingDocumentInput,
  type WritingAiAssistInput,
} from '../../validation/schemas.ts';
import {
  createManualVersionSnapshot,
  createWritingDocumentForUser,
  deleteWritingDocumentForUser,
  duplicateWritingDocumentForUser,
  getWritingDocumentById,
  listVersionsForDocument,
  listWritingDocumentsForUser,
  restoreVersionForDocument,
  updateWritingDocumentForUser,
} from '../../db/repositories/writingRepository.ts';
import { runWritingAiAssist } from '../services/writingAiService.ts';
import {
  buildDocxBuffer,
  buildPdfBuffer,
  sanitizeDownloadFilename,
} from '../services/documentExportService.ts';

export const writingRouter = Router();

writingRouter.use(requireAuth);

function parseId(raw: string | string[] | undefined, label = 'document ID'): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) {
    throw new HttpError(400, `Invalid ${label}.`, 'INVALID_ID');
  }
  return num;
}

async function resolveUser(req: AuthRequest) {
  return getOrCreateUser(
    req.user!.uid,
    req.user!.email ?? '',
    typeof req.user!.name === 'string' ? req.user!.name : undefined,
  );
}

const DOC_TYPE_LABELS: Record<string, string> = {
  research_proposal: 'Research Proposal',
  thesis: 'Thesis',
  dissertation: 'Dissertation',
  research_article: 'Research Article',
  literature_review: 'Literature Review',
  systematic_review: 'Systematic Review',
  scoping_review: 'Scoping Review',
  research_report: 'Research Report',
  conference_paper: 'Conference Paper',
  abstract: 'Abstract',
  introduction: 'Introduction',
  methodology: 'Methodology',
  results: 'Results',
  discussion: 'Discussion',
  conclusion: 'Conclusion',
};

// GET /api/writing/documents
writingRouter.get(
  '/documents',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const docType = typeof req.query.docType === 'string' ? req.query.docType : undefined;
    const projectId =
      typeof req.query.projectId === 'string' && /^\d+$/.test(req.query.projectId)
        ? Number.parseInt(req.query.projectId, 10)
        : undefined;
    const includeArchived =
      req.query.includeArchived === 'true' || req.query.includeArchived === '1';

    const items = await listWritingDocumentsForUser(user.id, {
      q,
      docType,
      projectId,
      includeArchived,
    });
    res.json({ data: items });
  }),
);

// POST /api/writing/documents
writingRouter.post(
  '/documents',
  validateBody(createWritingDocumentSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const created = await createWritingDocumentForUser(
      user.id,
      req.body as CreateWritingDocumentInput,
    );
    res.status(201).json({ data: created });
  }),
);

// POST /api/writing/ai-assist (14 Gemini writing actions)
writingRouter.post(
  '/ai-assist',
  validateBody(writingAiAssistSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await resolveUser(req);
    const result = await runWritingAiAssist(req.body as WritingAiAssistInput);
    res.json({ data: result });
  }),
);

// GET /api/writing/documents/:id
writingRouter.get(
  '/documents/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const doc = await getWritingDocumentById(id, user.id);
    if (!doc) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }
    res.json({ data: doc });
  }),
);

// PATCH /api/writing/documents/:id
writingRouter.patch(
  '/documents/:id',
  validateBody(updateWritingDocumentSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const updated = await updateWritingDocumentForUser(
      id,
      user.id,
      req.body as UpdateWritingDocumentInput,
    );
    if (!updated) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }
    res.json({ data: updated });
  }),
);

// DELETE /api/writing/documents/:id
writingRouter.delete(
  '/documents/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const removed = await deleteWritingDocumentForUser(id, user.id);
    if (!removed) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }
    res.json({ data: { deleted: true, id } });
  }),
);

// POST /api/writing/documents/:id/duplicate
writingRouter.post(
  '/documents/:id/duplicate',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const duplicated = await duplicateWritingDocumentForUser(id, user.id);
    if (!duplicated) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }
    res.status(201).json({ data: duplicated });
  }),
);

// GET /api/writing/documents/:id/versions
writingRouter.get(
  '/documents/:id/versions',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const versions = await listVersionsForDocument(id, user.id);
    if (!versions) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }
    res.json({ data: versions });
  }),
);

// POST /api/writing/documents/:id/versions
writingRouter.post(
  '/documents/:id/versions',
  validateBody(createVersionSnapshotSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const label = (req.body as { label: string }).label;
    const created = await createManualVersionSnapshot(id, user.id, label);
    if (!created) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }
    res.status(201).json({ data: created });
  }),
);

// POST /api/writing/documents/:id/versions/:versionId/restore
writingRouter.post(
  '/documents/:id/versions/:versionId/restore',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const versionId = parseId(req.params.versionId, 'version ID');
    const restored = await restoreVersionForDocument(id, versionId, user.id);
    if (!restored) {
      throw new HttpError(404, 'Document version not found.', 'NOT_FOUND');
    }
    res.json({ data: restored });
  }),
);

// GET /api/writing/documents/:id/export?format=docx|pdf
writingRouter.get(
  '/documents/:id/export',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id);
    const format = req.query.format === 'pdf' ? 'pdf' : req.query.format === 'docx' ? 'docx' : null;
    if (!format) {
      throw new HttpError(400, 'Specify export format: docx or pdf.', 'INVALID_FORMAT');
    }

    const doc = await getWritingDocumentById(id, user.id);
    if (!doc) {
      throw new HttpError(404, 'Document not found.', 'NOT_FOUND');
    }

    const payload = {
      title: doc.title,
      docTypeLabel: DOC_TYPE_LABELS[doc.docType] ?? 'Academic Document',
      contentHtml: doc.contentHtml,
      projectTitle: doc.projectTitle,
      authorName: user.displayName,
      updatedAt:
        doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : String(doc.updatedAt),
    };

    const filename = sanitizeDownloadFilename(doc.title, format);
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
