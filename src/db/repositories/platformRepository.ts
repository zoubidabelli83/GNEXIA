import { and, asc, count, desc, eq, gte, ilike, or, sql } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  academicTemplates,
  activityLogs,
  aiConversations,
  aiMessages,
  aiUsageLogs,
  announcements,
  auditLogs,
  errorLogs,
  faqItems,
  literatureLibrary,
  notifications,
  projectTasks,
  researchProjects,
  savedJournals,
  users,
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
  AcademicRole,
  NotificationType,
  SupportedLocale,
  UserRole,
} from '../../types/index.ts';

function safeInternalPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//') ? trimmed : null;
}

/* ==================== AI Conversations & Messages ==================== */

export async function listConversationsForUser(userId: number) {
  try {
    const rows = await db
      .select({
        id: aiConversations.id,
        userId: aiConversations.userId,
        projectId: aiConversations.projectId,
        projectTitle: researchProjects.title,
        title: aiConversations.title,
        discipline: aiConversations.discipline,
        language: aiConversations.language,
        createdAt: aiConversations.createdAt,
        updatedAt: aiConversations.updatedAt,
      })
      .from(aiConversations)
      .leftJoin(researchProjects, eq(aiConversations.projectId, researchProjects.id))
      .where(eq(aiConversations.userId, userId))
      .orderBy(desc(aiConversations.updatedAt));

    const counts = await db
      .select({
        conversationId: aiMessages.conversationId,
        value: count(),
      })
      .from(aiMessages)
      .where(eq(aiMessages.userId, userId))
      .groupBy(aiMessages.conversationId);

    const map = new Map(counts.map((c) => [c.conversationId, Number(c.value)]));
    return rows.map((r) => ({ ...r, messageCount: map.get(r.id) ?? 0 }));
  } catch (error) {
    wrapDatabaseError('listConversationsForUser', error);
  }
}

export async function getConversationById(id: number, userId: number) {
  try {
    const [conv] = await db
      .select({
        id: aiConversations.id,
        userId: aiConversations.userId,
        projectId: aiConversations.projectId,
        projectTitle: researchProjects.title,
        title: aiConversations.title,
        discipline: aiConversations.discipline,
        language: aiConversations.language,
        createdAt: aiConversations.createdAt,
        updatedAt: aiConversations.updatedAt,
      })
      .from(aiConversations)
      .leftJoin(researchProjects, eq(aiConversations.projectId, researchProjects.id))
      .where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId)))
      .limit(1);
    return conv ?? null;
  } catch (error) {
    wrapDatabaseError('getConversationById', error);
  }
}

export async function createConversationForUser(
  userId: number,
  input: {
    title: string;
    projectId?: number | null;
    discipline?: string | null;
    language: SupportedLocale;
  },
) {
  try {
    let validProjectId: number | null = null;
    let projectTitle: string | null = null;
    if (input.projectId) {
      const [proj] = await db
        .select({ id: researchProjects.id, title: researchProjects.title })
        .from(researchProjects)
        .where(and(eq(researchProjects.id, input.projectId), eq(researchProjects.userId, userId)))
        .limit(1);
      if (proj) {
        validProjectId = proj.id;
        projectTitle = proj.title;
      }
    }

    const [created] = await db
      .insert(aiConversations)
      .values({
        userId,
        projectId: validProjectId,
        title: input.title,
        discipline: input.discipline ?? null,
        language: input.language,
      })
      .returning();

    return { ...created, projectTitle, messageCount: 0 };
  } catch (error) {
    wrapDatabaseError('createConversationForUser', error);
  }
}

export async function updateConversationForUser(
  id: number,
  userId: number,
  input: {
    title?: string;
    projectId?: number | null;
    discipline?: string | null;
    language?: SupportedLocale;
  },
) {
  try {
    const existing = await getConversationById(id, userId);
    if (!existing) return null;

    let projectId = existing.projectId;
    if (input.projectId !== undefined) {
      if (input.projectId === null) {
        projectId = null;
      } else {
        const [proj] = await db
          .select({ id: researchProjects.id })
          .from(researchProjects)
          .where(and(eq(researchProjects.id, input.projectId), eq(researchProjects.userId, userId)))
          .limit(1);
        projectId = proj?.id ?? null;
      }
    }

    await db
      .update(aiConversations)
      .set({
        title: input.title ?? existing.title,
        projectId,
        discipline: input.discipline !== undefined ? input.discipline : existing.discipline,
        language: input.language ?? existing.language,
        updatedAt: new Date(),
      })
      .where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId)));

    return await getConversationById(id, userId);
  } catch (error) {
    wrapDatabaseError('updateConversationForUser', error);
  }
}

export async function deleteConversationForUser(id: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(aiConversations)
      .where(and(eq(aiConversations.id, id), eq(aiConversations.userId, userId)))
      .returning({ id: aiConversations.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteConversationForUser', error);
  }
}

export async function listMessagesForConversation(conversationId: number, userId: number) {
  try {
    const conv = await getConversationById(conversationId, userId);
    if (!conv) return null;

    return await db
      .select()
      .from(aiMessages)
      .where(and(eq(aiMessages.conversationId, conversationId), eq(aiMessages.userId, userId)))
      .orderBy(asc(aiMessages.createdAt));
  } catch (error) {
    wrapDatabaseError('listMessagesForConversation', error);
  }
}

export async function getProjectContextForAi(projectId: number | null, userId: number) {
  if (!projectId) {
    return { project: null, references: [] };
  }
  const [project] = await db
    .select({
      id: researchProjects.id,
      title: researchProjects.title,
      topic: researchProjects.topic,
      objectives: researchProjects.objectives,
      researchQuestions: researchProjects.researchQuestion,
    })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);

  if (!project) return { project: null, references: [] };

  const references = await db
    .select({
      title: literatureLibrary.title,
      authors: literatureLibrary.authors,
      year: literatureLibrary.year,
      doi: literatureLibrary.doi,
    })
    .from(literatureLibrary)
    .where(and(eq(literatureLibrary.userId, userId), eq(literatureLibrary.projectId, project.id)))
    .limit(15);

  return { project, references };
}

export async function insertConversationMessage(params: {
  conversationId: number;
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string | null;
}) {
  try {
    const [msg] = await db
      .insert(aiMessages)
      .values({
        conversationId: params.conversationId,
        userId: params.userId,
        role: params.role,
        content: params.content,
        modelUsed: params.modelUsed ?? null,
      })
      .returning();

    await db
      .update(aiConversations)
      .set({ updatedAt: new Date() })
      .where(
        and(eq(aiConversations.id, params.conversationId), eq(aiConversations.userId, params.userId)),
      );

    return msg;
  } catch (error) {
    wrapDatabaseError('insertConversationMessage', error);
  }
}

export async function toggleSaveAiMessage(messageId: number, userId: number, isSaved: boolean) {
  try {
    const [updated] = await db
      .update(aiMessages)
      .set({ isSaved })
      .where(and(eq(aiMessages.id, messageId), eq(aiMessages.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDatabaseError('toggleSaveAiMessage', error);
  }
}

export async function sendAiMessageToWritingStudio(
  messageId: number,
  userId: number,
  options: {
    mode: 'append' | 'create';
    targetDocumentId?: number | null;
    newDocumentTitle?: string;
  },
) {
  try {
    const [msg] = await db
      .select()
      .from(aiMessages)
      .where(and(eq(aiMessages.id, messageId), eq(aiMessages.userId, userId)))
      .limit(1);
    if (!msg) return null;

    const conv = await getConversationById(msg.conversationId, userId);
    const safeHtml = textToSafeHtml(msg.content);

    if (options.mode === 'create' || !options.targetDocumentId) {
      const created = await createWritingDocumentForUser(userId, {
        title: options.newDocumentTitle?.trim() || `AI Research Notes — ${conv?.title ?? 'Draft'}`,
        docType: 'research_report',
        status: 'draft',
        projectId: conv?.projectId ?? null,
        reviewId: null,
        contentHtml: safeHtml,
        citationStyle: 'apa',
        language: conv?.language ?? 'en',
      });

      await db
        .update(aiMessages)
        .set({ savedDocumentId: created.id, isSaved: true })
        .where(and(eq(aiMessages.id, messageId), eq(aiMessages.userId, userId)));

      return { documentId: created.id, documentTitle: created.title, mode: 'create' as const };
    }

    const [doc] = await db
      .select()
      .from(writingDocuments)
      .where(and(eq(writingDocuments.id, options.targetDocumentId), eq(writingDocuments.userId, userId)))
      .limit(1);
    if (!doc) return 'TARGET_NOT_FOUND' as const;

    const combined = sanitizeDocumentHtml(doc.contentHtml ? `${doc.contentHtml}\n${safeHtml}` : safeHtml);
    const { plainText, wordCount, charCount } = computeDocumentCounts(combined);
    const citedReferenceIds = extractCitedReferenceIds(combined);

    await db
      .update(writingDocuments)
      .set({
        contentHtml: combined,
        contentText: plainText,
        wordCount,
        charCount,
        citedReferenceIds,
        updatedAt: new Date(),
      })
      .where(and(eq(writingDocuments.id, doc.id), eq(writingDocuments.userId, userId)));

    await db
      .update(aiMessages)
      .set({ savedDocumentId: doc.id, isSaved: true })
      .where(and(eq(aiMessages.id, messageId), eq(aiMessages.userId, userId)));

    return { documentId: doc.id, documentTitle: doc.title, mode: 'append' as const };
  } catch (error) {
    wrapDatabaseError('sendAiMessageToWritingStudio', error);
  }
}

/* ==================== Notifications ==================== */

export async function createNotificationForUser(params: {
  userId: number;
  type: NotificationType;
  title: string;
  body: string;
  linkPath?: string | null;
}) {
  try {
    const [created] = await db
      .insert(notifications)
      .values({
        userId: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        linkPath: safeInternalPath(params.linkPath),
      })
      .returning();
    return created;
  } catch (error) {
    wrapDatabaseError('createNotificationForUser', error);
  }
}

export async function syncAndListNotifications(userId: number, filter?: { unreadOnly?: boolean; type?: string }) {
  try {
    // Surface real upcoming task reminders & account welcome if the user has zero notifications yet
    const existing = await db
      .select({ id: notifications.id, title: notifications.title, type: notifications.type })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .limit(100);

    const existingTitles = new Set(existing.map((n) => `${n.type}:${n.title}`));

    if (existing.length === 0) {
      await db.insert(notifications).values({
        userId,
        type: 'account',
        title: 'Welcome to GNEXIA',
        body: 'Your research workspace is ready. Start by creating a project, searching literature, or opening the AI Research Assistant.',
        linkPath: '/dashboard',
      });
    }

    const activeTasks = await db
      .select({
        id: projectTasks.id,
        title: projectTasks.title,
        dueDate: projectTasks.dueDate,
        projectId: projectTasks.projectId,
      })
      .from(projectTasks)
      .where(and(eq(projectTasks.userId, userId), eq(projectTasks.status, 'todo')))
      .limit(3);

    for (const t of activeTasks) {
      const remTitle = `Task reminder: ${t.title}`;
      if (!existingTitles.has(`task:${remTitle}`)) {
        await db.insert(notifications).values({
          userId,
          type: 'task',
          title: remTitle,
          body: t.dueDate
            ? `Scheduled task due ${new Date(t.dueDate).toISOString().slice(0, 10)}.`
            : 'Open task waiting in your research project.',
          linkPath: `/projects/${t.projectId}`,
        });
      }
    }

    const conditions = [eq(notifications.userId, userId)];
    if (filter?.unreadOnly) {
      conditions.push(eq(notifications.isRead, false));
    }
    if (filter?.type && filter.type !== 'all') {
      conditions.push(eq(notifications.type, filter.type as NotificationType));
    }

    const items = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(100);

    const [unreadRow] = await db
      .select({ total: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));

    return { items, unreadCount: Number(unreadRow?.total ?? 0) };
  } catch (error) {
    wrapDatabaseError('syncAndListNotifications', error);
  }
}

export async function markNotificationReadState(id: number, userId: number, isRead: boolean) {
  try {
    const [updated] = await db
      .update(notifications)
      .set({ isRead })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDatabaseError('markNotificationReadState', error);
  }
}

export async function markAllNotificationsRead(userId: number) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return true;
  } catch (error) {
    wrapDatabaseError('markAllNotificationsRead', error);
  }
}

export async function deleteNotificationForUser(id: number, userId: number) {
  try {
    const [deleted] = await db
      .delete(notifications)
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning({ id: notifications.id });
    return Boolean(deleted);
  } catch (error) {
    wrapDatabaseError('deleteNotificationForUser', error);
  }
}

/* ==================== Administration Repository ==================== */

export async function writeAuditLog(params: {
  actorUserId: number;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actorUserId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId ?? null,
      details: params.details ?? {},
    });
  } catch (err) {
    console.error('[Audit] Failed to record audit log:', err);
  }
}

export async function getAdminMetrics() {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [
      userCount,
      activeUserCount,
      projectCount,
      refCount,
      docCount,
      aiTotalCount,
      aiErrCount,
      recentActivityRows,
    ] = await Promise.all([
      db.select({ value: count() }).from(users),
      db
        .select({ value: count() })
        .from(users)
        .where(and(eq(users.accountStatus, 'active'), gte(users.updatedAt, thirtyDaysAgo))),
      db.select({ value: count() }).from(researchProjects),
      db.select({ value: count() }).from(literatureLibrary),
      db.select({ value: count() }).from(writingDocuments),
      db.select({ value: count() }).from(aiUsageLogs),
      db.select({ value: count() }).from(aiUsageLogs).where(eq(aiUsageLogs.status, 'error')),
      db
        .select({
          id: activityLogs.id,
          action: activityLogs.action,
          entityType: activityLogs.entityType,
          entityTitle: activityLogs.entityTitle,
          createdAt: activityLogs.createdAt,
          userEmail: users.email,
        })
        .from(activityLogs)
        .leftJoin(users, eq(activityLogs.userId, users.id))
        .orderBy(desc(activityLogs.createdAt))
        .limit(20),
    ]);

    return {
      totalUsers: Number(userCount[0]?.value ?? 0),
      activeUsers: Number(activeUserCount[0]?.value ?? 0),
      totalProjects: Number(projectCount[0]?.value ?? 0),
      totalReferences: Number(refCount[0]?.value ?? 0),
      totalDocuments: Number(docCount[0]?.value ?? 0),
      aiCallsTotal: Number(aiTotalCount[0]?.value ?? 0),
      aiCallsErrors: Number(aiErrCount[0]?.value ?? 0),
      recentActivity: recentActivityRows,
    };
  } catch (error) {
    wrapDatabaseError('getAdminMetrics', error);
  }
}

export async function listAdminUsers(filters?: { q?: string; role?: string; status?: string }) {
  try {
    const conditions = [];
    if (filters?.role && filters.role !== 'all') {
      conditions.push(eq(users.role, filters.role as UserRole));
    }
    if (filters?.status && filters.status !== 'all') {
      conditions.push(eq(users.accountStatus, filters.status as 'active' | 'suspended'));
    }
    if (filters?.q?.trim()) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push(or(ilike(users.email, pattern), ilike(users.displayName, pattern))!);
    }

    return await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        accountStatus: users.accountStatus,
        academicRole: users.academicRole as typeof users.academicRole,
        institutionName: users.institutionName,
        researchDiscipline: users.researchDiscipline,
        preferredLocale: users.preferredLocale,
        emailVerified: users.emailVerified,
        lastActiveAt: users.lastActiveAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(users.createdAt))
      .limit(200);
  } catch (error) {
    wrapDatabaseError('listAdminUsers', error);
  }
}

export async function updateAdminUser(
  targetUserId: number,
  actorUserId: number,
  input: { role?: UserRole; accountStatus?: 'active' | 'suspended' },
) {
  try {
    const [existing] = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);
    if (!existing) return null;

    // Guard: prevent administrator from suspending themselves accidentally
    if (targetUserId === actorUserId && input.accountStatus === 'suspended') {
      return 'CANNOT_SUSPEND_SELF' as const;
    }

    const [updated] = await db
      .update(users)
      .set({
        role: input.role ?? existing.role,
        accountStatus: input.accountStatus ?? existing.accountStatus,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetUserId))
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        accountStatus: users.accountStatus,
        academicRole: users.academicRole,
        institutionName: users.institutionName,
        researchDiscipline: users.researchDiscipline,
        preferredLocale: users.preferredLocale,
        emailVerified: users.emailVerified,
        lastActiveAt: users.lastActiveAt,
        createdAt: users.createdAt,
      });

    await writeAuditLog({
      actorUserId,
      action:
        input.accountStatus === 'suspended'
          ? 'suspend_user'
          : input.accountStatus === 'active'
            ? 'reactivate_user'
            : 'update_user_role',
      targetType: 'user',
      targetId: String(targetUserId),
      details: { previousRole: existing.role, nextRole: updated.role, status: updated.accountStatus },
    });

    if (input.accountStatus && input.accountStatus !== existing.accountStatus) {
      await createNotificationForUser({
        userId: targetUserId,
        type: 'account',
        title:
          input.accountStatus === 'suspended'
            ? 'Account status updated: suspended'
            : 'Account reactivated',
        body:
          input.accountStatus === 'suspended'
            ? 'Your account access has been temporarily suspended by an administrator.'
            : 'Your account has been reactivated. You now have full workspace access.',
        linkPath: '/settings',
      });
    }

    return updated;
  } catch (error) {
    wrapDatabaseError('updateAdminUser', error);
  }
}

export async function listAllTemplates() {
  return db.select().from(academicTemplates).orderBy(desc(academicTemplates.updatedAt));
}

export async function createTemplate(
  actorUserId: number,
  input: {
    title: string;
    category: string;
    description: string;
    contentTemplate: string;
    language: SupportedLocale;
    isActive: boolean;
  },
) {
  const [created] = await db
    .insert(academicTemplates)
    .values({ ...input, createdBy: actorUserId })
    .returning();
  await writeAuditLog({
    actorUserId,
    action: 'create_template',
    targetType: 'academic_template',
    targetId: String(created.id),
    details: { title: created.title },
  });
  return created;
}

export async function updateTemplate(
  id: number,
  actorUserId: number,
  input: Partial<{
    title: string;
    category: string;
    description: string;
    contentTemplate: string;
    language: SupportedLocale;
    isActive: boolean;
  }>,
) {
  const [updated] = await db
    .update(academicTemplates)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(academicTemplates.id, id))
    .returning();
  if (!updated) return null;
  await writeAuditLog({
    actorUserId,
    action: 'update_template',
    targetType: 'academic_template',
    targetId: String(id),
    details: { title: updated.title },
  });
  return updated;
}

export async function deleteTemplate(id: number, actorUserId: number) {
  const [deleted] = await db
    .delete(academicTemplates)
    .where(eq(academicTemplates.id, id))
    .returning({ id: academicTemplates.id });
  if (deleted) {
    await writeAuditLog({
      actorUserId,
      action: 'delete_template',
      targetType: 'academic_template',
      targetId: String(id),
    });
  }
  return Boolean(deleted);
}

export async function listAllFaqs() {
  return db.select().from(faqItems).orderBy(asc(faqItems.sortOrder), desc(faqItems.updatedAt));
}

export async function createFaq(
  actorUserId: number,
  input: {
    question: string;
    answer: string;
    language: SupportedLocale;
    sortOrder: number;
    isPublished: boolean;
  },
) {
  const [created] = await db
    .insert(faqItems)
    .values({ ...input, updatedBy: actorUserId })
    .returning();
  await writeAuditLog({
    actorUserId,
    action: 'create_faq',
    targetType: 'faq_item',
    targetId: String(created.id),
  });
  return created;
}

export async function updateFaq(
  id: number,
  actorUserId: number,
  input: Partial<{
    question: string;
    answer: string;
    language: SupportedLocale;
    sortOrder: number;
    isPublished: boolean;
  }>,
) {
  const [updated] = await db
    .update(faqItems)
    .set({ ...input, updatedBy: actorUserId, updatedAt: new Date() })
    .where(eq(faqItems.id, id))
    .returning();
  return updated ?? null;
}

export async function deleteFaq(id: number, actorUserId: number) {
  const [deleted] = await db.delete(faqItems).where(eq(faqItems.id, id)).returning({ id: faqItems.id });
  if (deleted) {
    await writeAuditLog({
      actorUserId,
      action: 'delete_faq',
      targetType: 'faq_item',
      targetId: String(id),
    });
  }
  return Boolean(deleted);
}

export async function listAllAnnouncements() {
  return db.select().from(announcements).orderBy(desc(announcements.createdAt));
}

export async function createAnnouncement(
  actorUserId: number,
  input: {
    title: string;
    body: string;
    severity: 'info' | 'warning' | 'release';
    isActive: boolean;
  },
) {
  const [created] = await db
    .insert(announcements)
    .values({ ...input, createdBy: actorUserId })
    .returning();
  await writeAuditLog({
    actorUserId,
    action: 'create_announcement',
    targetType: 'announcement',
    targetId: String(created.id),
    details: { title: created.title },
  });
  return created;
}

export async function deleteAnnouncement(id: number, actorUserId: number) {
  const [deleted] = await db
    .delete(announcements)
    .where(eq(announcements.id, id))
    .returning({ id: announcements.id });
  if (deleted) {
    await writeAuditLog({
      actorUserId,
      action: 'delete_announcement',
      targetType: 'announcement',
      targetId: String(id),
    });
  }
  return Boolean(deleted);
}

export async function listAdminJournals() {
  return db
    .select({
      id: savedJournals.id,
      title: savedJournals.title,
      publisher: savedJournals.publisher,
      issn: savedJournals.issn,
      verificationStatus: savedJournals.verificationStatus,
      ownerEmail: users.email,
      updatedAt: savedJournals.updatedAt,
    })
    .from(savedJournals)
    .leftJoin(users, eq(savedJournals.userId, users.id))
    .orderBy(desc(savedJournals.updatedAt))
    .limit(100);
}

export async function listSystemLogs() {
  const [usage, errors, audits, dbPing] = await Promise.all([
    db.select().from(aiUsageLogs).orderBy(desc(aiUsageLogs.createdAt)).limit(50),
    db.select().from(errorLogs).orderBy(desc(errorLogs.createdAt)).limit(50),
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        targetType: auditLogs.targetType,
        targetId: auditLogs.targetId,
        details: auditLogs.details,
        createdAt: auditLogs.createdAt,
        actorEmail: users.email,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(50),
    db.execute(sql`SELECT 1 AS ok, NOW() AS server_time`),
  ]);

  return {
    aiUsage: usage,
    errors,
    audits,
    databaseOk: Array.isArray(dbPing.rows) ? dbPing.rows.length > 0 : true,
  };
}

export type _UnusedAcademicRole = AcademicRole;
