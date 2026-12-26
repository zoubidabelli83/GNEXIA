import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureReviews,
  projectDocuments,
  projectNotes,
  projectReferences,
  projectTasks,
  researchProjects,
  users,
  writingDocuments,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import type {
  CreateDocumentInput,
  CreateNoteInput,
  CreateProjectInput,
  CreateReferenceInput,
  CreateTaskInput,
  UpdateDocumentInput,
  UpdateNoteInput,
  UpdateProjectInput,
  UpdateTaskInput,
} from '../../validation/schemas.ts';
import type {
  ProjectStatus,
  ResearchLifecycleStage,
  ResearchType,
} from '../../types/index.ts';

export type ProjectSortOption =
  | 'updated_desc'
  | 'created_desc'
  | 'title_asc'
  | 'target_date_asc'
  | 'progress_desc';

export interface ListProjectsFilters {
  search?: string;
  status?: ProjectStatus;
  researchType?: ResearchType;
  stage?: ResearchLifecycleStage;
  sort?: ProjectSortOption;
}

const LITERATURE_REVIEW_TYPES: ResearchType[] = [
  'systematic_review',
  'scoping_review',
  'narrative_review',
  'meta_analysis',
];

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

async function logActivity(params: {
  userId: number;
  projectId: number | null;
  action: string;
  entityType: string;
  entityTitle: string;
}): Promise<void> {
  try {
    await db.insert(activityLogs).values({
      userId: params.userId,
      projectId: params.projectId,
      action: params.action,
      entityType: params.entityType,
      entityTitle: params.entityTitle.slice(0, 200),
    });
  } catch (err) {
    console.error('[activityLogs] failed to record activity:', err);
  }
}

async function verifyProjectOwnership(userId: number, projectId: number) {
  const rows = await db
    .select()
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

async function recalculateProjectProgress(userId: number, projectId: number): Promise<number> {
  const tasks = await db
    .select({ status: projectTasks.status })
    .from(projectTasks)
    .where(and(eq(projectTasks.projectId, projectId), eq(projectTasks.userId, userId)));

  const progressPercent =
    tasks.length === 0
      ? 0
      : Math.round(
          (tasks.filter((task) => task.status === 'completed').length / tasks.length) * 100,
        );

  await db
    .update(researchProjects)
    .set({ progressPercent, updatedAt: new Date() })
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)));

  return progressPercent;
}

export async function listProjectsForUser(userId: number, filters: ListProjectsFilters = {}) {
  try {
    const conditions = [eq(researchProjects.userId, userId)];

    if (filters.status) {
      conditions.push(eq(researchProjects.status, filters.status));
    }
    if (filters.researchType) {
      conditions.push(eq(researchProjects.researchType, filters.researchType));
    }
    if (filters.stage) {
      conditions.push(eq(researchProjects.stage, filters.stage));
    }
    if (filters.search && filters.search.trim().length > 0) {
      const pattern = `%${escapeLikePattern(filters.search.trim())}%`;
      const searchCond = or(
        ilike(researchProjects.title, pattern),
        ilike(researchProjects.discipline, pattern),
        ilike(researchProjects.topic, pattern),
        ilike(researchProjects.keywords, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }

    let orderClause;
    switch (filters.sort) {
      case 'created_desc':
        orderClause = desc(researchProjects.createdAt);
        break;
      case 'title_asc':
        orderClause = asc(researchProjects.title);
        break;
      case 'target_date_asc':
        orderClause = sql`${researchProjects.targetCompletionDate} ASC NULLS LAST`;
        break;
      case 'progress_desc':
        orderClause = desc(researchProjects.progressPercent);
        break;
      case 'updated_desc':
      default:
        orderClause = desc(researchProjects.updatedAt);
        break;
    }

    return await db
      .select()
      .from(researchProjects)
      .where(and(...conditions))
      .orderBy(orderClause);
  } catch (error) {
    wrapDatabaseError('listProjectsForUser', error);
  }
}

export async function listProjectsForUid(uid: string) {
  try {
    return await db
      .select({
        id: researchProjects.id,
        userId: researchProjects.userId,
        title: researchProjects.title,
        discipline: researchProjects.discipline,
        specialization: researchProjects.specialization,
        academicLevel: researchProjects.academicLevel,
        researchType: researchProjects.researchType,
        topic: researchProjects.topic,
        problemStatement: researchProjects.problemStatement,
        objectives: researchProjects.objectives,
        researchQuestion: researchProjects.researchQuestion,
        hypotheses: researchProjects.hypotheses,
        researchGaps: researchProjects.researchGaps,
        methodology: researchProjects.methodology,
        keywords: researchProjects.keywords,
        description: researchProjects.description,
        supervisor: researchProjects.supervisor,
        institution: researchProjects.institution,
        startDate: researchProjects.startDate,
        targetCompletionDate: researchProjects.targetCompletionDate,
        stage: researchProjects.stage,
        status: researchProjects.status,
        progressPercent: researchProjects.progressPercent,
        createdAt: researchProjects.createdAt,
        updatedAt: researchProjects.updatedAt,
      })
      .from(researchProjects)
      .innerJoin(users, eq(researchProjects.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(researchProjects.updatedAt));
  } catch (error) {
    wrapDatabaseError('listProjectsForUid', error);
  }
}

export async function getProjectWorkspaceForUser(userId: number, projectId: number) {
  try {
    const project = await verifyProjectOwnership(userId, projectId);
    if (!project) return null;

    const [tasks, references, notes, documents] = await Promise.all([
      db
        .select()
        .from(projectTasks)
        .where(and(eq(projectTasks.projectId, projectId), eq(projectTasks.userId, userId)))
        .orderBy(sql`${projectTasks.dueDate} ASC NULLS LAST`, desc(projectTasks.createdAt)),
      db
        .select()
        .from(projectReferences)
        .where(
          and(eq(projectReferences.projectId, projectId), eq(projectReferences.userId, userId)),
        )
        .orderBy(desc(projectReferences.createdAt)),
      db
        .select()
        .from(projectNotes)
        .where(and(eq(projectNotes.projectId, projectId), eq(projectNotes.userId, userId)))
        .orderBy(desc(projectNotes.updatedAt)),
      db
        .select()
        .from(projectDocuments)
        .where(and(eq(projectDocuments.projectId, projectId), eq(projectDocuments.userId, userId)))
        .orderBy(desc(projectDocuments.updatedAt)),
    ]);

    return { project, tasks, references, notes, documents };
  } catch (error) {
    wrapDatabaseError('getProjectWorkspaceForUser', error);
  }
}

export async function createProjectForUser(userId: number, input: CreateProjectInput) {
  try {
    const [created] = await db
      .insert(researchProjects)
      .values({
        userId,
        title: input.title,
        discipline: input.discipline,
        specialization: emptyToNull(input.specialization),
        academicLevel: input.academicLevel,
        researchType: input.researchType,
        topic: emptyToNull(input.topic),
        problemStatement: emptyToNull(input.problemStatement),
        objectives: emptyToNull(input.objectives),
        researchQuestion: emptyToNull(input.researchQuestion),
        hypotheses: emptyToNull(input.hypotheses),
        researchGaps: emptyToNull(input.researchGaps),
        methodology: emptyToNull(input.methodology),
        keywords: emptyToNull(input.keywords),
        description: emptyToNull(input.description),
        supervisor: emptyToNull(input.supervisor),
        institution: emptyToNull(input.institution),
        startDate: emptyToNull(input.startDate),
        targetCompletionDate: emptyToNull(input.targetCompletionDate),
        stage: input.stage,
        status: input.status,
        progressPercent: input.progressPercent ?? 0,
      })
      .returning();

    if (created) {
      await logActivity({
        userId,
        projectId: created.id,
        action: 'created_project',
        entityType: 'project',
        entityTitle: created.title,
      });
    }

    return created;
  } catch (error) {
    wrapDatabaseError('createProjectForUser', error);
  }
}

export async function updateProjectForUser(
  userId: number,
  projectId: number,
  input: UpdateProjectInput,
) {
  try {
    const patch: Partial<typeof researchProjects.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (input.title !== undefined) patch.title = input.title;
    if (input.discipline !== undefined) patch.discipline = input.discipline;
    if (input.specialization !== undefined) patch.specialization = emptyToNull(input.specialization);
    if (input.academicLevel !== undefined) patch.academicLevel = input.academicLevel;
    if (input.researchType !== undefined) patch.researchType = input.researchType;
    if (input.topic !== undefined) patch.topic = emptyToNull(input.topic);
    if (input.problemStatement !== undefined) {
      patch.problemStatement = emptyToNull(input.problemStatement);
    }
    if (input.objectives !== undefined) patch.objectives = emptyToNull(input.objectives);
    if (input.researchQuestion !== undefined) {
      patch.researchQuestion = emptyToNull(input.researchQuestion);
    }
    if (input.hypotheses !== undefined) patch.hypotheses = emptyToNull(input.hypotheses);
    if (input.researchGaps !== undefined) patch.researchGaps = emptyToNull(input.researchGaps);
    if (input.methodology !== undefined) patch.methodology = emptyToNull(input.methodology);
    if (input.keywords !== undefined) patch.keywords = emptyToNull(input.keywords);
    if (input.description !== undefined) patch.description = emptyToNull(input.description);
    if (input.supervisor !== undefined) patch.supervisor = emptyToNull(input.supervisor);
    if (input.institution !== undefined) patch.institution = emptyToNull(input.institution);
    if (input.startDate !== undefined) patch.startDate = emptyToNull(input.startDate);
    if (input.targetCompletionDate !== undefined) {
      patch.targetCompletionDate = emptyToNull(input.targetCompletionDate);
    }
    if (input.stage !== undefined) patch.stage = input.stage;
    if (input.status !== undefined) patch.status = input.status;
    if (input.progressPercent !== undefined) patch.progressPercent = input.progressPercent;

    const [updated] = await db
      .update(researchProjects)
      .set(patch)
      .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
      .returning();

    if (!updated) return null;

    await logActivity({
      userId,
      projectId: updated.id,
      action: 'updated_project',
      entityType: 'project',
      entityTitle: updated.title,
    });

    return updated;
  } catch (error) {
    wrapDatabaseError('updateProjectForUser', error);
  }
}

export async function duplicateProjectForUser(userId: number, projectId: number) {
  try {
    const original = await verifyProjectOwnership(userId, projectId);
    if (!original) return null;

    const [copy] = await db
      .insert(researchProjects)
      .values({
        userId,
        title: `${original.title} (Copy)`.slice(0, 200),
        discipline: original.discipline,
        specialization: original.specialization,
        academicLevel: original.academicLevel,
        researchType: original.researchType,
        topic: original.topic,
        problemStatement: original.problemStatement,
        objectives: original.objectives,
        researchQuestion: original.researchQuestion,
        hypotheses: original.hypotheses,
        researchGaps: original.researchGaps,
        methodology: original.methodology,
        keywords: original.keywords,
        description: original.description,
        supervisor: original.supervisor,
        institution: original.institution,
        startDate: original.startDate,
        targetCompletionDate: original.targetCompletionDate,
        stage: original.stage,
        status: 'draft',
        progressPercent: 0,
      })
      .returning();

    if (!copy) return null;

    const originalTasks = await db
      .select()
      .from(projectTasks)
      .where(and(eq(projectTasks.projectId, projectId), eq(projectTasks.userId, userId)));

    if (originalTasks.length > 0) {
      await db.insert(projectTasks).values(
        originalTasks.map((task) => ({
          projectId: copy.id,
          userId,
          title: task.title,
          description: task.description,
          priority: task.priority,
          status: 'todo' as const,
          dueDate: task.dueDate,
          completedAt: null,
        })),
      );
    }

    await logActivity({
      userId,
      projectId: copy.id,
      action: 'duplicated_project',
      entityType: 'project',
      entityTitle: copy.title,
    });

    return copy;
  } catch (error) {
    wrapDatabaseError('duplicateProjectForUser', error);
  }
}

export async function archiveProjectForUser(userId: number, projectId: number) {
  try {
    const [archived] = await db
      .update(researchProjects)
      .set({ status: 'archived', updatedAt: new Date() })
      .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
      .returning();

    if (!archived) return null;

    await logActivity({
      userId,
      projectId: archived.id,
      action: 'archived_project',
      entityType: 'project',
      entityTitle: archived.title,
    });

    return archived;
  } catch (error) {
    wrapDatabaseError('archiveProjectForUser', error);
  }
}

export async function deleteProjectForUser(userId: number, projectId: number) {
  try {
    const [deleted] = await db
      .delete(researchProjects)
      .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
      .returning({ id: researchProjects.id, title: researchProjects.title });

    if (!deleted) return false;

    await logActivity({
      userId,
      projectId: null,
      action: 'deleted_project',
      entityType: 'project',
      entityTitle: deleted.title,
    });

    return true;
  } catch (error) {
    wrapDatabaseError('deleteProjectForUser', error);
  }
}

/* =========================== Tasks =========================== */

export async function createTaskForProject(
  userId: number,
  projectId: number,
  input: CreateTaskInput,
) {
  try {
    const project = await verifyProjectOwnership(userId, projectId);
    if (!project) return null;

    const [created] = await db
      .insert(projectTasks)
      .values({
        projectId,
        userId,
        title: input.title,
        description: emptyToNull(input.description),
        priority: input.priority,
        status: input.status,
        dueDate: emptyToNull(input.dueDate),
        completedAt: input.status === 'completed' ? new Date() : null,
      })
      .returning();

    const progressPercent = await recalculateProjectProgress(userId, projectId);

    if (created) {
      await logActivity({
        userId,
        projectId,
        action: 'created_task',
        entityType: 'task',
        entityTitle: created.title,
      });
    }

    return { task: created, progressPercent };
  } catch (error) {
    wrapDatabaseError('createTaskForProject', error);
  }
}

export async function updateTaskForProject(
  userId: number,
  projectId: number,
  taskId: number,
  input: UpdateTaskInput,
) {
  try {
    const patch: Partial<typeof projectTasks.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = emptyToNull(input.description);
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.dueDate !== undefined) patch.dueDate = emptyToNull(input.dueDate);
    if (input.status !== undefined) {
      patch.status = input.status;
      patch.completedAt = input.status === 'completed' ? new Date() : null;
    }

    const [updated] = await db
      .update(projectTasks)
      .set(patch)
      .where(
        and(
          eq(projectTasks.id, taskId),
          eq(projectTasks.projectId, projectId),
          eq(projectTasks.userId, userId),
        ),
      )
      .returning();

    if (!updated) return null;

    const progressPercent = await recalculateProjectProgress(userId, projectId);

    await logActivity({
      userId,
      projectId,
      action: input.status === 'completed' ? 'completed_task' : 'updated_task',
      entityType: 'task',
      entityTitle: updated.title,
    });

    return { task: updated, progressPercent };
  } catch (error) {
    wrapDatabaseError('updateTaskForProject', error);
  }
}

export async function deleteTaskForProject(userId: number, projectId: number, taskId: number) {
  try {
    const [deleted] = await db
      .delete(projectTasks)
      .where(
        and(
          eq(projectTasks.id, taskId),
          eq(projectTasks.projectId, projectId),
          eq(projectTasks.userId, userId),
        ),
      )
      .returning({ id: projectTasks.id, title: projectTasks.title });

    if (!deleted) return null;

    const progressPercent = await recalculateProjectProgress(userId, projectId);

    await logActivity({
      userId,
      projectId,
      action: 'deleted_task',
      entityType: 'task',
      entityTitle: deleted.title,
    });

    return { id: deleted.id, deleted: true, progressPercent };
  } catch (error) {
    wrapDatabaseError('deleteTaskForProject', error);
  }
}

/* =========================== References =========================== */

export async function createReferenceForProject(
  userId: number,
  projectId: number,
  input: CreateReferenceInput,
) {
  try {
    const project = await verifyProjectOwnership(userId, projectId);
    if (!project) return null;

    const [created] = await db
      .insert(projectReferences)
      .values({
        projectId,
        userId,
        title: input.title,
        authors: emptyToNull(input.authors),
        year: input.year ?? null,
        venue: emptyToNull(input.venue),
        doi: emptyToNull(input.doi),
        url: emptyToNull(input.url),
        notes: emptyToNull(input.notes),
      })
      .returning();

    await db
      .update(researchProjects)
      .set({ updatedAt: new Date() })
      .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)));

    if (created) {
      await logActivity({
        userId,
        projectId,
        action: 'saved_reference',
        entityType: 'reference',
        entityTitle: created.title,
      });
    }

    return created;
  } catch (error) {
    wrapDatabaseError('createReferenceForProject', error);
  }
}

export async function deleteReferenceForProject(userId: number, projectId: number, refId: number) {
  try {
    const [deleted] = await db
      .delete(projectReferences)
      .where(
        and(
          eq(projectReferences.id, refId),
          eq(projectReferences.projectId, projectId),
          eq(projectReferences.userId, userId),
        ),
      )
      .returning({ id: projectReferences.id });

    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteReferenceForProject', error);
  }
}

/* =========================== Notes =========================== */

export async function createNoteForProject(
  userId: number,
  projectId: number,
  input: CreateNoteInput,
) {
  try {
    const project = await verifyProjectOwnership(userId, projectId);
    if (!project) return null;

    const [created] = await db
      .insert(projectNotes)
      .values({
        projectId,
        userId,
        title: input.title,
        content: input.content,
      })
      .returning();

    await db
      .update(researchProjects)
      .set({ updatedAt: new Date() })
      .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)));

    if (created) {
      await logActivity({
        userId,
        projectId,
        action: 'created_note',
        entityType: 'note',
        entityTitle: created.title,
      });
    }

    return created;
  } catch (error) {
    wrapDatabaseError('createNoteForProject', error);
  }
}

export async function updateNoteForProject(
  userId: number,
  projectId: number,
  noteId: number,
  input: UpdateNoteInput,
) {
  try {
    const patch: Partial<typeof projectNotes.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) patch.title = input.title;
    if (input.content !== undefined) patch.content = input.content;

    const [updated] = await db
      .update(projectNotes)
      .set(patch)
      .where(
        and(
          eq(projectNotes.id, noteId),
          eq(projectNotes.projectId, projectId),
          eq(projectNotes.userId, userId),
        ),
      )
      .returning();

    return updated ?? null;
  } catch (error) {
    wrapDatabaseError('updateNoteForProject', error);
  }
}

export async function deleteNoteForProject(userId: number, projectId: number, noteId: number) {
  try {
    const [deleted] = await db
      .delete(projectNotes)
      .where(
        and(
          eq(projectNotes.id, noteId),
          eq(projectNotes.projectId, projectId),
          eq(projectNotes.userId, userId),
        ),
      )
      .returning({ id: projectNotes.id });

    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteNoteForProject', error);
  }
}

/* =========================== Documents =========================== */

export async function createDocumentForProject(
  userId: number,
  projectId: number,
  input: CreateDocumentInput,
) {
  try {
    const project = await verifyProjectOwnership(userId, projectId);
    if (!project) return null;

    const [created] = await db
      .insert(projectDocuments)
      .values({
        projectId,
        userId,
        title: input.title,
        docType: input.docType,
        content: input.content,
      })
      .returning();

    await db
      .update(researchProjects)
      .set({ updatedAt: new Date() })
      .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)));

    if (created) {
      await logActivity({
        userId,
        projectId,
        action: 'created_document',
        entityType: 'document',
        entityTitle: created.title,
      });
    }

    return created;
  } catch (error) {
    wrapDatabaseError('createDocumentForProject', error);
  }
}

export async function updateDocumentForProject(
  userId: number,
  projectId: number,
  docId: number,
  input: UpdateDocumentInput,
) {
  try {
    const patch: Partial<typeof projectDocuments.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.title !== undefined) patch.title = input.title;
    if (input.docType !== undefined) patch.docType = input.docType;
    if (input.content !== undefined) patch.content = input.content;

    const [updated] = await db
      .update(projectDocuments)
      .set(patch)
      .where(
        and(
          eq(projectDocuments.id, docId),
          eq(projectDocuments.projectId, projectId),
          eq(projectDocuments.userId, userId),
        ),
      )
      .returning();

    return updated ?? null;
  } catch (error) {
    wrapDatabaseError('updateDocumentForProject', error);
  }
}

export async function listAllProjectDocumentsForUser(userId: number) {
  try {
    return await db
      .select({
        id: projectDocuments.id,
        projectId: projectDocuments.projectId,
        userId: projectDocuments.userId,
        title: projectDocuments.title,
        docType: projectDocuments.docType,
        content: projectDocuments.content,
        createdAt: projectDocuments.createdAt,
        updatedAt: projectDocuments.updatedAt,
        projectTitle: researchProjects.title,
      })
      .from(projectDocuments)
      .innerJoin(
        researchProjects,
        and(
          eq(projectDocuments.projectId, researchProjects.id),
          eq(researchProjects.userId, userId),
        ),
      )
      .where(eq(projectDocuments.userId, userId))
      .orderBy(desc(projectDocuments.updatedAt));
  } catch (error) {
    wrapDatabaseError('listAllProjectDocumentsForUser', error);
  }
}

export async function getProjectDocumentByIdForUser(
  userId: number,
  projectId: number,
  docId: number,
) {
  try {
    const [row] = await db
      .select({
        id: projectDocuments.id,
        projectId: projectDocuments.projectId,
        userId: projectDocuments.userId,
        title: projectDocuments.title,
        docType: projectDocuments.docType,
        content: projectDocuments.content,
        createdAt: projectDocuments.createdAt,
        updatedAt: projectDocuments.updatedAt,
        projectTitle: researchProjects.title,
      })
      .from(projectDocuments)
      .innerJoin(
        researchProjects,
        and(
          eq(projectDocuments.projectId, researchProjects.id),
          eq(researchProjects.userId, userId),
        ),
      )
      .where(
        and(
          eq(projectDocuments.id, docId),
          eq(projectDocuments.projectId, projectId),
          eq(projectDocuments.userId, userId),
        ),
      )
      .limit(1);

    return row ?? null;
  } catch (error) {
    wrapDatabaseError('getProjectDocumentByIdForUser', error);
  }
}

export async function deleteDocumentForProject(userId: number, projectId: number, docId: number) {
  try {
    const [deleted] = await db
      .delete(projectDocuments)
      .where(
        and(
          eq(projectDocuments.id, docId),
          eq(projectDocuments.projectId, projectId),
          eq(projectDocuments.userId, userId),
        ),
      )
      .returning({ id: projectDocuments.id });

    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteDocumentForProject', error);
  }
}

/* =========================== Dashboard Summary =========================== */

export async function getDashboardSummaryForUser(userId: number) {
  try {
    const [
      totalProjectsRows,
      activeProjectsRows,
      referencesRows,
      documentsRows,
      studioDocumentsRows,
      reviewsRows,
      workspaceReviewsRows,
      recentProjects,
      recentReferences,
      upcomingTasks,
      recentActivity,
    ] = await Promise.all([
      db
        .select({ value: count() })
        .from(researchProjects)
        .where(eq(researchProjects.userId, userId)),
      db
        .select({ value: count() })
        .from(researchProjects)
        .where(
          and(eq(researchProjects.userId, userId), eq(researchProjects.status, 'active')),
        ),
      db
        .select({ value: count() })
        .from(projectReferences)
        .where(eq(projectReferences.userId, userId)),
      db
        .select({ value: count() })
        .from(projectDocuments)
        .where(eq(projectDocuments.userId, userId)),
      db
        .select({ value: count() })
        .from(writingDocuments)
        .where(
          and(eq(writingDocuments.userId, userId), eq(writingDocuments.isArchived, false)),
        ),
      db
        .select({ value: count() })
        .from(researchProjects)
        .where(
          and(
            eq(researchProjects.userId, userId),
            ne(researchProjects.status, 'archived'),
            inArray(researchProjects.researchType, LITERATURE_REVIEW_TYPES),
          ),
        ),
      db
        .select({ value: count() })
        .from(literatureReviews)
        .where(
          and(
            eq(literatureReviews.userId, userId),
            ne(literatureReviews.status, 'completed'),
          ),
        ),
      db
        .select()
        .from(researchProjects)
        .where(eq(researchProjects.userId, userId))
        .orderBy(desc(researchProjects.updatedAt))
        .limit(6),
      db
        .select({
          id: projectReferences.id,
          projectId: projectReferences.projectId,
          userId: projectReferences.userId,
          title: projectReferences.title,
          authors: projectReferences.authors,
          year: projectReferences.year,
          venue: projectReferences.venue,
          doi: projectReferences.doi,
          url: projectReferences.url,
          notes: projectReferences.notes,
          createdAt: projectReferences.createdAt,
          projectTitle: researchProjects.title,
        })
        .from(projectReferences)
        .innerJoin(researchProjects, eq(projectReferences.projectId, researchProjects.id))
        .where(eq(projectReferences.userId, userId))
        .orderBy(desc(projectReferences.createdAt))
        .limit(5),
      db
        .select({
          id: projectTasks.id,
          projectId: projectTasks.projectId,
          userId: projectTasks.userId,
          title: projectTasks.title,
          description: projectTasks.description,
          priority: projectTasks.priority,
          status: projectTasks.status,
          dueDate: projectTasks.dueDate,
          completedAt: projectTasks.completedAt,
          createdAt: projectTasks.createdAt,
          updatedAt: projectTasks.updatedAt,
          projectTitle: researchProjects.title,
        })
        .from(projectTasks)
        .innerJoin(researchProjects, eq(projectTasks.projectId, researchProjects.id))
        .where(
          and(
            eq(projectTasks.userId, userId),
            ne(projectTasks.status, 'completed'),
          ),
        )
        .orderBy(sql`${projectTasks.dueDate} ASC NULLS LAST`, desc(projectTasks.createdAt))
        .limit(6),
      db
        .select()
        .from(activityLogs)
        .where(eq(activityLogs.userId, userId))
        .orderBy(desc(activityLogs.createdAt))
        .limit(10),
    ]);

    return {
      stats: {
        totalProjects: Number(totalProjectsRows[0]?.value ?? 0),
        activeProjects: Number(activeProjectsRows[0]?.value ?? 0),
        referencesSaved: Number(referencesRows[0]?.value ?? 0),
        documentsCreated:
          Number(documentsRows[0]?.value ?? 0) + Number(studioDocumentsRows[0]?.value ?? 0),
        activeLiteratureReviews:
          Number(reviewsRows[0]?.value ?? 0) + Number(workspaceReviewsRows[0]?.value ?? 0),
      },
      recentProjects,
      recentReferences,
      upcomingTasks,
      recentActivity,
    };
  } catch (error) {
    wrapDatabaseError('getDashboardSummaryForUser', error);
  }
}
