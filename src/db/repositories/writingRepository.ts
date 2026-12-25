import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureReviews,
  researchProjects,
  writingDocuments,
  writingDocumentVersions,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import {
  computeDocumentCounts,
  extractCitedReferenceIds,
  sanitizeDocumentHtml,
} from '../../utils/documentSanitizer.ts';
import type {
  CreateWritingDocumentInput,
  UpdateWritingDocumentInput,
} from '../../validation/schemas.ts';

async function assertProjectOwnedByUser(projectId: number | null | undefined, userId: number) {
  if (!projectId) return null;
  const [proj] = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return proj ?? null;
}

async function assertReviewOwnedByUser(reviewId: number | null | undefined, userId: number) {
  if (!reviewId) return null;
  const [rev] = await db
    .select({ id: literatureReviews.id, title: literatureReviews.title })
    .from(literatureReviews)
    .where(and(eq(literatureReviews.id, reviewId), eq(literatureReviews.userId, userId)))
    .limit(1);
  return rev ?? null;
}

export async function listWritingDocumentsForUser(
  userId: number,
  filters?: { q?: string; docType?: string; projectId?: number; includeArchived?: boolean },
) {
  try {
    const conditions = [eq(writingDocuments.userId, userId)];
    if (!filters?.includeArchived) {
      conditions.push(eq(writingDocuments.isArchived, false));
    }
    if (filters?.docType && filters.docType !== 'all') {
      conditions.push(eq(writingDocuments.docType, filters.docType as typeof writingDocuments.$inferSelect.docType));
    }
    if (filters?.projectId) {
      conditions.push(eq(writingDocuments.projectId, filters.projectId));
    }
    if (filters?.q?.trim()) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push(
        or(ilike(writingDocuments.title, pattern), ilike(writingDocuments.contentText, pattern))!,
      );
    }

    const rows = await db
      .select({
        id: writingDocuments.id,
        userId: writingDocuments.userId,
        projectId: writingDocuments.projectId,
        projectTitle: researchProjects.title,
        reviewId: writingDocuments.reviewId,
        reviewTitle: literatureReviews.title,
        title: writingDocuments.title,
        docType: writingDocuments.docType,
        status: writingDocuments.status,
        contentHtml: writingDocuments.contentHtml,
        contentText: writingDocuments.contentText,
        wordCount: writingDocuments.wordCount,
        charCount: writingDocuments.charCount,
        citationStyle: writingDocuments.citationStyle,
        citedReferenceIds: writingDocuments.citedReferenceIds,
        language: writingDocuments.language,
        isArchived: writingDocuments.isArchived,
        lastAutosavedAt: writingDocuments.lastAutosavedAt,
        createdAt: writingDocuments.createdAt,
        updatedAt: writingDocuments.updatedAt,
      })
      .from(writingDocuments)
      .leftJoin(researchProjects, eq(writingDocuments.projectId, researchProjects.id))
      .leftJoin(literatureReviews, eq(writingDocuments.reviewId, literatureReviews.id))
      .where(and(...conditions))
      .orderBy(desc(writingDocuments.updatedAt));

    if (rows.length === 0) return [];

    const versionCounts = await db
      .select({
        documentId: writingDocumentVersions.documentId,
        value: count(),
      })
      .from(writingDocumentVersions)
      .where(eq(writingDocumentVersions.userId, userId))
      .groupBy(writingDocumentVersions.documentId);

    const vMap = new Map(versionCounts.map((vc) => [vc.documentId, Number(vc.value)]));
    return rows.map((row) => ({
      ...row,
      versionCount: vMap.get(row.id) ?? 0,
    }));
  } catch (error) {
    wrapDatabaseError('listWritingDocumentsForUser', error);
  }
}

export async function getWritingDocumentById(documentId: number, userId: number) {
  try {
    const [row] = await db
      .select({
        id: writingDocuments.id,
        userId: writingDocuments.userId,
        projectId: writingDocuments.projectId,
        projectTitle: researchProjects.title,
        reviewId: writingDocuments.reviewId,
        reviewTitle: literatureReviews.title,
        title: writingDocuments.title,
        docType: writingDocuments.docType,
        status: writingDocuments.status,
        contentHtml: writingDocuments.contentHtml,
        contentText: writingDocuments.contentText,
        wordCount: writingDocuments.wordCount,
        charCount: writingDocuments.charCount,
        citationStyle: writingDocuments.citationStyle,
        citedReferenceIds: writingDocuments.citedReferenceIds,
        language: writingDocuments.language,
        isArchived: writingDocuments.isArchived,
        lastAutosavedAt: writingDocuments.lastAutosavedAt,
        createdAt: writingDocuments.createdAt,
        updatedAt: writingDocuments.updatedAt,
      })
      .from(writingDocuments)
      .leftJoin(researchProjects, eq(writingDocuments.projectId, researchProjects.id))
      .leftJoin(literatureReviews, eq(writingDocuments.reviewId, literatureReviews.id))
      .where(and(eq(writingDocuments.id, documentId), eq(writingDocuments.userId, userId)))
      .limit(1);

    return row ?? null;
  } catch (error) {
    wrapDatabaseError('getWritingDocumentById', error);
  }
}

async function createVersionRow(params: {
  documentId: number;
  userId: number;
  label: string;
  title: string;
  contentHtml: string;
  wordCount: number;
  charCount: number;
  isAutosave: boolean;
}) {
  const [maxRow] = await db
    .select({ maxVer: sql<number>`COALESCE(MAX(${writingDocumentVersions.versionNumber}), 0)` })
    .from(writingDocumentVersions)
    .where(eq(writingDocumentVersions.documentId, params.documentId));

  const nextVersion = Number(maxRow?.maxVer ?? 0) + 1;

  const [created] = await db
    .insert(writingDocumentVersions)
    .values({
      documentId: params.documentId,
      userId: params.userId,
      versionNumber: nextVersion,
      label: params.label,
      title: params.title,
      contentHtml: params.contentHtml,
      wordCount: params.wordCount,
      charCount: params.charCount,
      isAutosave: params.isAutosave,
    })
    .returning();

  return created;
}

export async function createWritingDocumentForUser(
  userId: number,
  input: CreateWritingDocumentInput,
) {
  try {
    const project = await assertProjectOwnedByUser(input.projectId, userId);
    const review = await assertReviewOwnedByUser(input.reviewId, userId);

    const sanitizedHtml = sanitizeDocumentHtml(input.contentHtml);
    const { plainText, wordCount, charCount } = computeDocumentCounts(sanitizedHtml);
    const citedReferenceIds = extractCitedReferenceIds(sanitizedHtml);

    const [created] = await db
      .insert(writingDocuments)
      .values({
        userId,
        projectId: project?.id ?? null,
        reviewId: review?.id ?? null,
        title: input.title,
        docType: input.docType,
        status: input.status,
        contentHtml: sanitizedHtml,
        contentText: plainText,
        wordCount,
        charCount,
        citationStyle: input.citationStyle,
        citedReferenceIds,
        language: input.language,
        isArchived: input.status === 'archived',
      })
      .returning();

    await createVersionRow({
      documentId: created.id,
      userId,
      label: 'Initial version',
      title: created.title,
      contentHtml: created.contentHtml,
      wordCount: created.wordCount,
      charCount: created.charCount,
      isAutosave: false,
    });

    await db.insert(activityLogs).values({
      userId,
      projectId: project?.id ?? null,
      action: 'created_writing_document',
      entityType: 'writing_document',
      entityTitle: created.title,
    });

    return {
      ...created,
      projectTitle: project?.title ?? null,
      reviewTitle: review?.title ?? null,
      versionCount: 1,
    };
  } catch (error) {
    wrapDatabaseError('createWritingDocumentForUser', error);
  }
}

export async function updateWritingDocumentForUser(
  documentId: number,
  userId: number,
  input: UpdateWritingDocumentInput,
) {
  try {
    const existing = await getWritingDocumentById(documentId, userId);
    if (!existing) return null;

    let projectId = existing.projectId;
    if (input.projectId !== undefined) {
      const project = await assertProjectOwnedByUser(input.projectId, userId);
      projectId = project?.id ?? null;
    }

    let reviewId = existing.reviewId;
    if (input.reviewId !== undefined) {
      const review = await assertReviewOwnedByUser(input.reviewId, userId);
      reviewId = review?.id ?? null;
    }

    const nextHtml =
      input.contentHtml !== undefined ? sanitizeDocumentHtml(input.contentHtml) : existing.contentHtml;
    const { plainText, wordCount, charCount } = computeDocumentCounts(nextHtml);
    const citedReferenceIds = extractCitedReferenceIds(nextHtml);

    const nextIsArchived =
      input.isArchived !== undefined
        ? input.isArchived
        : input.status === 'archived'
          ? true
          : input.status !== undefined
            ? false
            : existing.isArchived;

    const nextStatus =
      input.isArchived === true
        ? 'archived'
        : input.isArchived === false && existing.status === 'archived'
          ? 'draft'
          : input.status ?? existing.status;

    const now = new Date();
    await db
      .update(writingDocuments)
      .set({
        title: input.title ?? existing.title,
        docType: input.docType ?? existing.docType,
        status: nextStatus,
        projectId,
        reviewId,
        contentHtml: nextHtml,
        contentText: plainText,
        wordCount,
        charCount,
        citationStyle: input.citationStyle ?? existing.citationStyle,
        citedReferenceIds,
        language: input.language ?? existing.language,
        isArchived: nextIsArchived,
        lastAutosavedAt: input.isAutosave ? now : existing.lastAutosavedAt,
        updatedAt: now,
      })
      .where(and(eq(writingDocuments.id, documentId), eq(writingDocuments.userId, userId)));

    if (input.saveVersion) {
      await createVersionRow({
        documentId,
        userId,
        label: input.versionLabel?.trim() || (input.isAutosave ? 'Autosave checkpoint' : 'Manual save'),
        title: input.title ?? existing.title,
        contentHtml: nextHtml,
        wordCount,
        charCount,
        isAutosave: Boolean(input.isAutosave),
      });
    }

    return await getWritingDocumentById(documentId, userId);
  } catch (error) {
    wrapDatabaseError('updateWritingDocumentForUser', error);
  }
}

export async function duplicateWritingDocumentForUser(documentId: number, userId: number) {
  try {
    const existing = await getWritingDocumentById(documentId, userId);
    if (!existing) return null;

    return await createWritingDocumentForUser(userId, {
      title: `${existing.title} (Copy)`,
      docType: existing.docType,
      status: 'draft',
      projectId: existing.projectId,
      reviewId: existing.reviewId,
      contentHtml: existing.contentHtml,
      citationStyle: existing.citationStyle,
      language: existing.language,
    });
  } catch (error) {
    wrapDatabaseError('duplicateWritingDocumentForUser', error);
  }
}

export async function deleteWritingDocumentForUser(documentId: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(writingDocuments)
      .where(and(eq(writingDocuments.id, documentId), eq(writingDocuments.userId, userId)))
      .returning({ id: writingDocuments.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteWritingDocumentForUser', error);
  }
}

export async function listVersionsForDocument(documentId: number, userId: number) {
  try {
    const existing = await getWritingDocumentById(documentId, userId);
    if (!existing) return null;

    return await db
      .select()
      .from(writingDocumentVersions)
      .where(
        and(
          eq(writingDocumentVersions.documentId, documentId),
          eq(writingDocumentVersions.userId, userId),
        ),
      )
      .orderBy(desc(writingDocumentVersions.versionNumber))
      .limit(50);
  } catch (error) {
    wrapDatabaseError('listVersionsForDocument', error);
  }
}

export async function createManualVersionSnapshot(
  documentId: number,
  userId: number,
  label: string,
) {
  try {
    const existing = await getWritingDocumentById(documentId, userId);
    if (!existing) return null;

    return await createVersionRow({
      documentId,
      userId,
      label,
      title: existing.title,
      contentHtml: existing.contentHtml,
      wordCount: existing.wordCount,
      charCount: existing.charCount,
      isAutosave: false,
    });
  } catch (error) {
    wrapDatabaseError('createManualVersionSnapshot', error);
  }
}

export async function restoreVersionForDocument(
  documentId: number,
  versionId: number,
  userId: number,
) {
  try {
    const existing = await getWritingDocumentById(documentId, userId);
    if (!existing) return null;

    const [version] = await db
      .select()
      .from(writingDocumentVersions)
      .where(
        and(
          eq(writingDocumentVersions.id, versionId),
          eq(writingDocumentVersions.documentId, documentId),
          eq(writingDocumentVersions.userId, userId),
        ),
      )
      .limit(1);

    if (!version) return null;

    // Save a recovery snapshot before restoring so no work is ever lost
    await createVersionRow({
      documentId,
      userId,
      label: `Before restoring v${version.versionNumber}`,
      title: existing.title,
      contentHtml: existing.contentHtml,
      wordCount: existing.wordCount,
      charCount: existing.charCount,
      isAutosave: false,
    });

    const sanitizedHtml = sanitizeDocumentHtml(version.contentHtml);
    const { plainText, wordCount, charCount } = computeDocumentCounts(sanitizedHtml);
    const citedReferenceIds = extractCitedReferenceIds(sanitizedHtml);

    await db
      .update(writingDocuments)
      .set({
        title: version.title,
        contentHtml: sanitizedHtml,
        contentText: plainText,
        wordCount,
        charCount,
        citedReferenceIds,
        updatedAt: new Date(),
      })
      .where(and(eq(writingDocuments.id, documentId), eq(writingDocuments.userId, userId)));

    await createVersionRow({
      documentId,
      userId,
      label: `Restored from v${version.versionNumber}`,
      title: version.title,
      contentHtml: sanitizedHtml,
      wordCount,
      charCount,
      isAutosave: false,
    });

    return await getWritingDocumentById(documentId, userId);
  } catch (error) {
    wrapDatabaseError('restoreVersionForDocument', error);
  }
}
