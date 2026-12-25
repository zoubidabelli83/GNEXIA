import { and, desc, eq, ilike } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureLibrary,
  projectReferences,
  researchProjects,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import {
  mapSourceTypeToReferenceType,
  normalizeDoiValue,
} from './referenceRepository.ts';
import type {
  SaveLiteratureInput,
  UpdateLiteratureInput,
} from '../../validation/schemas.ts';

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

async function verifyOwnedProject(userId: number, projectId: number) {
  const rows = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

async function syncArticleIntoProjectReferences(params: {
  userId: number;
  projectId: number;
  title: string;
  authors: string | null;
  year: number | null;
  venue: string | null;
  doi: string | null;
  url: string | null;
  notes: string | null;
}): Promise<boolean> {
  const existing = params.doi
    ? await db
        .select({ id: projectReferences.id })
        .from(projectReferences)
        .where(
          and(
            eq(projectReferences.userId, params.userId),
            eq(projectReferences.projectId, params.projectId),
            ilike(projectReferences.doi, params.doi),
          ),
        )
        .limit(1)
    : await db
        .select({ id: projectReferences.id })
        .from(projectReferences)
        .where(
          and(
            eq(projectReferences.userId, params.userId),
            eq(projectReferences.projectId, params.projectId),
            ilike(projectReferences.title, params.title),
          ),
        )
        .limit(1);

  if (existing.length > 0) {
    return false;
  }

  await db.insert(projectReferences).values({
    userId: params.userId,
    projectId: params.projectId,
    title: params.title.slice(0, 400),
    authors: params.authors ? params.authors.slice(0, 500) : null,
    year: params.year,
    venue: params.venue ? params.venue.slice(0, 240) : null,
    doi: params.doi ? params.doi.slice(0, 180) : null,
    url: params.url ? params.url.slice(0, 500) : null,
    notes: params.notes ? params.notes.slice(0, 2000) : null,
  });

  await db
    .update(researchProjects)
    .set({ updatedAt: new Date() })
    .where(
      and(eq(researchProjects.id, params.projectId), eq(researchProjects.userId, params.userId)),
    );

  try {
    await db.insert(activityLogs).values({
      userId: params.userId,
      projectId: params.projectId,
      action: 'saved_reference',
      entityType: 'reference',
      entityTitle: params.title.slice(0, 200),
    });
  } catch (err) {
    console.error('[literatureRepository] failed to log activity:', err);
  }

  return true;
}

export async function listLiteratureForUser(
  userId: number,
  filters: { readingListOnly?: boolean; projectId?: number } = {},
) {
  try {
    const conditions = [eq(literatureLibrary.userId, userId)];
    if (filters.readingListOnly) {
      conditions.push(eq(literatureLibrary.inReadingList, true));
    }
    if (typeof filters.projectId === 'number' && Number.isInteger(filters.projectId)) {
      conditions.push(eq(literatureLibrary.projectId, filters.projectId));
    }

    return await db
      .select({
        id: literatureLibrary.id,
        userId: literatureLibrary.userId,
        projectId: literatureLibrary.projectId,
        projectTitle: researchProjects.title,
        source: literatureLibrary.source,
        title: literatureLibrary.title,
        authors: literatureLibrary.authors,
        year: literatureLibrary.year,
        publicationDate: literatureLibrary.publicationDate,
        journal: literatureLibrary.journal,
        publisher: literatureLibrary.publisher,
        volume: literatureLibrary.volume,
        issue: literatureLibrary.issue,
        pages: literatureLibrary.pages,
        doi: literatureLibrary.doi,
        url: literatureLibrary.url,
        abstract: literatureLibrary.abstract,
        publicationType: literatureLibrary.publicationType,
        discipline: literatureLibrary.discipline,
        isOpenAccess: literatureLibrary.isOpenAccess,
        openAccessStatus: literatureLibrary.openAccessStatus,
        openAccessUrl: literatureLibrary.openAccessUrl,
        citationCount: literatureLibrary.citationCount,
        inReadingList: literatureLibrary.inReadingList,
        notes: literatureLibrary.notes,
        createdAt: literatureLibrary.createdAt,
        updatedAt: literatureLibrary.updatedAt,
      })
      .from(literatureLibrary)
      .leftJoin(researchProjects, eq(literatureLibrary.projectId, researchProjects.id))
      .where(and(...conditions))
      .orderBy(desc(literatureLibrary.updatedAt));
  } catch (error) {
    wrapDatabaseError('listLiteratureForUser', error);
  }
}

export async function saveLiteratureForUser(userId: number, input: SaveLiteratureInput) {
  try {
    const targetProjectId = input.projectId ?? null;
    if (targetProjectId !== null) {
      const owned = await verifyOwnedProject(userId, targetProjectId);
      if (!owned) {
        return { error: 'PROJECT_NOT_FOUND' as const };
      }
    }

    const cleanDoi = normalizeDoiValue(input.doi);
    // Reuse existing saved item if the same user already saved this DOI or exact title.
    const existingRows = cleanDoi
      ? await db
          .select()
          .from(literatureLibrary)
          .where(and(eq(literatureLibrary.userId, userId), eq(literatureLibrary.doi, cleanDoi)))
          .limit(1)
      : await db
          .select()
          .from(literatureLibrary)
          .where(
            and(
              eq(literatureLibrary.userId, userId),
              ilike(literatureLibrary.title, input.title.trim()),
            ),
          )
          .limit(1);

    let savedRecord;
    let alreadyExisted = false;

    if (existingRows[0]) {
      alreadyExisted = true;
      const existing = existingRows[0];
      const [updated] = await db
        .update(literatureLibrary)
        .set({
          inReadingList: input.inReadingList ? true : existing.inReadingList,
          notes: input.notes !== undefined ? emptyToNull(input.notes) : existing.notes,
          projectId: targetProjectId !== null ? targetProjectId : existing.projectId,
          updatedAt: new Date(),
        })
        .where(and(eq(literatureLibrary.id, existing.id), eq(literatureLibrary.userId, userId)))
        .returning();
      savedRecord = updated;
    } else {
      const [created] = await db
        .insert(literatureLibrary)
        .values({
          userId,
          projectId: targetProjectId,
          source: input.source,
          referenceType: mapSourceTypeToReferenceType(input.publicationType),
          title: input.title,
          authors: emptyToNull(input.authors),
          year: input.year ?? null,
          publicationDate: emptyToNull(input.publicationDate),
          journal: emptyToNull(input.journal),
          publisher: emptyToNull(input.publisher),
          volume: emptyToNull(input.volume),
          issue: emptyToNull(input.issue),
          pages: emptyToNull(input.pages),
          doi: cleanDoi,
          url: emptyToNull(input.url),
          abstract: emptyToNull(input.abstract),
          publicationType: emptyToNull(input.publicationType),
          discipline: emptyToNull(input.discipline),
          isOpenAccess: input.isOpenAccess ?? null,
          openAccessStatus: emptyToNull(input.openAccessStatus),
          openAccessUrl: emptyToNull(input.openAccessUrl),
          citationCount: input.citationCount ?? null,
          inReadingList: input.inReadingList,
          notes: emptyToNull(input.notes),
        })
        .returning();
      savedRecord = created;
    }

    let addedToProject = false;
    if (targetProjectId !== null && savedRecord) {
      addedToProject = await syncArticleIntoProjectReferences({
        userId,
        projectId: targetProjectId,
        title: savedRecord.title,
        authors: savedRecord.authors,
        year: savedRecord.year,
        venue: savedRecord.journal ?? savedRecord.publisher,
        doi: savedRecord.doi,
        url: savedRecord.url ?? (savedRecord.doi ? `https://doi.org/${savedRecord.doi}` : null),
        notes: savedRecord.notes,
      });
    }

    return { item: savedRecord, alreadyExisted, addedToProject };
  } catch (error) {
    wrapDatabaseError('saveLiteratureForUser', error);
  }
}

export async function updateLiteratureForUser(
  userId: number,
  itemId: number,
  input: UpdateLiteratureInput,
) {
  try {
    if (input.projectId !== undefined && input.projectId !== null) {
      const owned = await verifyOwnedProject(userId, input.projectId);
      if (!owned) return { error: 'PROJECT_NOT_FOUND' as const };
    }

    const patch: Partial<typeof literatureLibrary.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.inReadingList !== undefined) patch.inReadingList = input.inReadingList;
    if (input.notes !== undefined) patch.notes = emptyToNull(input.notes);
    if (input.projectId !== undefined) patch.projectId = input.projectId;

    const [updated] = await db
      .update(literatureLibrary)
      .set(patch)
      .where(and(eq(literatureLibrary.id, itemId), eq(literatureLibrary.userId, userId)))
      .returning();

    if (!updated) return null;
    return { item: updated };
  } catch (error) {
    wrapDatabaseError('updateLiteratureForUser', error);
  }
}

export async function addLibraryItemToProject(
  userId: number,
  itemId: number,
  projectId: number,
  notesOverride?: string | null,
) {
  try {
    const ownedProject = await verifyOwnedProject(userId, projectId);
    if (!ownedProject) return { error: 'PROJECT_NOT_FOUND' as const };

    const rows = await db
      .select()
      .from(literatureLibrary)
      .where(and(eq(literatureLibrary.id, itemId), eq(literatureLibrary.userId, userId)))
      .limit(1);

    const item = rows[0];
    if (!item) return { error: 'ITEM_NOT_FOUND' as const };

    await db
      .update(literatureLibrary)
      .set({ projectId, updatedAt: new Date() })
      .where(and(eq(literatureLibrary.id, itemId), eq(literatureLibrary.userId, userId)));

    const created = await syncArticleIntoProjectReferences({
      userId,
      projectId,
      title: item.title,
      authors: item.authors,
      year: item.year,
      venue: item.journal ?? item.publisher,
      doi: item.doi,
      url: item.url ?? (item.doi ? `https://doi.org/${item.doi}` : null),
      notes: notesOverride !== undefined ? emptyToNull(notesOverride) : item.notes,
    });

    return { itemId, projectId, projectTitle: ownedProject.title, created };
  } catch (error) {
    wrapDatabaseError('addLibraryItemToProject', error);
  }
}

export async function deleteLiteratureForUser(userId: number, itemId: number) {
  try {
    const [deleted] = await db
      .delete(literatureLibrary)
      .where(and(eq(literatureLibrary.id, itemId), eq(literatureLibrary.userId, userId)))
      .returning({ id: literatureLibrary.id });
    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteLiteratureForUser', error);
  }
}
