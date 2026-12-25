import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  favoriteAcademicPhrases,
  researchProjects,
  scientificWritingRevisions,
  writingDocuments,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import {
  computeDocumentCounts,
  extractCitedReferenceIds,
  sanitizeDocumentHtml,
  textToSafeHtml,
} from '../../utils/documentSanitizer.ts';
import { createWritingDocumentForUser } from './writingRepository.ts';
import type {
  CreateWritingRevisionInput,
  UpdateWritingRevisionInput,
} from '../../validation/schemas.ts';

async function assertProjectOwned(projectId: number | null | undefined, userId: number) {
  if (!projectId) return null;
  const [proj] = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return proj ?? null;
}

async function assertDocumentOwned(documentId: number | null | undefined, userId: number) {
  if (!documentId) return null;
  const [doc] = await db
    .select({
      id: writingDocuments.id,
      title: writingDocuments.title,
      contentHtml: writingDocuments.contentHtml,
      projectId: writingDocuments.projectId,
    })
    .from(writingDocuments)
    .where(and(eq(writingDocuments.id, documentId), eq(writingDocuments.userId, userId)))
    .limit(1);
  return doc ?? null;
}

/* ==================== Favorite Academic Phrases ==================== */

export async function listFavoritePhrases(userId: number) {
  try {
    return await db
      .select()
      .from(favoriteAcademicPhrases)
      .where(eq(favoriteAcademicPhrases.userId, userId))
      .orderBy(desc(favoriteAcademicPhrases.createdAt));
  } catch (error) {
    wrapDatabaseError('listFavoritePhrases', error);
  }
}

export async function upsertFavoritePhrase(
  userId: number,
  input: {
    phraseKey: string;
    category: typeof favoriteAcademicPhrases.$inferSelect.category;
    customNote?: string | null;
  },
) {
  try {
    const [existing] = await db
      .select()
      .from(favoriteAcademicPhrases)
      .where(
        and(
          eq(favoriteAcademicPhrases.userId, userId),
          eq(favoriteAcademicPhrases.phraseKey, input.phraseKey),
        ),
      )
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(favoriteAcademicPhrases)
        .set({
          category: input.category,
          customNote: input.customNote !== undefined ? input.customNote : existing.customNote,
        })
        .where(
          and(
            eq(favoriteAcademicPhrases.id, existing.id),
            eq(favoriteAcademicPhrases.userId, userId),
          ),
        )
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(favoriteAcademicPhrases)
      .values({
        userId,
        phraseKey: input.phraseKey,
        category: input.category,
        customNote: input.customNote ?? null,
      })
      .returning();
    return created;
  } catch (error) {
    wrapDatabaseError('upsertFavoritePhrase', error);
  }
}

export async function deleteFavoritePhrase(userId: number, phraseKey: string) {
  try {
    const [deleted] = await db
      .delete(favoriteAcademicPhrases)
      .where(
        and(
          eq(favoriteAcademicPhrases.userId, userId),
          eq(favoriteAcademicPhrases.phraseKey, phraseKey),
        ),
      )
      .returning({ id: favoriteAcademicPhrases.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteFavoritePhrase', error);
  }
}

/* ==================== Saved Scientific Writing Revisions ==================== */

export async function listRevisionsForUser(
  userId: number,
  filters?: { q?: string; action?: string },
) {
  try {
    const conditions = [eq(scientificWritingRevisions.userId, userId)];
    if (filters?.action && filters.action !== 'all') {
      conditions.push(
        eq(
          scientificWritingRevisions.action,
          filters.action as typeof scientificWritingRevisions.$inferSelect.action,
        ),
      );
    }
    if (filters?.q?.trim()) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push(
        or(
          ilike(scientificWritingRevisions.originalText, pattern),
          ilike(scientificWritingRevisions.revisedText, pattern),
          ilike(scientificWritingRevisions.explanation, pattern),
        )!,
      );
    }

    return await db
      .select({
        id: scientificWritingRevisions.id,
        userId: scientificWritingRevisions.userId,
        documentId: scientificWritingRevisions.documentId,
        documentTitle: writingDocuments.title,
        projectId: scientificWritingRevisions.projectId,
        projectTitle: researchProjects.title,
        action: scientificWritingRevisions.action,
        language: scientificWritingRevisions.language,
        originalText: scientificWritingRevisions.originalText,
        revisedText: scientificWritingRevisions.revisedText,
        explanation: scientificWritingRevisions.explanation,
        alternatives: scientificWritingRevisions.alternatives,
        contextNote: scientificWritingRevisions.contextNote,
        modelUsed: scientificWritingRevisions.modelUsed,
        createdAt: scientificWritingRevisions.createdAt,
        updatedAt: scientificWritingRevisions.updatedAt,
      })
      .from(scientificWritingRevisions)
      .leftJoin(writingDocuments, eq(scientificWritingRevisions.documentId, writingDocuments.id))
      .leftJoin(researchProjects, eq(scientificWritingRevisions.projectId, researchProjects.id))
      .where(and(...conditions))
      .orderBy(desc(scientificWritingRevisions.updatedAt));
  } catch (error) {
    wrapDatabaseError('listRevisionsForUser', error);
  }
}

export async function getRevisionById(id: number, userId: number) {
  try {
    const [row] = await db
      .select({
        id: scientificWritingRevisions.id,
        userId: scientificWritingRevisions.userId,
        documentId: scientificWritingRevisions.documentId,
        documentTitle: writingDocuments.title,
        projectId: scientificWritingRevisions.projectId,
        projectTitle: researchProjects.title,
        action: scientificWritingRevisions.action,
        language: scientificWritingRevisions.language,
        originalText: scientificWritingRevisions.originalText,
        revisedText: scientificWritingRevisions.revisedText,
        explanation: scientificWritingRevisions.explanation,
        alternatives: scientificWritingRevisions.alternatives,
        contextNote: scientificWritingRevisions.contextNote,
        modelUsed: scientificWritingRevisions.modelUsed,
        createdAt: scientificWritingRevisions.createdAt,
        updatedAt: scientificWritingRevisions.updatedAt,
      })
      .from(scientificWritingRevisions)
      .leftJoin(writingDocuments, eq(scientificWritingRevisions.documentId, writingDocuments.id))
      .leftJoin(researchProjects, eq(scientificWritingRevisions.projectId, researchProjects.id))
      .where(and(eq(scientificWritingRevisions.id, id), eq(scientificWritingRevisions.userId, userId)))
      .limit(1);
    return row ?? null;
  } catch (error) {
    wrapDatabaseError('getRevisionById', error);
  }
}

export async function createRevisionForUser(userId: number, input: CreateWritingRevisionInput) {
  try {
    const doc = await assertDocumentOwned(input.documentId, userId);
    const project = await assertProjectOwned(input.projectId, userId);

    const [created] = await db
      .insert(scientificWritingRevisions)
      .values({
        userId,
        documentId: doc?.id ?? null,
        projectId: project?.id ?? null,
        action: input.action,
        language: input.language,
        originalText: input.originalText,
        revisedText: input.revisedText,
        explanation: input.explanation,
        alternatives: input.alternatives ?? [],
        contextNote: input.contextNote ?? null,
        modelUsed: input.modelUsed ?? null,
      })
      .returning();

    return {
      ...created,
      documentTitle: doc?.title ?? null,
      projectTitle: project?.title ?? null,
    };
  } catch (error) {
    wrapDatabaseError('createRevisionForUser', error);
  }
}

export async function updateRevisionForUser(
  id: number,
  userId: number,
  input: UpdateWritingRevisionInput,
) {
  try {
    const existing = await getRevisionById(id, userId);
    if (!existing) return null;

    let documentId = existing.documentId;
    if (input.documentId !== undefined) {
      const doc = await assertDocumentOwned(input.documentId, userId);
      documentId = doc?.id ?? null;
    }

    let projectId = existing.projectId;
    if (input.projectId !== undefined) {
      const project = await assertProjectOwned(input.projectId, userId);
      projectId = project?.id ?? null;
    }

    await db
      .update(scientificWritingRevisions)
      .set({
        revisedText: input.revisedText ?? existing.revisedText,
        explanation: input.explanation ?? existing.explanation,
        contextNote: input.contextNote !== undefined ? input.contextNote : existing.contextNote,
        documentId,
        projectId,
        updatedAt: new Date(),
      })
      .where(and(eq(scientificWritingRevisions.id, id), eq(scientificWritingRevisions.userId, userId)));

    return await getRevisionById(id, userId);
  } catch (error) {
    wrapDatabaseError('updateRevisionForUser', error);
  }
}

export async function deleteRevisionForUser(id: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(scientificWritingRevisions)
      .where(and(eq(scientificWritingRevisions.id, id), eq(scientificWritingRevisions.userId, userId)))
      .returning({ id: scientificWritingRevisions.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteRevisionForUser', error);
  }
}

/**
 * Connects a saved revision directly to the Academic Writing Studio:
 * either appends its HTML to an owned document or creates a new draft document.
 */
export async function sendRevisionToWritingStudio(
  revisionId: number,
  userId: number,
  options: {
    mode: 'append' | 'create';
    targetDocumentId?: number | null;
    newDocumentTitle?: string;
  },
) {
  try {
    const revision = await getRevisionById(revisionId, userId);
    if (!revision) return null;

    const fragmentHtml = textToSafeHtml(revision.revisedText);

    if (options.mode === 'create' || !options.targetDocumentId) {
      const title =
        options.newDocumentTitle?.trim() ||
        `Revised Draft (${revision.action.replace(/_/g, ' ')})`;

      const createdDoc = await createWritingDocumentForUser(userId, {
        title,
        docType: 'research_article',
        status: 'draft',
        projectId: revision.projectId,
        reviewId: null,
        contentHtml: fragmentHtml,
        citationStyle: 'apa',
        language: revision.language,
      });

      await db
        .update(scientificWritingRevisions)
        .set({ documentId: createdDoc.id, updatedAt: new Date() })
        .where(
          and(
            eq(scientificWritingRevisions.id, revisionId),
            eq(scientificWritingRevisions.userId, userId),
          ),
        );

      return { documentId: createdDoc.id, documentTitle: createdDoc.title, mode: 'create' as const };
    }

    const target = await assertDocumentOwned(options.targetDocumentId, userId);
    if (!target) {
      return 'TARGET_NOT_FOUND' as const;
    }

    const combinedHtml = sanitizeDocumentHtml(
      target.contentHtml ? `${target.contentHtml}\n${fragmentHtml}` : fragmentHtml,
    );
    const { plainText, wordCount, charCount } = computeDocumentCounts(combinedHtml);
    const citedReferenceIds = extractCitedReferenceIds(combinedHtml);

    await db
      .update(writingDocuments)
      .set({
        contentHtml: combinedHtml,
        contentText: plainText,
        wordCount,
        charCount,
        citedReferenceIds,
        updatedAt: new Date(),
      })
      .where(and(eq(writingDocuments.id, target.id), eq(writingDocuments.userId, userId)));

    await db
      .update(scientificWritingRevisions)
      .set({ documentId: target.id, updatedAt: new Date() })
      .where(
        and(
          eq(scientificWritingRevisions.id, revisionId),
          eq(scientificWritingRevisions.userId, userId),
        ),
      );

    await db.insert(activityLogs).values({
      userId,
      projectId: target.projectId,
      action: 'inserted_assistant_revision',
      entityType: 'writing_document',
      entityTitle: target.title,
    });

    return { documentId: target.id, documentTitle: target.title, mode: 'append' as const };
  } catch (error) {
    wrapDatabaseError('sendRevisionToWritingStudio', error);
  }
}
