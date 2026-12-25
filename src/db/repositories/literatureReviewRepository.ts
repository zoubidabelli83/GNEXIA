import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureLibrary,
  literatureReviews,
  projectDocuments,
  researchProjects,
  reviewExtractions,
  reviewRecords,
  reviewSearchLogs,
  reviewSynthesisItems,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import {
  deriveStageFromDecisions,
  normalizeTitleForDedupe,
} from '../../utils/prismaCalculator.ts';
import { normalizeDoiValue } from './referenceRepository.ts';
import type {
  CreateLiteratureReviewInput,
  CreateReviewRecordInput,
  CreateReviewSearchLogInput,
  CreateSynthesisItemInput,
  UpdateLiteratureReviewInput,
  UpdateReviewScreeningInput,
  UpdateSynthesisItemInput,
  UpsertReviewExtractionInput,
} from '../../validation/schemas.ts';
import type {
  LiteratureReview,
  LiteratureReviewDetail,
  ReviewExtraction,
  ReviewRecord,
  ReviewSearchClause,
  ReviewSearchLog,
  ReviewSynthesisItem,
} from '../../types/index.ts';

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

async function verifyOwnedProject(userId: number, projectId: number) {
  const [row] = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return row ?? null;
}

async function verifyOwnedReview(userId: number, reviewId: number) {
  const [row] = await db
    .select()
    .from(literatureReviews)
    .where(and(eq(literatureReviews.id, reviewId), eq(literatureReviews.userId, userId)))
    .limit(1);
  return row ?? null;
}

function serializeReview(
  row: typeof literatureReviews.$inferSelect,
  extras?: { projectTitle?: string | null; recordCount?: number; includedCount?: number },
): LiteratureReview {
  return {
    id: row.id,
    userId: row.userId,
    projectId: row.projectId,
    projectTitle: extras?.projectTitle ?? null,
    title: row.title,
    researchQuestion: row.researchQuestion,
    reviewType: row.reviewType,
    status: row.status,
    discipline: row.discipline,
    scope: row.scope,
    dateRangeStart: row.dateRangeStart,
    dateRangeEnd: row.dateRangeEnd,
    databases: Array.isArray(row.databases) ? row.databases : [],
    keywords: row.keywords,
    searchStrategy: row.searchStrategy,
    inclusionCriteria: row.inclusionCriteria,
    exclusionCriteria: row.exclusionCriteria,
    customExtractionFields: Array.isArray(row.customExtractionFields)
      ? row.customExtractionFields
      : [],
    recordCount: extras?.recordCount ?? 0,
    includedCount: extras?.includedCount ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeSearchLog(row: typeof reviewSearchLogs.$inferSelect): ReviewSearchLog {
  return {
    id: row.id,
    reviewId: row.reviewId,
    userId: row.userId,
    databaseName: row.databaseName,
    queryString: row.queryString,
    clauses: (Array.isArray(row.clauses) ? row.clauses : []) as ReviewSearchClause[],
    searchDate: row.searchDate,
    recordsFound: row.recordsFound,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  };
}

function serializeRecord(row: typeof reviewRecords.$inferSelect): ReviewRecord {
  return {
    id: row.id,
    reviewId: row.reviewId,
    userId: row.userId,
    referenceId: row.referenceId,
    title: row.title,
    authors: row.authors,
    year: row.year,
    journal: row.journal,
    doi: row.doi,
    abstract: row.abstract,
    url: row.url,
    sourceDatabase: row.sourceDatabase,
    isDuplicate: row.isDuplicate,
    duplicateOfId: row.duplicateOfId,
    currentStage: row.currentStage,
    titleDecision: row.titleDecision,
    titleReason: row.titleReason,
    abstractDecision: row.abstractDecision,
    abstractReason: row.abstractReason,
    fullTextDecision: row.fullTextDecision,
    fullTextReason: row.fullTextReason,
    finalDecision: row.finalDecision,
    aiSuggestedDecision: row.aiSuggestedDecision,
    aiSuggestedRationale: row.aiSuggestedRationale,
    aiSuggestedAt: row.aiSuggestedAt ? row.aiSuggestedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeExtraction(row: typeof reviewExtractions.$inferSelect): ReviewExtraction {
  return {
    id: row.id,
    reviewId: row.reviewId,
    recordId: row.recordId,
    userId: row.userId,
    author: row.author,
    year: row.year,
    country: row.country,
    studyDesign: row.studyDesign,
    objectives: row.objectives,
    sample: row.sample,
    population: row.population,
    methods: row.methods,
    variables: row.variables,
    findings: row.findings,
    limitations: row.limitations,
    conclusions: row.conclusions,
    customFields: row.customFields ?? {},
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeSynthesis(row: typeof reviewSynthesisItems.$inferSelect): ReviewSynthesisItem {
  return {
    id: row.id,
    reviewId: row.reviewId,
    userId: row.userId,
    category: row.category,
    parentId: row.parentId,
    title: row.title,
    description: row.description,
    linkedRecordIds: Array.isArray(row.linkedRecordIds) ? row.linkedRecordIds : [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/* ==================== Reviews CRUD ==================== */

export async function listReviewsForUser(userId: number): Promise<LiteratureReview[]> {
  try {
    const [reviews, projects, allRecords] = await Promise.all([
      db
        .select()
        .from(literatureReviews)
        .where(eq(literatureReviews.userId, userId))
        .orderBy(desc(literatureReviews.updatedAt)),
      db
        .select({ id: researchProjects.id, title: researchProjects.title })
        .from(researchProjects)
        .where(eq(researchProjects.userId, userId)),
      db
        .select({
          reviewId: reviewRecords.reviewId,
          currentStage: reviewRecords.currentStage,
          isDuplicate: reviewRecords.isDuplicate,
        })
        .from(reviewRecords)
        .where(eq(reviewRecords.userId, userId)),
    ]);

    const projectMap = new Map(projects.map((p) => [p.id, p.title]));
    const countMap = new Map<number, { total: number; included: number }>();
    for (const r of allRecords) {
      const entry = countMap.get(r.reviewId) ?? { total: 0, included: 0 };
      entry.total += 1;
      if (!r.isDuplicate && r.currentStage === 'included') entry.included += 1;
      countMap.set(r.reviewId, entry);
    }

    return reviews.map((rev) => {
      const counts = countMap.get(rev.id) ?? { total: 0, included: 0 };
      return serializeReview(rev, {
        projectTitle: rev.projectId ? projectMap.get(rev.projectId) ?? null : null,
        recordCount: counts.total,
        includedCount: counts.included,
      });
    });
  } catch (error) {
    throw wrapDatabaseError('listing literature reviews', error);
  }
}

export async function getReviewDetailForUser(
  userId: number,
  reviewId: number,
): Promise<LiteratureReviewDetail | null> {
  try {
    const review = await verifyOwnedReview(userId, reviewId);
    if (!review) return null;

    const [project, searchLogs, records, extractions, synthesis] = await Promise.all([
      review.projectId ? verifyOwnedProject(userId, review.projectId) : Promise.resolve(null),
      db
        .select()
        .from(reviewSearchLogs)
        .where(and(eq(reviewSearchLogs.reviewId, reviewId), eq(reviewSearchLogs.userId, userId)))
        .orderBy(desc(reviewSearchLogs.createdAt)),
      db
        .select()
        .from(reviewRecords)
        .where(and(eq(reviewRecords.reviewId, reviewId), eq(reviewRecords.userId, userId)))
        .orderBy(asc(reviewRecords.id)),
      db
        .select()
        .from(reviewExtractions)
        .where(and(eq(reviewExtractions.reviewId, reviewId), eq(reviewExtractions.userId, userId))),
      db
        .select()
        .from(reviewSynthesisItems)
        .where(
          and(
            eq(reviewSynthesisItems.reviewId, reviewId),
            eq(reviewSynthesisItems.userId, userId),
          ),
        )
        .orderBy(asc(reviewSynthesisItems.id)),
    ]);

    const includedCount = records.filter((r) => !r.isDuplicate && r.currentStage === 'included').length;

    return {
      review: serializeReview(review, {
        projectTitle: project?.title ?? null,
        recordCount: records.length,
        includedCount,
      }),
      searchLogs: searchLogs.map(serializeSearchLog),
      records: records.map(serializeRecord),
      extractions: extractions.map(serializeExtraction),
      synthesis: synthesis.map(serializeSynthesis),
    };
  } catch (error) {
    throw wrapDatabaseError('loading literature review workspace', error);
  }
}

export async function createReviewForUser(
  userId: number,
  input: CreateLiteratureReviewInput,
): Promise<{ item: LiteratureReview } | { error: 'PROJECT_NOT_FOUND' }> {
  try {
    let projectId: number | null = null;
    let projectTitle: string | null = null;
    if (input.projectId) {
      const owned = await verifyOwnedProject(userId, input.projectId);
      if (!owned) return { error: 'PROJECT_NOT_FOUND' };
      projectId = owned.id;
      projectTitle = owned.title;
    }

    const [created] = await db
      .insert(literatureReviews)
      .values({
        userId,
        projectId,
        title: input.title.trim(),
        researchQuestion: input.researchQuestion.trim(),
        reviewType: input.reviewType,
        status: input.status,
        discipline: input.discipline.trim(),
        scope: emptyToNull(input.scope),
        dateRangeStart: emptyToNull(input.dateRangeStart),
        dateRangeEnd: emptyToNull(input.dateRangeEnd),
        databases: input.databases ?? [],
        keywords: emptyToNull(input.keywords),
        searchStrategy: emptyToNull(input.searchStrategy),
        inclusionCriteria: emptyToNull(input.inclusionCriteria),
        exclusionCriteria: emptyToNull(input.exclusionCriteria),
        customExtractionFields: input.customExtractionFields ?? [],
      })
      .returning();

    await db.insert(activityLogs).values({
      userId,
      projectId,
      action: 'created_review',
      entityType: 'literature_review',
      entityTitle: created.title,
    });

    return { item: serializeReview(created, { projectTitle, recordCount: 0, includedCount: 0 }) };
  } catch (error) {
    throw wrapDatabaseError('creating literature review', error);
  }
}

export async function updateReviewForUser(
  userId: number,
  reviewId: number,
  input: UpdateLiteratureReviewInput,
): Promise<{ item: LiteratureReview } | { error: 'PROJECT_NOT_FOUND' } | null> {
  try {
    const existing = await verifyOwnedReview(userId, reviewId);
    if (!existing) return null;

    let projectId = existing.projectId;
    if (input.projectId !== undefined) {
      if (input.projectId === null) {
        projectId = null;
      } else {
        const owned = await verifyOwnedProject(userId, input.projectId);
        if (!owned) return { error: 'PROJECT_NOT_FOUND' };
        projectId = owned.id;
      }
    }

    const [updated] = await db
      .update(literatureReviews)
      .set({
        projectId,
        title: input.title !== undefined ? input.title.trim() : existing.title,
        researchQuestion:
          input.researchQuestion !== undefined
            ? input.researchQuestion.trim()
            : existing.researchQuestion,
        reviewType: input.reviewType ?? existing.reviewType,
        status: input.status ?? existing.status,
        discipline: input.discipline !== undefined ? input.discipline.trim() : existing.discipline,
        scope: input.scope !== undefined ? emptyToNull(input.scope) : existing.scope,
        dateRangeStart:
          input.dateRangeStart !== undefined
            ? emptyToNull(input.dateRangeStart)
            : existing.dateRangeStart,
        dateRangeEnd:
          input.dateRangeEnd !== undefined ? emptyToNull(input.dateRangeEnd) : existing.dateRangeEnd,
        databases: input.databases ?? existing.databases,
        keywords: input.keywords !== undefined ? emptyToNull(input.keywords) : existing.keywords,
        searchStrategy:
          input.searchStrategy !== undefined
            ? emptyToNull(input.searchStrategy)
            : existing.searchStrategy,
        inclusionCriteria:
          input.inclusionCriteria !== undefined
            ? emptyToNull(input.inclusionCriteria)
            : existing.inclusionCriteria,
        exclusionCriteria:
          input.exclusionCriteria !== undefined
            ? emptyToNull(input.exclusionCriteria)
            : existing.exclusionCriteria,
        customExtractionFields: input.customExtractionFields ?? existing.customExtractionFields,
        updatedAt: new Date(),
      })
      .where(and(eq(literatureReviews.id, reviewId), eq(literatureReviews.userId, userId)))
      .returning();

    const project = updated.projectId ? await verifyOwnedProject(userId, updated.projectId) : null;
    return { item: serializeReview(updated, { projectTitle: project?.title ?? null }) };
  } catch (error) {
    throw wrapDatabaseError('updating literature review', error);
  }
}

export async function deleteReviewForUser(userId: number, reviewId: number) {
  const [deleted] = await db
    .delete(literatureReviews)
    .where(and(eq(literatureReviews.id, reviewId), eq(literatureReviews.userId, userId)))
    .returning();
  return deleted ? { id: deleted.id } : null;
}

/* ==================== Search Strategy Logs ==================== */

export async function createSearchLogForReview(
  userId: number,
  reviewId: number,
  input: CreateReviewSearchLogInput,
): Promise<ReviewSearchLog | null> {
  const review = await verifyOwnedReview(userId, reviewId);
  if (!review) return null;

  const [created] = await db
    .insert(reviewSearchLogs)
    .values({
      reviewId,
      userId,
      databaseName: input.databaseName.trim(),
      queryString: input.queryString.trim(),
      clauses: input.clauses ?? [],
      searchDate: input.searchDate.trim(),
      recordsFound: input.recordsFound,
      notes: emptyToNull(input.notes),
    })
    .returning();

  await db
    .update(literatureReviews)
    .set({ searchStrategy: input.queryString.trim(), updatedAt: new Date() })
    .where(eq(literatureReviews.id, reviewId));

  return serializeSearchLog(created);
}

export async function deleteSearchLogForReview(userId: number, reviewId: number, logId: number) {
  const [deleted] = await db
    .delete(reviewSearchLogs)
    .where(
      and(
        eq(reviewSearchLogs.id, logId),
        eq(reviewSearchLogs.reviewId, reviewId),
        eq(reviewSearchLogs.userId, userId),
      ),
    )
    .returning();
  return deleted ? { id: deleted.id } : null;
}

/* ==================== Screening Records & Deduplication ==================== */

export async function addRecordToReview(
  userId: number,
  reviewId: number,
  input: CreateReviewRecordInput,
): Promise<{ item: ReviewRecord; duplicateDetected: boolean } | null> {
  const review = await verifyOwnedReview(userId, reviewId);
  if (!review) return null;

  const existing = await db
    .select()
    .from(reviewRecords)
    .where(and(eq(reviewRecords.reviewId, reviewId), eq(reviewRecords.userId, userId)))
    .orderBy(asc(reviewRecords.id));

  const normDoi = normalizeDoiValue(input.doi);
  const normTitle = normalizeTitleForDedupe(input.title);

  const match = existing.find((r) => {
    if (r.isDuplicate) return false;
    if (normDoi && r.doi && normalizeDoiValue(r.doi) === normDoi) return true;
    if (normTitle && normalizeTitleForDedupe(r.title) === normTitle) {
      if (!input.year || !r.year || input.year === r.year) return true;
    }
    return false;
  });

  const isDuplicate = Boolean(match);
  const stageInfo = deriveStageFromDecisions({
    isDuplicate,
    titleDecision: 'pending',
    abstractDecision: 'pending',
    fullTextDecision: 'pending',
    finalDecision: 'pending',
  });

  const [created] = await db
    .insert(reviewRecords)
    .values({
      reviewId,
      userId,
      referenceId: input.referenceId ?? null,
      title: input.title.trim(),
      authors: emptyToNull(input.authors),
      year: input.year ?? null,
      journal: emptyToNull(input.journal),
      doi: normDoi,
      abstract: emptyToNull(input.abstract),
      url: emptyToNull(input.url),
      sourceDatabase: input.sourceDatabase.trim() || 'manual',
      isDuplicate,
      duplicateOfId: match?.id ?? null,
      currentStage: stageInfo.currentStage,
      finalDecision: stageInfo.finalDecision,
    })
    .returning();

  return { item: serializeRecord(created), duplicateDetected: isDuplicate };
}

export async function importReferencesIntoReview(
  userId: number,
  reviewId: number,
  referenceIds: number[],
): Promise<{ imported: ReviewRecord[]; duplicateCount: number } | null> {
  const review = await verifyOwnedReview(userId, reviewId);
  if (!review) return null;

  const ownedRefs = await db
    .select()
    .from(literatureLibrary)
    .where(and(eq(literatureLibrary.userId, userId), inArray(literatureLibrary.id, referenceIds)));

  const imported: ReviewRecord[] = [];
  let duplicateCount = 0;

  for (const ref of ownedRefs) {
    const res = await addRecordToReview(userId, reviewId, {
      referenceId: ref.id,
      title: ref.title,
      authors: ref.authors,
      year: ref.year,
      journal: ref.journal,
      doi: ref.doi,
      abstract: ref.abstract,
      url: ref.url,
      sourceDatabase: ref.source || 'reference_library',
    });
    if (res) {
      imported.push(res.item);
      if (res.duplicateDetected) duplicateCount += 1;
    }
  }

  return { imported, duplicateCount };
}

export async function runAutoDeduplication(
  userId: number,
  reviewId: number,
): Promise<{ newlyMarkedDuplicates: number; totalDuplicates: number } | null> {
  const review = await verifyOwnedReview(userId, reviewId);
  if (!review) return null;

  const records = await db
    .select()
    .from(reviewRecords)
    .where(and(eq(reviewRecords.reviewId, reviewId), eq(reviewRecords.userId, userId)))
    .orderBy(asc(reviewRecords.id));

  const seenDois = new Map<string, number>();
  const seenTitles = new Map<string, number>();
  let newlyMarked = 0;
  let totalDuplicates = 0;

  for (const rec of records) {
    const doiKey = normalizeDoiValue(rec.doi);
    const titleKey = `${normalizeTitleForDedupe(rec.title)}|${rec.year ?? ''}`;

    const matchedByDoi = doiKey ? seenDois.get(doiKey) : undefined;
    const matchedByTitle = seenTitles.get(titleKey);
    const duplicateOf = matchedByDoi ?? matchedByTitle;

    if (duplicateOf !== undefined && duplicateOf !== rec.id) {
      totalDuplicates += 1;
      if (!rec.isDuplicate) {
        await db
          .update(reviewRecords)
          .set({
            isDuplicate: true,
            duplicateOfId: duplicateOf,
            currentStage: 'duplicate',
            finalDecision: 'exclude',
            updatedAt: new Date(),
          })
          .where(eq(reviewRecords.id, rec.id));
        newlyMarked += 1;
      }
    } else {
      if (doiKey && !seenDois.has(doiKey)) seenDois.set(doiKey, rec.id);
      if (titleKey && !seenTitles.has(titleKey)) seenTitles.set(titleKey, rec.id);
      if (rec.isDuplicate) totalDuplicates += 1;
    }
  }

  return { newlyMarkedDuplicates: newlyMarked, totalDuplicates };
}

export async function updateRecordScreening(
  userId: number,
  reviewId: number,
  recordId: number,
  input: UpdateReviewScreeningInput,
): Promise<ReviewRecord | null> {
  const [existing] = await db
    .select()
    .from(reviewRecords)
    .where(
      and(
        eq(reviewRecords.id, recordId),
        eq(reviewRecords.reviewId, reviewId),
        eq(reviewRecords.userId, userId),
      ),
    )
    .limit(1);
  if (!existing) return null;

  const isDuplicate = input.isDuplicate ?? existing.isDuplicate;
  const titleDecision = input.titleDecision ?? existing.titleDecision;
  const abstractDecision = input.abstractDecision ?? existing.abstractDecision;
  const fullTextDecision = input.fullTextDecision ?? existing.fullTextDecision;

  const derived = deriveStageFromDecisions({
    isDuplicate,
    titleDecision,
    abstractDecision,
    fullTextDecision,
    finalDecision: existing.finalDecision,
  });

  const [updated] = await db
    .update(reviewRecords)
    .set({
      isDuplicate,
      duplicateOfId:
        input.duplicateOfId !== undefined
          ? input.duplicateOfId
          : isDuplicate
            ? existing.duplicateOfId
            : null,
      titleDecision,
      titleReason:
        input.titleReason !== undefined ? emptyToNull(input.titleReason) : existing.titleReason,
      abstractDecision,
      abstractReason:
        input.abstractReason !== undefined
          ? emptyToNull(input.abstractReason)
          : existing.abstractReason,
      fullTextDecision,
      fullTextReason:
        input.fullTextReason !== undefined
          ? emptyToNull(input.fullTextReason)
          : existing.fullTextReason,
      currentStage: derived.currentStage,
      finalDecision: derived.finalDecision,
      updatedAt: new Date(),
    })
    .where(eq(reviewRecords.id, recordId))
    .returning();

  return serializeRecord(updated);
}

export async function saveRecordAiSuggestion(
  userId: number,
  reviewId: number,
  recordId: number,
  suggestion: { suggestedDecision: 'include' | 'exclude' | 'maybe'; rationale: string },
): Promise<ReviewRecord | null> {
  const [updated] = await db
    .update(reviewRecords)
    .set({
      aiSuggestedDecision: suggestion.suggestedDecision,
      aiSuggestedRationale: suggestion.rationale,
      aiSuggestedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(reviewRecords.id, recordId),
        eq(reviewRecords.reviewId, reviewId),
        eq(reviewRecords.userId, userId),
      ),
    )
    .returning();

  return updated ? serializeRecord(updated) : null;
}

export async function deleteRecordFromReview(userId: number, reviewId: number, recordId: number) {
  const [deleted] = await db
    .delete(reviewRecords)
    .where(
      and(
        eq(reviewRecords.id, recordId),
        eq(reviewRecords.reviewId, reviewId),
        eq(reviewRecords.userId, userId),
      ),
    )
    .returning();
  return deleted ? { id: deleted.id } : null;
}

/* ==================== Data Extraction ==================== */

export async function upsertExtractionForRecord(
  userId: number,
  reviewId: number,
  recordId: number,
  input: UpsertReviewExtractionInput,
): Promise<ReviewExtraction | null> {
  const [rec] = await db
    .select({ id: reviewRecords.id })
    .from(reviewRecords)
    .where(
      and(
        eq(reviewRecords.id, recordId),
        eq(reviewRecords.reviewId, reviewId),
        eq(reviewRecords.userId, userId),
      ),
    )
    .limit(1);
  if (!rec) return null;

  const [existing] = await db
    .select()
    .from(reviewExtractions)
    .where(and(eq(reviewExtractions.recordId, recordId), eq(reviewExtractions.userId, userId)))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(reviewExtractions)
      .set({
        author: input.author !== undefined ? emptyToNull(input.author) : existing.author,
        year: input.year !== undefined ? emptyToNull(input.year) : existing.year,
        country: input.country !== undefined ? emptyToNull(input.country) : existing.country,
        studyDesign:
          input.studyDesign !== undefined ? emptyToNull(input.studyDesign) : existing.studyDesign,
        objectives:
          input.objectives !== undefined ? emptyToNull(input.objectives) : existing.objectives,
        sample: input.sample !== undefined ? emptyToNull(input.sample) : existing.sample,
        population:
          input.population !== undefined ? emptyToNull(input.population) : existing.population,
        methods: input.methods !== undefined ? emptyToNull(input.methods) : existing.methods,
        variables:
          input.variables !== undefined ? emptyToNull(input.variables) : existing.variables,
        findings: input.findings !== undefined ? emptyToNull(input.findings) : existing.findings,
        limitations:
          input.limitations !== undefined ? emptyToNull(input.limitations) : existing.limitations,
        conclusions:
          input.conclusions !== undefined ? emptyToNull(input.conclusions) : existing.conclusions,
        customFields: input.customFields ?? existing.customFields,
        updatedAt: new Date(),
      })
      .where(eq(reviewExtractions.id, existing.id))
      .returning();
    return serializeExtraction(updated);
  }

  const [created] = await db
    .insert(reviewExtractions)
    .values({
      reviewId,
      recordId,
      userId,
      author: emptyToNull(input.author),
      year: emptyToNull(input.year),
      country: emptyToNull(input.country),
      studyDesign: emptyToNull(input.studyDesign),
      objectives: emptyToNull(input.objectives),
      sample: emptyToNull(input.sample),
      population: emptyToNull(input.population),
      methods: emptyToNull(input.methods),
      variables: emptyToNull(input.variables),
      findings: emptyToNull(input.findings),
      limitations: emptyToNull(input.limitations),
      conclusions: emptyToNull(input.conclusions),
      customFields: input.customFields ?? {},
    })
    .returning();

  return serializeExtraction(created);
}

/* ==================== Evidence Synthesis ==================== */

export async function createSynthesisItem(
  userId: number,
  reviewId: number,
  input: CreateSynthesisItemInput,
): Promise<ReviewSynthesisItem | null> {
  const review = await verifyOwnedReview(userId, reviewId);
  if (!review) return null;

  const [created] = await db
    .insert(reviewSynthesisItems)
    .values({
      reviewId,
      userId,
      category: input.category,
      parentId: input.parentId ?? null,
      title: input.title.trim(),
      description: emptyToNull(input.description),
      linkedRecordIds: input.linkedRecordIds ?? [],
    })
    .returning();

  return serializeSynthesis(created);
}

export async function updateSynthesisItem(
  userId: number,
  reviewId: number,
  itemId: number,
  input: UpdateSynthesisItemInput,
): Promise<ReviewSynthesisItem | null> {
  const [existing] = await db
    .select()
    .from(reviewSynthesisItems)
    .where(
      and(
        eq(reviewSynthesisItems.id, itemId),
        eq(reviewSynthesisItems.reviewId, reviewId),
        eq(reviewSynthesisItems.userId, userId),
      ),
    )
    .limit(1);
  if (!existing) return null;

  const [updated] = await db
    .update(reviewSynthesisItems)
    .set({
      category: input.category ?? existing.category,
      parentId: input.parentId !== undefined ? input.parentId : existing.parentId,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description:
        input.description !== undefined ? emptyToNull(input.description) : existing.description,
      linkedRecordIds: input.linkedRecordIds ?? existing.linkedRecordIds,
      updatedAt: new Date(),
    })
    .where(eq(reviewSynthesisItems.id, itemId))
    .returning();

  return serializeSynthesis(updated);
}

export async function deleteSynthesisItem(userId: number, reviewId: number, itemId: number) {
  const [deleted] = await db
    .delete(reviewSynthesisItems)
    .where(
      and(
        eq(reviewSynthesisItems.id, itemId),
        eq(reviewSynthesisItems.reviewId, reviewId),
        eq(reviewSynthesisItems.userId, userId),
      ),
    )
    .returning();
  return deleted ? { id: deleted.id } : null;
}

/* ==================== Integration: Send Summary to Writing Studio ==================== */

export async function saveReviewSummaryToProjectDocument(
  userId: number,
  reviewId: number,
  title: string | undefined,
  markdown: string,
): Promise<{ documentId: number; projectTitle: string } | { error: 'REVIEW_NOT_FOUND' | 'NO_LINKED_PROJECT' }> {
  const review = await verifyOwnedReview(userId, reviewId);
  if (!review) return { error: 'REVIEW_NOT_FOUND' };
  if (!review.projectId) return { error: 'NO_LINKED_PROJECT' };

  const project = await verifyOwnedProject(userId, review.projectId);
  if (!project) return { error: 'NO_LINKED_PROJECT' };

  const [doc] = await db
    .insert(projectDocuments)
    .values({
      projectId: project.id,
      userId,
      title: (title?.trim() || `${review.title} — PRISMA Summary`).slice(0, 200),
      docType: 'review',
      content: markdown.slice(0, 30000),
    })
    .returning();

  await db.insert(activityLogs).values({
    userId,
    projectId: project.id,
    action: 'exported_review_summary',
    entityType: 'project_document',
    entityTitle: doc.title,
  });

  return { documentId: doc.id, projectTitle: project.title };
}
