import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  activityLogs,
  literatureLibrary,
  projectReferences,
  referenceCollectionItems,
  referenceCollections,
  referenceTagLinks,
  referenceTags,
  researchProjects,
} from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import type {
  CreateCollectionInput,
  CreateManagedReferenceInput,
  CreateTagInput,
  UpdateCollectionInput,
  UpdateManagedReferenceInput,
} from '../../validation/schemas.ts';
import type { DuplicateGroup, ManagedReference, ReferenceType } from '../../types/index.ts';

export type ReferenceSortOption =
  | 'updated_desc'
  | 'created_desc'
  | 'title_asc'
  | 'year_desc'
  | 'year_asc'
  | 'author_asc';

export interface ListReferencesFilters {
  search?: string;
  author?: string;
  year?: number;
  referenceType?: ReferenceType;
  projectId?: number;
  collectionId?: number;
  tagId?: number;
  isRead?: boolean;
  isImportant?: boolean;
  sort?: ReferenceSortOption;
}

export function normalizeDoiValue(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim()
    .toLowerCase();
  return cleaned.length > 0 ? cleaned : null;
}

export function mapSourceTypeToReferenceType(raw: string | null | undefined): ReferenceType {
  if (!raw) return 'journal_article';
  const lower = raw.toLowerCase();
  if (lower.includes('chapter')) return 'book_chapter';
  if (lower.includes('book') || lower.includes('monograph')) return 'book';
  if (lower.includes('proceeding') || lower.includes('conference')) return 'conference_paper';
  if (lower.includes('dissertation')) return 'dissertation';
  if (lower.includes('thesis')) return 'thesis';
  if (lower.includes('report')) return 'report';
  if (lower.includes('preprint') || lower.includes('posted-content')) return 'preprint';
  if (lower.includes('web') || lower.includes('dataset')) return 'website';
  if (lower.includes('article')) return 'journal_article';
  return 'other';
}

function emptyToNull(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

async function verifyOwnedProject(userId: number, projectId: number) {
  const rows = await db
    .select({ id: researchProjects.id, title: researchProjects.title })
    .from(researchProjects)
    .where(and(eq(researchProjects.id, projectId), eq(researchProjects.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

async function syncCollectionsForReference(
  userId: number,
  referenceId: number,
  collectionIds: number[],
): Promise<void> {
  await db
    .delete(referenceCollectionItems)
    .where(eq(referenceCollectionItems.referenceId, referenceId));

  if (collectionIds.length === 0) return;

  const owned = await db
    .select({ id: referenceCollections.id })
    .from(referenceCollections)
    .where(
      and(
        eq(referenceCollections.userId, userId),
        inArray(referenceCollections.id, collectionIds),
      ),
    );

  if (owned.length > 0) {
    await db
      .insert(referenceCollectionItems)
      .values(owned.map((c) => ({ collectionId: c.id, referenceId })))
      .onConflictDoNothing();
  }
}

async function syncTagsForReference(
  userId: number,
  referenceId: number,
  tagIds: number[],
): Promise<void> {
  await db.delete(referenceTagLinks).where(eq(referenceTagLinks.referenceId, referenceId));

  if (tagIds.length === 0) return;

  const owned = await db
    .select({ id: referenceTags.id })
    .from(referenceTags)
    .where(and(eq(referenceTags.userId, userId), inArray(referenceTags.id, tagIds)));

  if (owned.length > 0) {
    await db
      .insert(referenceTagLinks)
      .values(owned.map((t) => ({ tagId: t.id, referenceId })))
      .onConflictDoNothing();
  }
}

async function syncProjectReferenceRow(params: {
  userId: number;
  projectId: number;
  title: string;
  authors: string | null;
  year: number | null;
  venue: string | null;
  doi: string | null;
  url: string | null;
  notes: string | null;
}): Promise<void> {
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

  if (existing.length > 0) return;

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

  try {
    await db.insert(activityLogs).values({
      userId: params.userId,
      projectId: params.projectId,
      action: 'saved_reference',
      entityType: 'reference',
      entityTitle: params.title.slice(0, 200),
    });
  } catch {
    // Non-critical activity log
  }
}

async function hydrateReferences(
  rows: Array<{
    id: number;
    userId: number;
    projectId: number | null;
    projectTitle: string | null;
    source: ManagedReference['source'];
    referenceType: ReferenceType;
    title: string;
    authors: string | null;
    year: number | null;
    publicationDate: string | null;
    journal: string | null;
    publisher: string | null;
    volume: string | null;
    issue: string | null;
    pages: string | null;
    edition: string | null;
    isbn: string | null;
    accessDate: string | null;
    doi: string | null;
    url: string | null;
    abstract: string | null;
    publicationType: string | null;
    discipline: string | null;
    isOpenAccess: boolean | null;
    openAccessStatus: string | null;
    openAccessUrl: string | null;
    citationCount: number | null;
    inReadingList: boolean;
    isRead: boolean;
    isImportant: boolean;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>,
): Promise<ManagedReference[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const [collLinks, tagLinks] = await Promise.all([
    db
      .select({
        referenceId: referenceCollectionItems.referenceId,
        collectionId: referenceCollectionItems.collectionId,
      })
      .from(referenceCollectionItems)
      .where(inArray(referenceCollectionItems.referenceId, ids)),
    db
      .select({
        referenceId: referenceTagLinks.referenceId,
        tagId: referenceTags.id,
        tagName: referenceTags.name,
      })
      .from(referenceTagLinks)
      .innerJoin(referenceTags, eq(referenceTagLinks.tagId, referenceTags.id))
      .where(inArray(referenceTagLinks.referenceId, ids)),
  ]);

  const collMap = new Map<number, number[]>();
  for (const link of collLinks) {
    const arr = collMap.get(link.referenceId) ?? [];
    arr.push(link.collectionId);
    collMap.set(link.referenceId, arr);
  }

  const tagMap = new Map<number, Array<{ id: number; name: string }>>();
  for (const link of tagLinks) {
    const arr = tagMap.get(link.referenceId) ?? [];
    arr.push({ id: link.tagId, name: link.tagName });
    tagMap.set(link.referenceId, arr);
  }

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    collectionIds: collMap.get(r.id) ?? [],
    tags: tagMap.get(r.id) ?? [],
  }));
}

export async function listManagedReferencesForUser(
  userId: number,
  filters: ListReferencesFilters = {},
): Promise<ManagedReference[]> {
  try {
    const conditions = [eq(literatureLibrary.userId, userId)];

    if (filters.referenceType) {
      conditions.push(eq(literatureLibrary.referenceType, filters.referenceType));
    }
    if (typeof filters.year === 'number') {
      conditions.push(eq(literatureLibrary.year, filters.year));
    }
    if (typeof filters.projectId === 'number') {
      conditions.push(eq(literatureLibrary.projectId, filters.projectId));
    }
    if (typeof filters.isRead === 'boolean') {
      conditions.push(eq(literatureLibrary.isRead, filters.isRead));
    }
    if (typeof filters.isImportant === 'boolean') {
      conditions.push(eq(literatureLibrary.isImportant, filters.isImportant));
    }
    if (filters.author && filters.author.trim()) {
      conditions.push(ilike(literatureLibrary.authors, `%${escapeLike(filters.author.trim())}%`));
    }
    if (filters.search && filters.search.trim()) {
      const pattern = `%${escapeLike(filters.search.trim())}%`;
      const cond = or(
        ilike(literatureLibrary.title, pattern),
        ilike(literatureLibrary.authors, pattern),
        ilike(literatureLibrary.journal, pattern),
        ilike(literatureLibrary.doi, pattern),
        ilike(literatureLibrary.notes, pattern),
      );
      if (cond) conditions.push(cond);
    }

    if (typeof filters.collectionId === 'number') {
      const linked = await db
        .select({ referenceId: referenceCollectionItems.referenceId })
        .from(referenceCollectionItems)
        .innerJoin(
          referenceCollections,
          eq(referenceCollectionItems.collectionId, referenceCollections.id),
        )
        .where(
          and(
            eq(referenceCollections.userId, userId),
            eq(referenceCollectionItems.collectionId, filters.collectionId),
          ),
        );
      if (linked.length === 0) return [];
      conditions.push(inArray(literatureLibrary.id, linked.map((l) => l.referenceId)));
    }

    if (typeof filters.tagId === 'number') {
      const linked = await db
        .select({ referenceId: referenceTagLinks.referenceId })
        .from(referenceTagLinks)
        .innerJoin(referenceTags, eq(referenceTagLinks.tagId, referenceTags.id))
        .where(and(eq(referenceTags.userId, userId), eq(referenceTagLinks.tagId, filters.tagId)));
      if (linked.length === 0) return [];
      conditions.push(inArray(literatureLibrary.id, linked.map((l) => l.referenceId)));
    }

    let orderBy;
    switch (filters.sort) {
      case 'created_desc':
        orderBy = desc(literatureLibrary.createdAt);
        break;
      case 'title_asc':
        orderBy = asc(literatureLibrary.title);
        break;
      case 'year_desc':
        orderBy = desc(literatureLibrary.year);
        break;
      case 'year_asc':
        orderBy = asc(literatureLibrary.year);
        break;
      case 'author_asc':
        orderBy = asc(literatureLibrary.authors);
        break;
      case 'updated_desc':
      default:
        orderBy = desc(literatureLibrary.updatedAt);
        break;
    }

    const rows = await db
      .select({
        id: literatureLibrary.id,
        userId: literatureLibrary.userId,
        projectId: literatureLibrary.projectId,
        projectTitle: researchProjects.title,
        source: literatureLibrary.source,
        referenceType: literatureLibrary.referenceType,
        title: literatureLibrary.title,
        authors: literatureLibrary.authors,
        year: literatureLibrary.year,
        publicationDate: literatureLibrary.publicationDate,
        journal: literatureLibrary.journal,
        publisher: literatureLibrary.publisher,
        volume: literatureLibrary.volume,
        issue: literatureLibrary.issue,
        pages: literatureLibrary.pages,
        edition: literatureLibrary.edition,
        isbn: literatureLibrary.isbn,
        accessDate: literatureLibrary.accessDate,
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
        isRead: literatureLibrary.isRead,
        isImportant: literatureLibrary.isImportant,
        notes: literatureLibrary.notes,
        createdAt: literatureLibrary.createdAt,
        updatedAt: literatureLibrary.updatedAt,
      })
      .from(literatureLibrary)
      .leftJoin(researchProjects, eq(literatureLibrary.projectId, researchProjects.id))
      .where(and(...conditions))
      .orderBy(orderBy);

    return hydrateReferences(rows);
  } catch (error) {
    wrapDatabaseError('listManagedReferencesForUser', error);
  }
}

export async function createManagedReferenceForUser(
  userId: number,
  input: CreateManagedReferenceInput,
) {
  try {
    const cleanDoi = normalizeDoiValue(input.doi);
    if (cleanDoi) {
      const existing = await db
        .select({ id: literatureLibrary.id, title: literatureLibrary.title })
        .from(literatureLibrary)
        .where(and(eq(literatureLibrary.userId, userId), eq(literatureLibrary.doi, cleanDoi)))
        .limit(1);
      if (existing[0]) {
        return { error: 'DUPLICATE_DOI' as const, existing: existing[0] };
      }
    }

    const projectId = input.projectId ?? null;
    if (projectId !== null) {
      const owned = await verifyOwnedProject(userId, projectId);
      if (!owned) return { error: 'PROJECT_NOT_FOUND' as const };
    }

    const [created] = await db
      .insert(literatureLibrary)
      .values({
        userId,
        projectId,
        source: input.source,
        referenceType: input.referenceType,
        title: input.title,
        authors: emptyToNull(input.authors),
        year: input.year ?? null,
        publicationDate: emptyToNull(input.publicationDate),
        journal: emptyToNull(input.journal),
        publisher: emptyToNull(input.publisher),
        volume: emptyToNull(input.volume),
        issue: emptyToNull(input.issue),
        pages: emptyToNull(input.pages),
        edition: emptyToNull(input.edition),
        isbn: emptyToNull(input.isbn),
        accessDate: emptyToNull(input.accessDate),
        doi: cleanDoi,
        url: emptyToNull(input.url),
        abstract: emptyToNull(input.abstract),
        discipline: emptyToNull(input.discipline),
        isOpenAccess: input.isOpenAccess ?? null,
        openAccessStatus: emptyToNull(input.openAccessStatus),
        openAccessUrl: emptyToNull(input.openAccessUrl),
        inReadingList: input.inReadingList,
        isRead: input.isRead,
        isImportant: input.isImportant,
        notes: emptyToNull(input.notes),
      })
      .returning();

    if (created) {
      if (input.collectionIds) {
        await syncCollectionsForReference(userId, created.id, input.collectionIds);
      }
      if (input.tagIds) {
        await syncTagsForReference(userId, created.id, input.tagIds);
      }
      if (projectId !== null) {
        await syncProjectReferenceRow({
          userId,
          projectId,
          title: created.title,
          authors: created.authors,
          year: created.year,
          venue: created.journal ?? created.publisher,
          doi: created.doi,
          url: created.url ?? (created.doi ? `https://doi.org/${created.doi}` : null),
          notes: created.notes,
        });
      }
    }

    const hydrated = await listManagedReferencesForUser(userId);
    const matched = hydrated.find((item) => item.id === created?.id) ?? null;
    return { item: matched };
  } catch (error) {
    wrapDatabaseError('createManagedReferenceForUser', error);
  }
}

export async function updateManagedReferenceForUser(
  userId: number,
  referenceId: number,
  input: UpdateManagedReferenceInput,
) {
  try {
    const existingRows = await db
      .select()
      .from(literatureLibrary)
      .where(and(eq(literatureLibrary.id, referenceId), eq(literatureLibrary.userId, userId)))
      .limit(1);
    if (!existingRows[0]) return null;

    if (input.projectId !== undefined && input.projectId !== null) {
      const owned = await verifyOwnedProject(userId, input.projectId);
      if (!owned) return { error: 'PROJECT_NOT_FOUND' as const };
    }

    let nextDoi: string | null | undefined;
    if (input.doi !== undefined) {
      nextDoi = normalizeDoiValue(input.doi);
      if (nextDoi) {
        const dup = await db
          .select({ id: literatureLibrary.id, title: literatureLibrary.title })
          .from(literatureLibrary)
          .where(and(eq(literatureLibrary.userId, userId), eq(literatureLibrary.doi, nextDoi)))
          .limit(1);
        if (dup[0] && dup[0].id !== referenceId) {
          return { error: 'DUPLICATE_DOI' as const, existing: dup[0] };
        }
      }
    }

    const patch: Partial<typeof literatureLibrary.$inferInsert> = { updatedAt: new Date() };
    if (input.referenceType !== undefined) patch.referenceType = input.referenceType;
    if (input.title !== undefined) patch.title = input.title;
    if (input.authors !== undefined) patch.authors = emptyToNull(input.authors);
    if (input.year !== undefined) patch.year = input.year;
    if (input.publicationDate !== undefined) patch.publicationDate = emptyToNull(input.publicationDate);
    if (input.journal !== undefined) patch.journal = emptyToNull(input.journal);
    if (input.publisher !== undefined) patch.publisher = emptyToNull(input.publisher);
    if (input.volume !== undefined) patch.volume = emptyToNull(input.volume);
    if (input.issue !== undefined) patch.issue = emptyToNull(input.issue);
    if (input.pages !== undefined) patch.pages = emptyToNull(input.pages);
    if (input.edition !== undefined) patch.edition = emptyToNull(input.edition);
    if (input.isbn !== undefined) patch.isbn = emptyToNull(input.isbn);
    if (input.accessDate !== undefined) patch.accessDate = emptyToNull(input.accessDate);
    if (nextDoi !== undefined) patch.doi = nextDoi;
    if (input.url !== undefined) patch.url = emptyToNull(input.url);
    if (input.abstract !== undefined) patch.abstract = emptyToNull(input.abstract);
    if (input.discipline !== undefined) patch.discipline = emptyToNull(input.discipline);
    if (input.inReadingList !== undefined) patch.inReadingList = input.inReadingList;
    if (input.isRead !== undefined) patch.isRead = input.isRead;
    if (input.isImportant !== undefined) patch.isImportant = input.isImportant;
    if (input.notes !== undefined) patch.notes = emptyToNull(input.notes);
    if (input.projectId !== undefined) patch.projectId = input.projectId;

    const [updated] = await db
      .update(literatureLibrary)
      .set(patch)
      .where(and(eq(literatureLibrary.id, referenceId), eq(literatureLibrary.userId, userId)))
      .returning();

    if (input.collectionIds !== undefined) {
      await syncCollectionsForReference(userId, referenceId, input.collectionIds);
    }
    if (input.tagIds !== undefined) {
      await syncTagsForReference(userId, referenceId, input.tagIds);
    }
    if (input.projectId && updated) {
      await syncProjectReferenceRow({
        userId,
        projectId: input.projectId,
        title: updated.title,
        authors: updated.authors,
        year: updated.year,
        venue: updated.journal ?? updated.publisher,
        doi: updated.doi,
        url: updated.url ?? (updated.doi ? `https://doi.org/${updated.doi}` : null),
        notes: updated.notes,
      });
    }

    const hydrated = await listManagedReferencesForUser(userId);
    return { item: hydrated.find((item) => item.id === referenceId) ?? null };
  } catch (error) {
    wrapDatabaseError('updateManagedReferenceForUser', error);
  }
}

export async function deleteManagedReferenceForUser(userId: number, referenceId: number) {
  try {
    const [deleted] = await db
      .delete(literatureLibrary)
      .where(and(eq(literatureLibrary.id, referenceId), eq(literatureLibrary.userId, userId)))
      .returning({ id: literatureLibrary.id });
    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteManagedReferenceForUser', error);
  }
}

export async function findDuplicateReferencesForUser(userId: number): Promise<DuplicateGroup[]> {
  try {
    const all = await listManagedReferencesForUser(userId);
    const doiBuckets = new Map<string, ManagedReference[]>();
    const titleBuckets = new Map<string, ManagedReference[]>();

    for (const item of all) {
      if (item.doi) {
        const key = item.doi.trim().toLowerCase();
        const arr = doiBuckets.get(key) ?? [];
        arr.push(item);
        doiBuckets.set(key, arr);
      }

      const normTitle = item.title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (normTitle.length >= 6) {
        const key = `${normTitle}::${item.year ?? 'nd'}`;
        const arr = titleBuckets.get(key) ?? [];
        arr.push(item);
        titleBuckets.set(key, arr);
      }
    }

    const groups: DuplicateGroup[] = [];
    const seenPairs = new Set<string>();

    for (const [doiKey, items] of doiBuckets.entries()) {
      if (items.length > 1) {
        groups.push({ reason: 'doi', matchKey: doiKey, items });
        seenPairs.add(items.map((i) => i.id).sort().join(','));
      }
    }

    for (const [titleKey, items] of titleBuckets.entries()) {
      if (items.length > 1) {
        const sig = items.map((i) => i.id).sort().join(',');
        if (!seenPairs.has(sig)) {
          groups.push({
            reason: 'title_year',
            matchKey: titleKey.replace('::', ' · '),
            items,
          });
        }
      }
    }

    return groups;
  } catch (error) {
    wrapDatabaseError('findDuplicateReferencesForUser', error);
  }
}

/* ==================== Collections ==================== */

export async function listCollectionsForUser(userId: number) {
  try {
    const cols = await db
      .select()
      .from(referenceCollections)
      .where(eq(referenceCollections.userId, userId))
      .orderBy(asc(referenceCollections.name));

    if (cols.length === 0) return [];

    const counts = await db
      .select({
        collectionId: referenceCollectionItems.collectionId,
        value: count(),
      })
      .from(referenceCollectionItems)
      .where(inArray(referenceCollectionItems.collectionId, cols.map((c) => c.id)))
      .groupBy(referenceCollectionItems.collectionId);

    const countMap = new Map(counts.map((c) => [c.collectionId, Number(c.value)]));
    return cols.map((c) => ({
      ...c,
      itemCount: countMap.get(c.id) ?? 0,
    }));
  } catch (error) {
    wrapDatabaseError('listCollectionsForUser', error);
  }
}

export async function createCollectionForUser(userId: number, input: CreateCollectionInput) {
  try {
    const [created] = await db
      .insert(referenceCollections)
      .values({
        userId,
        name: input.name,
        description: emptyToNull(input.description),
      })
      .returning();
    return { ...created, itemCount: 0 };
  } catch (error) {
    wrapDatabaseError('createCollectionForUser', error);
  }
}

export async function updateCollectionForUser(
  userId: number,
  collectionId: number,
  input: UpdateCollectionInput,
) {
  try {
    const patch: Partial<typeof referenceCollections.$inferInsert> = { updatedAt: new Date() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = emptyToNull(input.description);

    const [updated] = await db
      .update(referenceCollections)
      .set(patch)
      .where(
        and(eq(referenceCollections.id, collectionId), eq(referenceCollections.userId, userId)),
      )
      .returning();
    return updated ?? null;
  } catch (error) {
    wrapDatabaseError('updateCollectionForUser', error);
  }
}

export async function deleteCollectionForUser(userId: number, collectionId: number) {
  try {
    const [deleted] = await db
      .delete(referenceCollections)
      .where(
        and(eq(referenceCollections.id, collectionId), eq(referenceCollections.userId, userId)),
      )
      .returning({ id: referenceCollections.id });
    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteCollectionForUser', error);
  }
}

/* ==================== Tags ==================== */

export async function listTagsForUser(userId: number) {
  try {
    const tags = await db
      .select()
      .from(referenceTags)
      .where(eq(referenceTags.userId, userId))
      .orderBy(asc(referenceTags.name));

    if (tags.length === 0) return [];

    const counts = await db
      .select({
        tagId: referenceTagLinks.tagId,
        value: count(),
      })
      .from(referenceTagLinks)
      .where(inArray(referenceTagLinks.tagId, tags.map((t) => t.id)))
      .groupBy(referenceTagLinks.tagId);

    const countMap = new Map(counts.map((c) => [c.tagId, Number(c.value)]));
    return tags.map((t) => ({
      ...t,
      itemCount: countMap.get(t.id) ?? 0,
    }));
  } catch (error) {
    wrapDatabaseError('listTagsForUser', error);
  }
}

export async function createTagForUser(userId: number, input: CreateTagInput) {
  try {
    const normalized = input.name.trim().toLowerCase();
    const existing = await db
      .select()
      .from(referenceTags)
      .where(and(eq(referenceTags.userId, userId), eq(referenceTags.name, normalized)))
      .limit(1);
    if (existing[0]) return { ...existing[0], itemCount: 0 };

    const [created] = await db
      .insert(referenceTags)
      .values({ userId, name: normalized })
      .returning();
    return { ...created, itemCount: 0 };
  } catch (error) {
    wrapDatabaseError('createTagForUser', error);
  }
}

export async function deleteTagForUser(userId: number, tagId: number) {
  try {
    const [deleted] = await db
      .delete(referenceTags)
      .where(and(eq(referenceTags.id, tagId), eq(referenceTags.userId, userId)))
      .returning({ id: referenceTags.id });
    return deleted ? { id: deleted.id, deleted: true } : null;
  } catch (error) {
    wrapDatabaseError('deleteTagForUser', error);
  }
}
