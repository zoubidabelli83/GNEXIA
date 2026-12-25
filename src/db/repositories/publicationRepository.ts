import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureLibrary,
  manuscriptChecks,
  projectDocuments,
  researchProjects,
  savedJournals,
  writingDocuments,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import { evaluateManuscript } from '../../server/services/manuscriptCheckerEngine.ts';
import type {
  CreateSavedJournalInput,
  RunManuscriptCheckInput,
  UpdateSavedJournalInput,
} from '../../validation/schemas.ts';

async function assertProjectOwned(projectId: number | null | undefined, userId: number) {
  if (!projectId) return null;
  const [row] = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return row ?? null;
}

async function assertWritingDocOwned(docId: number | null | undefined, userId: number) {
  if (!docId) return null;
  const [row] = await db
    .select()
    .from(writingDocuments)
    .where(and(eq(writingDocuments.id, docId), eq(writingDocuments.userId, userId)))
    .limit(1);
  return row ?? null;
}

async function assertProjectDocOwned(docId: number | null | undefined, userId: number) {
  if (!docId) return null;
  const [row] = await db
    .select({
      id: projectDocuments.id,
      projectId: projectDocuments.projectId,
      title: projectDocuments.title,
      docType: projectDocuments.docType,
      content: projectDocuments.content,
      updatedAt: projectDocuments.updatedAt,
    })
    .from(projectDocuments)
    .where(and(eq(projectDocuments.id, docId), eq(projectDocuments.userId, userId)))
    .limit(1);
  return row ?? null;
}

/* ==================== Saved Journals ==================== */

export async function listSavedJournalsForUser(userId: number, q?: string) {
  try {
    const conditions = [eq(savedJournals.userId, userId)];
    if (q?.trim()) {
      const pattern = `%${q.trim()}%`;
      conditions.push(
        or(
          ilike(savedJournals.title, pattern),
          ilike(savedJournals.publisher, pattern),
          ilike(savedJournals.issn, pattern),
        )!,
      );
    }

    return await db
      .select({
        id: savedJournals.id,
        userId: savedJournals.userId,
        projectId: savedJournals.projectId,
        projectTitle: researchProjects.title,
        documentId: savedJournals.documentId,
        documentTitle: writingDocuments.title,
        openalexSourceId: savedJournals.openalexSourceId,
        title: savedJournals.title,
        publisher: savedJournals.publisher,
        issn: savedJournals.issn,
        countryCode: savedJournals.countryCode,
        websiteUrl: savedJournals.websiteUrl,
        authorGuidelinesUrl: savedJournals.authorGuidelinesUrl,
        submissionUrl: savedJournals.submissionUrl,
        subjectAreas: savedJournals.subjectAreas,
        openAccessPolicy: savedJournals.openAccessPolicy,
        isOpenAccess: savedJournals.isOpenAccess,
        isInDoaj: savedJournals.isInDoaj,
        publicationModel: savedJournals.publicationModel,
        indexingInfo: savedJournals.indexingInfo,
        apcUsd: savedJournals.apcUsd,
        apcSource: savedJournals.apcSource,
        authorRequirements: savedJournals.authorRequirements,
        matchRationale: savedJournals.matchRationale,
        verificationStatus: savedJournals.verificationStatus,
        lastVerifiedAt: savedJournals.lastVerifiedAt,
        notes: savedJournals.notes,
        createdAt: savedJournals.createdAt,
        updatedAt: savedJournals.updatedAt,
      })
      .from(savedJournals)
      .leftJoin(researchProjects, eq(savedJournals.projectId, researchProjects.id))
      .leftJoin(writingDocuments, eq(savedJournals.documentId, writingDocuments.id))
      .where(and(...conditions))
      .orderBy(desc(savedJournals.updatedAt));
  } catch (error) {
    wrapDatabaseError('listSavedJournalsForUser', error);
  }
}

export async function getSavedJournalById(id: number, userId: number) {
  try {
    const [row] = await db
      .select({
        id: savedJournals.id,
        userId: savedJournals.userId,
        projectId: savedJournals.projectId,
        projectTitle: researchProjects.title,
        documentId: savedJournals.documentId,
        documentTitle: writingDocuments.title,
        openalexSourceId: savedJournals.openalexSourceId,
        title: savedJournals.title,
        publisher: savedJournals.publisher,
        issn: savedJournals.issn,
        countryCode: savedJournals.countryCode,
        websiteUrl: savedJournals.websiteUrl,
        authorGuidelinesUrl: savedJournals.authorGuidelinesUrl,
        submissionUrl: savedJournals.submissionUrl,
        subjectAreas: savedJournals.subjectAreas,
        openAccessPolicy: savedJournals.openAccessPolicy,
        isOpenAccess: savedJournals.isOpenAccess,
        isInDoaj: savedJournals.isInDoaj,
        publicationModel: savedJournals.publicationModel,
        indexingInfo: savedJournals.indexingInfo,
        apcUsd: savedJournals.apcUsd,
        apcSource: savedJournals.apcSource,
        authorRequirements: savedJournals.authorRequirements,
        matchRationale: savedJournals.matchRationale,
        verificationStatus: savedJournals.verificationStatus,
        lastVerifiedAt: savedJournals.lastVerifiedAt,
        notes: savedJournals.notes,
        createdAt: savedJournals.createdAt,
        updatedAt: savedJournals.updatedAt,
      })
      .from(savedJournals)
      .leftJoin(researchProjects, eq(savedJournals.projectId, researchProjects.id))
      .leftJoin(writingDocuments, eq(savedJournals.documentId, writingDocuments.id))
      .where(and(eq(savedJournals.id, id), eq(savedJournals.userId, userId)))
      .limit(1);
    return row ?? null;
  } catch (error) {
    wrapDatabaseError('getSavedJournalById', error);
  }
}

export async function createSavedJournalForUser(
  userId: number,
  input: CreateSavedJournalInput,
) {
  try {
    const project = await assertProjectOwned(input.projectId, userId);
    const doc = await assertWritingDocOwned(input.documentId, userId);

    const [created] = await db
      .insert(savedJournals)
      .values({
        userId,
        projectId: project?.id ?? null,
        documentId: doc?.id ?? null,
        openalexSourceId: input.openalexSourceId ?? null,
        title: input.title,
        publisher: input.publisher ?? null,
        issn: input.issn ?? null,
        countryCode: input.countryCode ?? null,
        websiteUrl: input.websiteUrl ?? null,
        authorGuidelinesUrl: input.authorGuidelinesUrl ?? null,
        submissionUrl: input.submissionUrl ?? null,
        subjectAreas: input.subjectAreas ?? [],
        openAccessPolicy: input.openAccessPolicy ?? null,
        isOpenAccess: input.isOpenAccess ?? null,
        isInDoaj: input.isInDoaj ?? null,
        publicationModel: input.publicationModel ?? 'unknown',
        indexingInfo: input.indexingInfo ?? null,
        apcUsd: input.apcUsd ?? null,
        apcSource: input.apcSource ?? null,
        authorRequirements: input.authorRequirements ?? null,
        matchRationale: input.matchRationale ?? null,
        verificationStatus: input.verificationStatus ?? 'needs_review',
        lastVerifiedAt: input.lastVerifiedAt ?? new Date().toISOString().slice(0, 10),
        notes: input.notes ?? null,
      })
      .returning();

    await db.insert(activityLogs).values({
      userId,
      projectId: project?.id ?? null,
      action: 'saved_target_journal',
      entityType: 'saved_journal',
      entityTitle: created.title,
    });

    return {
      ...created,
      projectTitle: project?.title ?? null,
      documentTitle: doc?.title ?? null,
    };
  } catch (error) {
    wrapDatabaseError('createSavedJournalForUser', error);
  }
}

export async function updateSavedJournalForUser(
  id: number,
  userId: number,
  input: UpdateSavedJournalInput,
) {
  try {
    const existing = await getSavedJournalById(id, userId);
    if (!existing) return null;

    let projectId = existing.projectId;
    if (input.projectId !== undefined) {
      const p = await assertProjectOwned(input.projectId, userId);
      projectId = p?.id ?? null;
    }

    let documentId = existing.documentId;
    if (input.documentId !== undefined) {
      const d = await assertWritingDocOwned(input.documentId, userId);
      documentId = d?.id ?? null;
    }

    await db
      .update(savedJournals)
      .set({
        projectId,
        documentId,
        title: input.title ?? existing.title,
        publisher: input.publisher !== undefined ? input.publisher : existing.publisher,
        issn: input.issn !== undefined ? input.issn : existing.issn,
        countryCode: input.countryCode !== undefined ? input.countryCode : existing.countryCode,
        websiteUrl: input.websiteUrl !== undefined ? input.websiteUrl : existing.websiteUrl,
        authorGuidelinesUrl:
          input.authorGuidelinesUrl !== undefined
            ? input.authorGuidelinesUrl
            : existing.authorGuidelinesUrl,
        submissionUrl: input.submissionUrl !== undefined ? input.submissionUrl : existing.submissionUrl,
        subjectAreas: input.subjectAreas ?? existing.subjectAreas,
        openAccessPolicy:
          input.openAccessPolicy !== undefined ? input.openAccessPolicy : existing.openAccessPolicy,
        isOpenAccess: input.isOpenAccess !== undefined ? input.isOpenAccess : existing.isOpenAccess,
        isInDoaj: input.isInDoaj !== undefined ? input.isInDoaj : existing.isInDoaj,
        publicationModel: input.publicationModel ?? existing.publicationModel,
        indexingInfo: input.indexingInfo !== undefined ? input.indexingInfo : existing.indexingInfo,
        apcUsd: input.apcUsd !== undefined ? input.apcUsd : existing.apcUsd,
        apcSource: input.apcSource !== undefined ? input.apcSource : existing.apcSource,
        authorRequirements:
          input.authorRequirements !== undefined
            ? input.authorRequirements
            : existing.authorRequirements,
        verificationStatus: input.verificationStatus ?? existing.verificationStatus,
        lastVerifiedAt: input.lastVerifiedAt ?? new Date().toISOString().slice(0, 10),
        notes: input.notes !== undefined ? input.notes : existing.notes,
        updatedAt: new Date(),
      })
      .where(and(eq(savedJournals.id, id), eq(savedJournals.userId, userId)));

    return await getSavedJournalById(id, userId);
  } catch (error) {
    wrapDatabaseError('updateSavedJournalForUser', error);
  }
}

export async function deleteSavedJournalForUser(id: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(savedJournals)
      .where(and(eq(savedJournals.id, id), eq(savedJournals.userId, userId)))
      .returning({ id: savedJournals.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteSavedJournalForUser', error);
  }
}

/* ==================== My Documents helper (for Manuscript Checker) ==================== */

export async function listProjectDocumentsForUser(userId: number) {
  try {
    return await db
      .select({
        id: projectDocuments.id,
        projectId: projectDocuments.projectId,
        projectTitle: researchProjects.title,
        title: projectDocuments.title,
        docType: projectDocuments.docType,
        content: projectDocuments.content,
        updatedAt: projectDocuments.updatedAt,
      })
      .from(projectDocuments)
      .innerJoin(researchProjects, eq(projectDocuments.projectId, researchProjects.id))
      .where(eq(projectDocuments.userId, userId))
      .orderBy(desc(projectDocuments.updatedAt));
  } catch (error) {
    wrapDatabaseError('listProjectDocumentsForUser', error);
  }
}

/* ==================== Manuscript Checks ==================== */

export async function listManuscriptChecksForUser(userId: number) {
  try {
    return await db
      .select({
        id: manuscriptChecks.id,
        userId: manuscriptChecks.userId,
        projectId: manuscriptChecks.projectId,
        projectTitle: researchProjects.title,
        writingDocumentId: manuscriptChecks.writingDocumentId,
        writingDocumentTitle: writingDocuments.title,
        projectDocumentId: manuscriptChecks.projectDocumentId,
        projectDocumentTitle: projectDocuments.title,
        savedJournalId: manuscriptChecks.savedJournalId,
        title: manuscriptChecks.title,
        publisher: manuscriptChecks.publisher,
        journalName: manuscriptChecks.journalName,
        manuscriptType: manuscriptChecks.manuscriptType,
        citationStyle: manuscriptChecks.citationStyle,
        documentFormat: manuscriptChecks.documentFormat,
        sourceKind: manuscriptChecks.sourceKind,
        officialGuidelinesChecked: manuscriptChecks.officialGuidelinesChecked,
        complianceScore: manuscriptChecks.complianceScore,
        passedCount: manuscriptChecks.passedCount,
        warningCount: manuscriptChecks.warningCount,
        errorCount: manuscriptChecks.errorCount,
        wordCount: manuscriptChecks.wordCount,
        referenceCount: manuscriptChecks.referenceCount,
        rulesSnapshot: manuscriptChecks.rulesSnapshot,
        checks: manuscriptChecks.checks,
        createdAt: manuscriptChecks.createdAt,
      })
      .from(manuscriptChecks)
      .leftJoin(researchProjects, eq(manuscriptChecks.projectId, researchProjects.id))
      .leftJoin(writingDocuments, eq(manuscriptChecks.writingDocumentId, writingDocuments.id))
      .leftJoin(projectDocuments, eq(manuscriptChecks.projectDocumentId, projectDocuments.id))
      .where(eq(manuscriptChecks.userId, userId))
      .orderBy(desc(manuscriptChecks.createdAt))
      .limit(50);
  } catch (error) {
    wrapDatabaseError('listManuscriptChecksForUser', error);
  }
}

export async function runAndSaveManuscriptCheck(userId: number, input: RunManuscriptCheckInput) {
  try {
    let title = (input.manualTitle ?? '').trim();
    let contentHtmlOrText = input.manualContent ?? '';
    let isHtml = false;
    let projectId = input.projectId ?? null;
    let writingDocumentId: number | null = null;
    let projectDocumentId: number | null = null;

    if (input.sourceKind === 'writing_studio' && input.writingDocumentId) {
      const doc = await assertWritingDocOwned(input.writingDocumentId, userId);
      if (!doc) return 'SOURCE_NOT_FOUND' as const;
      writingDocumentId = doc.id;
      title = doc.title;
      contentHtmlOrText = doc.contentHtml;
      isHtml = true;
      projectId = doc.projectId ?? projectId;
    } else if (input.sourceKind === 'my_documents' && input.projectDocumentId) {
      const doc = await assertProjectDocOwned(input.projectDocumentId, userId);
      if (!doc) return 'SOURCE_NOT_FOUND' as const;
      projectDocumentId = doc.id;
      title = doc.title;
      contentHtmlOrText = doc.content;
      isHtml = false;
      projectId = doc.projectId;
    }

    if (!title) title = 'Untitled Manuscript Check';

    const verifiedProject = await assertProjectOwned(projectId, userId);
    const savedJournal = input.savedJournalId
      ? await getSavedJournalById(input.savedJournalId, userId)
      : null;

    // Fetch real saved references from Reference Manager (project-scoped when linked, else user library)
    const refRows = verifiedProject
      ? await db
          .select({
            id: literatureLibrary.id,
            title: literatureLibrary.title,
            authors: literatureLibrary.authors,
            year: literatureLibrary.year,
            journal: literatureLibrary.journal,
            doi: literatureLibrary.doi,
          })
          .from(literatureLibrary)
          .where(
            and(
              eq(literatureLibrary.userId, userId),
              eq(literatureLibrary.projectId, verifiedProject.id),
            ),
          )
      : await db
          .select({
            id: literatureLibrary.id,
            title: literatureLibrary.title,
            authors: literatureLibrary.authors,
            year: literatureLibrary.year,
            journal: literatureLibrary.journal,
            doi: literatureLibrary.doi,
          })
          .from(literatureLibrary)
          .where(eq(literatureLibrary.userId, userId));

    const evaluation = evaluateManuscript({
      title,
      abstract: input.manualAbstract,
      keywords: input.manualKeywords,
      contentHtmlOrText,
      isHtml,
      manuscriptType: input.manuscriptType,
      citationStyle: input.citationStyle,
      documentFormat: input.documentFormat,
      references: refRows,
      officialGuidelinesChecked: input.officialGuidelinesChecked,
      rules: input.rules,
    });

    const [created] = await db
      .insert(manuscriptChecks)
      .values({
        userId,
        projectId: verifiedProject?.id ?? null,
        writingDocumentId,
        projectDocumentId,
        savedJournalId: savedJournal?.id ?? null,
        title,
        publisher: input.publisher ?? savedJournal?.publisher ?? null,
        journalName: input.journalName ?? savedJournal?.title ?? null,
        manuscriptType: input.manuscriptType,
        citationStyle: input.citationStyle,
        documentFormat: input.documentFormat,
        sourceKind: input.sourceKind,
        officialGuidelinesChecked: input.officialGuidelinesChecked,
        complianceScore: evaluation.complianceScore,
        passedCount: evaluation.passedCount,
        warningCount: evaluation.warningCount,
        errorCount: evaluation.errorCount,
        wordCount: evaluation.wordCount,
        referenceCount: evaluation.referenceCount,
        rulesSnapshot: evaluation.rulesSnapshot,
        checks: evaluation.checks,
      })
      .returning();

    await db.insert(activityLogs).values({
      userId,
      projectId: verifiedProject?.id ?? null,
      action: 'checked_manuscript',
      entityType: 'manuscript_check',
      entityTitle: title,
    });

    return {
      ...created,
      projectTitle: verifiedProject?.title ?? null,
      writingDocumentTitle: writingDocumentId ? title : null,
      projectDocumentTitle: projectDocumentId ? title : null,
    };
  } catch (error) {
    wrapDatabaseError('runAndSaveManuscriptCheck', error);
  }
}

export async function deleteManuscriptCheckForUser(id: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(manuscriptChecks)
      .where(and(eq(manuscriptChecks.id, id), eq(manuscriptChecks.userId, userId)))
      .returning({ id: manuscriptChecks.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteManuscriptCheckForUser', error);
  }
}
