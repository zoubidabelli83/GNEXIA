import { and, desc, eq } from 'drizzle-orm';
import { db } from '../index.ts';
import { activityLogs, methodologyPlans, researchProjects } from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import { verifyOwnedProjectForUser } from './researchGapRepository.ts';
import type {
  CreateMethodologyPlanInput,
  UpdateMethodologyPlanInput,
} from '../../validation/schemas.ts';
import type {
  DataAnalysisMethod,
  DataCollectionMethod,
  MethodologyPlan,
} from '../../types/index.ts';

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function serializePlan(
  row: typeof methodologyPlans.$inferSelect,
  projectTitle?: string | null,
): MethodologyPlan {
  return {
    id: row.id,
    userId: row.userId,
    projectId: row.projectId,
    projectTitle: projectTitle ?? null,
    title: row.title,
    discipline: row.discipline,
    researchQuestions: row.researchQuestions,
    researchDesign: row.researchDesign,
    researchPhilosophy: row.researchPhilosophy,
    researchApproach: row.researchApproach,
    targetPopulation: row.targetPopulation,
    sampleSize: row.sampleSize,
    samplingMethod: row.samplingMethod,
    inclusionCriteria: row.inclusionCriteria,
    exclusionCriteria: row.exclusionCriteria,
    dataCollectionMethods: (Array.isArray(row.dataCollectionMethods)
      ? row.dataCollectionMethods
      : []) as DataCollectionMethod[],
    dataAnalysisMethods: (Array.isArray(row.dataAnalysisMethods)
      ? row.dataAnalysisMethods
      : []) as DataAnalysisMethod[],
    variables: row.variables,
    instruments: row.instruments,
    validity: row.validity,
    reliability: row.reliability,
    ethics: row.ethics,
    limitations: row.limitations,
    referenceIds: Array.isArray(row.referenceIds) ? row.referenceIds : [],
    aiRationale: row.aiRationale,
    aiSuggestions: row.aiSuggestions ?? null,
    modelUsed: row.modelUsed,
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

export async function listMethodologyPlansForUser(
  userId: number,
  projectId?: number,
): Promise<MethodologyPlan[]> {
  const conditions = [eq(methodologyPlans.userId, userId)];
  if (projectId) conditions.push(eq(methodologyPlans.projectId, projectId));

  const [rows, titleMap] = await Promise.all([
    db
      .select()
      .from(methodologyPlans)
      .where(and(...conditions))
      .orderBy(desc(methodologyPlans.updatedAt)),
    getProjectTitleMap(userId),
  ]);

  return rows.map((row) =>
    serializePlan(row, row.projectId ? titleMap.get(row.projectId) ?? null : null),
  );
}

export async function createMethodologyPlanForUser(
  userId: number,
  input: CreateMethodologyPlanInput,
): Promise<{ item: MethodologyPlan } | { error: 'PROJECT_NOT_FOUND' }> {
  try {
    let projectId: number | null = null;
    let projectTitle: string | null = null;
    if (input.projectId) {
      const owned = await verifyOwnedProjectForUser(userId, input.projectId);
      if (!owned) return { error: 'PROJECT_NOT_FOUND' };
      projectId = owned.id;
      projectTitle = owned.title;
    }

    const [created] = await db
      .insert(methodologyPlans)
      .values({
        userId,
        projectId,
        title: input.title.trim(),
        discipline: emptyToNull(input.discipline),
        researchQuestions: emptyToNull(input.researchQuestions),
        researchDesign: input.researchDesign,
        researchPhilosophy: input.researchPhilosophy,
        researchApproach: input.researchApproach,
        targetPopulation: emptyToNull(input.targetPopulation),
        sampleSize: emptyToNull(input.sampleSize),
        samplingMethod: emptyToNull(input.samplingMethod),
        inclusionCriteria: emptyToNull(input.inclusionCriteria),
        exclusionCriteria: emptyToNull(input.exclusionCriteria),
        dataCollectionMethods: input.dataCollectionMethods ?? [],
        dataAnalysisMethods: input.dataAnalysisMethods ?? [],
        variables: emptyToNull(input.variables),
        instruments: emptyToNull(input.instruments),
        validity: emptyToNull(input.validity),
        reliability: emptyToNull(input.reliability),
        ethics: emptyToNull(input.ethics),
        limitations: emptyToNull(input.limitations),
        referenceIds: input.referenceIds ?? [],
        aiRationale: emptyToNull(input.aiRationale),
        aiSuggestions: input.aiSuggestions ?? null,
        modelUsed: emptyToNull(input.modelUsed),
      })
      .returning();

    await db.insert(activityLogs).values({
      userId,
      projectId,
      action: 'saved_methodology',
      entityType: 'methodology_plan',
      entityTitle: created.title,
    });

    return { item: serializePlan(created, projectTitle) };
  } catch (error) {
    throw wrapDatabaseError('creating methodology plan', error);
  }
}

export async function updateMethodologyPlanForUser(
  userId: number,
  planId: number,
  input: UpdateMethodologyPlanInput,
): Promise<{ item: MethodologyPlan } | { error: 'PROJECT_NOT_FOUND' } | null> {
  try {
    const [existing] = await db
      .select()
      .from(methodologyPlans)
      .where(and(eq(methodologyPlans.id, planId), eq(methodologyPlans.userId, userId)))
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
      .update(methodologyPlans)
      .set({
        projectId,
        title: input.title !== undefined ? input.title.trim() : existing.title,
        discipline:
          input.discipline !== undefined ? emptyToNull(input.discipline) : existing.discipline,
        researchQuestions:
          input.researchQuestions !== undefined
            ? emptyToNull(input.researchQuestions)
            : existing.researchQuestions,
        researchDesign: input.researchDesign ?? existing.researchDesign,
        researchPhilosophy: input.researchPhilosophy ?? existing.researchPhilosophy,
        researchApproach: input.researchApproach ?? existing.researchApproach,
        targetPopulation:
          input.targetPopulation !== undefined
            ? emptyToNull(input.targetPopulation)
            : existing.targetPopulation,
        sampleSize:
          input.sampleSize !== undefined ? emptyToNull(input.sampleSize) : existing.sampleSize,
        samplingMethod:
          input.samplingMethod !== undefined
            ? emptyToNull(input.samplingMethod)
            : existing.samplingMethod,
        inclusionCriteria:
          input.inclusionCriteria !== undefined
            ? emptyToNull(input.inclusionCriteria)
            : existing.inclusionCriteria,
        exclusionCriteria:
          input.exclusionCriteria !== undefined
            ? emptyToNull(input.exclusionCriteria)
            : existing.exclusionCriteria,
        dataCollectionMethods:
          input.dataCollectionMethods !== undefined
            ? input.dataCollectionMethods
            : existing.dataCollectionMethods,
        dataAnalysisMethods:
          input.dataAnalysisMethods !== undefined
            ? input.dataAnalysisMethods
            : existing.dataAnalysisMethods,
        variables:
          input.variables !== undefined ? emptyToNull(input.variables) : existing.variables,
        instruments:
          input.instruments !== undefined ? emptyToNull(input.instruments) : existing.instruments,
        validity: input.validity !== undefined ? emptyToNull(input.validity) : existing.validity,
        reliability:
          input.reliability !== undefined ? emptyToNull(input.reliability) : existing.reliability,
        ethics: input.ethics !== undefined ? emptyToNull(input.ethics) : existing.ethics,
        limitations:
          input.limitations !== undefined ? emptyToNull(input.limitations) : existing.limitations,
        referenceIds:
          input.referenceIds !== undefined ? input.referenceIds : existing.referenceIds,
        aiRationale:
          input.aiRationale !== undefined ? emptyToNull(input.aiRationale) : existing.aiRationale,
        aiSuggestions:
          input.aiSuggestions !== undefined ? input.aiSuggestions : existing.aiSuggestions,
        modelUsed: input.modelUsed !== undefined ? emptyToNull(input.modelUsed) : existing.modelUsed,
        updatedAt: new Date(),
      })
      .where(and(eq(methodologyPlans.id, planId), eq(methodologyPlans.userId, userId)))
      .returning();

    let projectTitle: string | null = null;
    if (updated.projectId) {
      const owned = await verifyOwnedProjectForUser(userId, updated.projectId);
      projectTitle = owned?.title ?? null;
    }

    return { item: serializePlan(updated, projectTitle) };
  } catch (error) {
    throw wrapDatabaseError('updating methodology plan', error);
  }
}

export async function deleteMethodologyPlanForUser(userId: number, planId: number) {
  const [deleted] = await db
    .delete(methodologyPlans)
    .where(and(eq(methodologyPlans.id, planId), eq(methodologyPlans.userId, userId)))
    .returning();
  return deleted ? { id: deleted.id } : null;
}

export async function syncMethodologyToProject(
  userId: number,
  planId: number,
  projectId: number,
): Promise<
  { item: MethodologyPlan; projectTitle: string } | { error: 'PLAN_NOT_FOUND' | 'PROJECT_NOT_FOUND' }
> {
  const [plan] = await db
    .select()
    .from(methodologyPlans)
    .where(and(eq(methodologyPlans.id, planId), eq(methodologyPlans.userId, userId)))
    .limit(1);
  if (!plan) return { error: 'PLAN_NOT_FOUND' };

  const project = await verifyOwnedProjectForUser(userId, projectId);
  if (!project) return { error: 'PROJECT_NOT_FOUND' };

  const [updatedPlan] = await db
    .update(methodologyPlans)
    .set({ projectId: project.id, updatedAt: new Date() })
    .where(and(eq(methodologyPlans.id, planId), eq(methodologyPlans.userId, userId)))
    .returning();

  const summary = [
    `Methodology Plan: ${plan.title}`,
    `Design: ${plan.researchDesign} | Philosophy: ${plan.researchPhilosophy} | Approach: ${plan.researchApproach}`,
    plan.targetPopulation ? `Target population: ${plan.targetPopulation}` : null,
    plan.sampleSize ? `Sample size: ${plan.sampleSize}` : null,
    plan.samplingMethod ? `Sampling method: ${plan.samplingMethod}` : null,
    plan.dataCollectionMethods.length > 0
      ? `Data collection: ${plan.dataCollectionMethods.join(', ')}`
      : null,
    plan.dataAnalysisMethods.length > 0
      ? `Data analysis: ${plan.dataAnalysisMethods.join(', ')}`
      : null,
    plan.validity ? `Validity: ${plan.validity}` : null,
    plan.reliability ? `Reliability: ${plan.reliability}` : null,
    plan.ethics ? `Ethics: ${plan.ethics}` : null,
    plan.limitations ? `Limitations: ${plan.limitations}` : null,
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 3000);

  await db
    .update(researchProjects)
    .set({ methodology: summary, updatedAt: new Date() })
    .where(and(eq(researchProjects.id, project.id), eq(researchProjects.userId, userId)));

  await db.insert(activityLogs).values({
    userId,
    projectId: project.id,
    action: 'synced_methodology_to_project',
    entityType: 'methodology_plan',
    entityTitle: plan.title,
  });

  return {
    item: serializePlan(updatedPlan, project.title),
    projectTitle: project.title,
  };
}
