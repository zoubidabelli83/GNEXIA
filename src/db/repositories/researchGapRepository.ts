import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureLibrary,
  researchGapAnalyses,
  researchGapItems,
  researchProjects,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import type {
  AnalyzeResearchGapsInput,
  CreateGapItemInput,
  UpdateGapItemInput,
} from '../../validation/schemas.ts';
import type {
  GapCategory,
  ResearchGapAnalysis,
  ResearchGapItem,
} from '../../types/index.ts';
import type { ReferenceSummaryForAi } from '../../server/services/researchAssistantAi.ts';

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export async function loadOwnedReferencesForAi(
  userId: number,
  referenceIds: number[],
): Promise<ReferenceSummaryForAi[]> {
  if (!referenceIds || referenceIds.length === 0) return [];
  const uniqueIds = Array.from(new Set(referenceIds)).slice(0, 30);
  const rows = await db
    .select({
      id: literatureLibrary.id,
      title: literatureLibrary.title,
      authors: literatureLibrary.authors,
      year: literatureLibrary.year,
      journal: literatureLibrary.journal,
      doi: literatureLibrary.doi,
      abstract: literatureLibrary.abstract,
      notes: literatureLibrary.notes,
    })
    .from(literatureLibrary)
    .where(and(eq(literatureLibrary.userId, userId), inArray(literatureLibrary.id, uniqueIds)));
  return rows;
}

export async function verifyOwnedProjectForUser(userId: number, projectId: number) {
  const rows = await db
    .select({
      id: researchProjects.id,
      title: researchProjects.title,
      researchGaps: researchProjects.researchGaps,
      methodology: researchProjects.methodology,
    })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

function serializeAnalysis(
  row: typeof researchGapAnalyses.$inferSelect,
  projectTitle?: string | null,
): ResearchGapAnalysis {
  return {
    id: row.id,
    userId: row.userId,
    projectId: row.projectId,
    projectTitle: projectTitle ?? null,
    discipline: row.discipline,
    topic: row.topic,
    problemStatement: row.problemStatement,
    objectives: row.objectives,
    researchQuestions: row.researchQuestions,
    keywords: row.keywords,
    geographicContext: row.geographicContext,
    targetPopulation: row.targetPopulation,
    timePeriod: row.timePeriod,
    existingNotes: row.existingNotes,
    referenceIds: Array.isArray(row.referenceIds) ? row.referenceIds : [],
    epistemicNote: row.epistemicNote,
    modelUsed: row.modelUsed,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeGapItem(
  row: typeof researchGapItems.$inferSelect,
  projectTitle?: string | null,
): ResearchGapItem {
  return {
    id: row.id,
    userId: row.userId,
    analysisId: row.analysisId,
    projectId: row.projectId,
    projectTitle: projectTitle ?? null,
    title: row.title,
    category: row.category,
    explanation: row.explanation,
    supportingEvidence: row.supportingEvidence,
    relevantReferences: row.relevantReferences,
    researchOpportunity: row.researchOpportunity,
    possibleResearchQuestion: row.possibleResearchQuestion,
    suggestedDirection: row.suggestedDirection,
    evidenceStrength: row.evidenceStrength,
    evidenceBasis: row.evidenceBasis,
    isAiGenerated: row.isAiGenerated,
    generatedQuestions: Array.isArray(row.generatedQuestions) ? row.generatedQuestions : [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function getProjectTitleMap(userId: number): Promise<Map<number, string>> {
  const rows = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(eq(researchProjects.userId, userId));
  return new Map(rows.map((r) => [r.id, r.title]));
}

export async function createGapAnalysisRecord(
  userId: number,
  input: AnalyzeResearchGapsInput,
  verifiedReferenceIds: number[],
  epistemicNote: string,
  modelUsed: string,
): Promise<ResearchGapAnalysis> {
  try {
    let projectTitle: string | null = null;
    if (input.projectId) {
      const owned = await verifyOwnedProjectForUser(userId, input.projectId);
      if (owned) projectTitle = owned.title;
    }

    const [created] = await db
      .insert(researchGapAnalyses)
      .values({
        userId,
        projectId: projectTitle ? input.projectId ?? null : null,
        discipline: input.discipline.trim(),
        topic: input.topic.trim(),
        problemStatement: emptyToNull(input.problemStatement),
        objectives: emptyToNull(input.objectives),
        researchQuestions: emptyToNull(input.researchQuestions),
        keywords: emptyToNull(input.keywords),
        geographicContext: emptyToNull(input.geographicContext),
        targetPopulation: emptyToNull(input.targetPopulation),
        timePeriod: emptyToNull(input.timePeriod),
        existingNotes: emptyToNull(input.existingNotes),
        referenceIds: verifiedReferenceIds,
        epistemicNote,
        modelUsed,
      })
      .returning();

    await db.insert(activityLogs).values({
      userId,
      projectId: created.projectId,
      action: 'analyzed_gaps',
      entityType: 'research_gap_analysis',
      entityTitle: created.topic,
    });

    return serializeAnalysis(created, projectTitle);
  } catch (error) {
    throw wrapDatabaseError('saving research gap analysis', error);
  }
}

export async function listGapAnalysesForUser(userId: number): Promise<ResearchGapAnalysis[]> {
  const [rows, titleMap] = await Promise.all([
    db
      .select()
      .from(researchGapAnalyses)
      .where(eq(researchGapAnalyses.userId, userId))
      .orderBy(desc(researchGapAnalyses.createdAt))
      .limit(25),
    getProjectTitleMap(userId),
  ]);
  return rows.map((row) =>
    serializeAnalysis(row, row.projectId ? titleMap.get(row.projectId) ?? null : null),
  );
}

export async function deleteGapAnalysisForUser(userId: number, analysisId: number) {
  const [deleted] = await db
    .delete(researchGapAnalyses)
    .where(and(eq(researchGapAnalyses.id, analysisId), eq(researchGapAnalyses.userId, userId)))
    .returning();
  return deleted ? { id: deleted.id } : null;
}

export async function listGapItemsForUser(
  userId: number,
  filters: { projectId?: number; category?: GapCategory; analysisId?: number } = {},
): Promise<ResearchGapItem[]> {
  const conditions = [eq(researchGapItems.userId, userId)];
  if (filters.projectId) conditions.push(eq(researchGapItems.projectId, filters.projectId));
  if (filters.category) conditions.push(eq(researchGapItems.category, filters.category));
  if (filters.analysisId) conditions.push(eq(researchGapItems.analysisId, filters.analysisId));

  const [rows, titleMap] = await Promise.all([
    db
      .select()
      .from(researchGapItems)
      .where(and(...conditions))
      .orderBy(desc(researchGapItems.updatedAt)),
    getProjectTitleMap(userId),
  ]);

  return rows.map((row) =>
    serializeGapItem(row, row.projectId ? titleMap.get(row.projectId) ?? null : null),
  );
}

export async function getGapItemByIdForUser(
  userId: number,
  gapId: number,
): Promise<ResearchGapItem | null> {
  const [row] = await db
    .select()
    .from(researchGapItems)
    .where(and(eq(researchGapItems.id, gapId), eq(researchGapItems.userId, userId)))
    .limit(1);
  if (!row) return null;
  let projectTitle: string | null = null;
  if (row.projectId) {
    const owned = await verifyOwnedProjectForUser(userId, row.projectId);
    projectTitle = owned?.title ?? null;
  }
  return serializeGapItem(row, projectTitle);
}

export async function createGapItemForUser(
  userId: number,
  input: CreateGapItemInput,
): Promise<{ item: ResearchGapItem } | { error: 'PROJECT_NOT_FOUND' | 'ANALYSIS_NOT_FOUND' }> {
  try {
    let projectId: number | null = null;
    let projectTitle: string | null = null;
    if (input.projectId) {
      const owned = await verifyOwnedProjectForUser(userId, input.projectId);
      if (!owned) return { error: 'PROJECT_NOT_FOUND' };
      projectId = owned.id;
      projectTitle = owned.title;
    }

    let analysisId: number | null = null;
    if (input.analysisId) {
      const [analysis] = await db
        .select({ id: researchGapAnalyses.id })
        .from(researchGapAnalyses)
        .where(
          and(
            eq(researchGapAnalyses.id, input.analysisId),
            eq(researchGapAnalyses.userId, userId),
          ),
        )
        .limit(1);
      if (!analysis) return { error: 'ANALYSIS_NOT_FOUND' };
      analysisId = analysis.id;
    }

    const [created] = await db
      .insert(researchGapItems)
      .values({
        userId,
        analysisId,
        projectId,
        title: input.title.trim(),
        category: input.category,
        explanation: input.explanation.trim(),
        supportingEvidence: emptyToNull(input.supportingEvidence),
        relevantReferences: emptyToNull(input.relevantReferences),
        researchOpportunity: emptyToNull(input.researchOpportunity),
        possibleResearchQuestion: emptyToNull(input.possibleResearchQuestion),
        suggestedDirection: emptyToNull(input.suggestedDirection),
        evidenceStrength: input.evidenceStrength,
        evidenceBasis: emptyToNull(input.evidenceBasis),
        isAiGenerated: input.isAiGenerated,
        generatedQuestions: input.generatedQuestions ?? [],
      })
      .returning();

    await db.insert(activityLogs).values({
      userId,
      projectId,
      action: 'saved_gap',
      entityType: 'research_gap',
      entityTitle: created.title,
    });

    return { item: serializeGapItem(created, projectTitle) };
  } catch (error) {
    throw wrapDatabaseError('creating research gap', error);
  }
}

export async function updateGapItemForUser(
  userId: number,
  gapId: number,
  input: UpdateGapItemInput,
): Promise<{ item: ResearchGapItem } | { error: 'PROJECT_NOT_FOUND' } | null> {
  try {
    const [existing] = await db
      .select()
      .from(researchGapItems)
      .where(and(eq(researchGapItems.id, gapId), eq(researchGapItems.userId, userId)))
      .limit(1);
    if (!existing) return null;

    let projectId = existing.projectId;
    if (input.projectId !== undefined) {
      if (input.projectId === null) {
        projectId = null;
      } else {
        const owned = await verifyOwnedProjectForUser(userId, input.projectId);
        if (!owned) return { error: 'PROJECT_NOT_FOUND' };
        projectId = owned.id;
      }
    }

    const [updated] = await db
      .update(researchGapItems)
      .set({
        projectId,
        title: input.title !== undefined ? input.title.trim() : existing.title,
        category: input.category ?? existing.category,
        explanation:
          input.explanation !== undefined ? input.explanation.trim() : existing.explanation,
        supportingEvidence:
          input.supportingEvidence !== undefined
            ? emptyToNull(input.supportingEvidence)
            : existing.supportingEvidence,
        relevantReferences:
          input.relevantReferences !== undefined
            ? emptyToNull(input.relevantReferences)
            : existing.relevantReferences,
        researchOpportunity:
          input.researchOpportunity !== undefined
            ? emptyToNull(input.researchOpportunity)
            : existing.researchOpportunity,
        possibleResearchQuestion:
          input.possibleResearchQuestion !== undefined
            ? emptyToNull(input.possibleResearchQuestion)
            : existing.possibleResearchQuestion,
        suggestedDirection:
          input.suggestedDirection !== undefined
            ? emptyToNull(input.suggestedDirection)
            : existing.suggestedDirection,
        evidenceStrength: input.evidenceStrength ?? existing.evidenceStrength,
        evidenceBasis:
          input.evidenceBasis !== undefined
            ? emptyToNull(input.evidenceBasis)
            : existing.evidenceBasis,
        generatedQuestions: input.generatedQuestions ?? existing.generatedQuestions,
        updatedAt: new Date(),
      })
      .where(and(eq(researchGapItems.id, gapId), eq(researchGapItems.userId, userId)))
      .returning();

    let projectTitle: string | null = null;
    if (updated.projectId) {
      const owned = await verifyOwnedProjectForUser(userId, updated.projectId);
      projectTitle = owned?.title ?? null;
    }

    return { item: serializeGapItem(updated, projectTitle) };
  } catch (error) {
    throw wrapDatabaseError('updating research gap', error);
  }
}

export async function deleteGapItemForUser(userId: number, gapId: number) {
  const [deleted] = await db
    .delete(researchGapItems)
    .where(and(eq(researchGapItems.id, gapId), eq(researchGapItems.userId, userId)))
    .returning();
  return deleted ? { id: deleted.id } : null;
}

export async function attachGapToProject(
  userId: number,
  gapId: number,
  projectId: number,
): Promise<{ item: ResearchGapItem; projectTitle: string } | { error: 'GAP_NOT_FOUND' | 'PROJECT_NOT_FOUND' }> {
  const [gap] = await db
    .select()
    .from(researchGapItems)
    .where(and(eq(researchGapItems.id, gapId), eq(researchGapItems.userId, userId)))
    .limit(1);
  if (!gap) return { error: 'GAP_NOT_FOUND' };

  const project = await verifyOwnedProjectForUser(userId, projectId);
  if (!project) return { error: 'PROJECT_NOT_FOUND' };

  const [updatedGap] = await db
    .update(researchGapItems)
    .set({ projectId: project.id, updatedAt: new Date() })
    .where(and(eq(researchGapItems.id, gapId), eq(researchGapItems.userId, userId)))
    .returning();

  const summaryBlock = [
    `[${gap.category.toUpperCase()} — Candidate Gap] ${gap.title}`,
    gap.explanation,
    gap.possibleResearchQuestion ? `Candidate question: ${gap.possibleResearchQuestion}` : null,
    gap.evidenceStrength ? `Evidence strength: ${gap.evidenceStrength} (${gap.isAiGenerated ? 'AI-assisted hypothesis; verify in literature' : 'researcher-authored'})` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const existingText = project.researchGaps?.trim() ?? '';
  const alreadyIncluded = existingText.includes(gap.title);
  const nextText = alreadyIncluded
    ? existingText
    : existingText
      ? `${existingText}\n\n${summaryBlock}`.slice(0, 2500)
      : summaryBlock.slice(0, 2500);

  await db
    .update(researchProjects)
    .set({ researchGaps: nextText, updatedAt: new Date() })
    .where(and(eq(researchProjects.id, project.id), eq(researchProjects.userId, userId)));

  await db.insert(activityLogs).values({
    userId,
    projectId: project.id,
    action: 'linked_gap_to_project',
    entityType: 'research_gap',
    entityTitle: gap.title,
  });

  return {
    item: serializeGapItem(updatedGap, project.title),
    projectTitle: project.title,
  };
}
