import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Link2,
  Pencil,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { ReferenceFormModal } from '../components/references/ReferenceFormModal.tsx';
import {
  CITATION_STYLE_OPTIONS,
  REFERENCE_TYPE_LABELS,
  REFERENCE_TYPE_VALUES,
} from '../components/references/referenceLabels.ts';
import {
  downloadTextFile,
  formatBatchBibtex,
  formatBatchCsv,
  formatBatchRis,
  formatCitation,
  formatInTextCitation,
  formatProjectBibliography,
  toCitableRecord,
} from '../utils/citations.ts';
import type {
  ApiSuccessResponse,
  CitationStyle,
  DuplicateGroup,
  ManagedReference,
  ReferenceCollection,
  ReferenceTag,
  ReferenceType,
  ResearchProject,
} from '../types/index.ts';

type SidebarFilter =
  | { kind: 'all' }
  | { kind: 'unread' }
  | { kind: 'read' }
  | { kind: 'important' }
  | { kind: 'duplicates' }
  | { kind: 'collection'; id: number }
  | { kind: 'tag'; id: number };

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ReferencesPage() {
  const { firebaseUser, profile } = useAuth();
  const { showToast } = useToast();

  const [citationStyle, setCitationStyle] = useState<CitationStyle>(
    profile?.defaultCitationStyle ?? 'apa',
  );
  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilter>({ kind: 'all' });

  const [references, setReferences] = useState<ManagedReference[]>([]);
  const [collections, setCollections] = useState<ReferenceCollection[]>([]);
  const [tags, setTags] = useState<ReferenceTag[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & search
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<ReferenceType | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState('updated_desc');

  // Inline create collection / tag
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newTagName, setNewTagName] = useState('');

  // Citation preview toggle per card
  const [expandedPreviewId, setExpandedPreviewId] = useState<number | null>(null);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'import_doi' | 'import_crossref'>(
    'create',
  );
  const [editingRef, setEditingRef] = useState<ManagedReference | null>(null);

  const [pendingDelete, setPendingDelete] = useState<
    | { kind: 'reference'; id: number; label: string }
    | { kind: 'collection'; id: number; label: string }
    | { kind: 'tag'; id: number; label: string }
    | null
  >(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (profile?.defaultCitationStyle) {
      setCitationStyle(profile.defaultCitationStyle);
    }
  }, [profile?.defaultCitationStyle]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const loadMetadata = useCallback(async () => {
    if (!firebaseUser) return;
    try {
      const [colRes, tagRes, projRes, dupRes] = await Promise.all([
        authenticatedRequest<ApiSuccessResponse<ReferenceCollection[]>>('/references/collections'),
        authenticatedRequest<ApiSuccessResponse<ReferenceTag[]>>('/references/tags'),
        authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects'),
        authenticatedRequest<ApiSuccessResponse<DuplicateGroup[]>>('/references/duplicates'),
      ]);
      setCollections(colRes.data);
      setTags(tagRes.data);
      setProjects(projRes.data);
      setDuplicates(dupRes.data);
    } catch {
      // Non-fatal metadata load
    }
  }, [firebaseUser]);

  const loadReferences = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (authorFilter.trim()) params.set('author', authorFilter.trim());
      if (yearFilter.trim()) params.set('year', yearFilter.trim());
      if (typeFilter !== 'all') params.set('referenceType', typeFilter);
      if (projectFilter !== 'all') params.set('projectId', projectFilter);
      if (sortBy) params.set('sort', sortBy);

      if (sidebarFilter.kind === 'read') params.set('isRead', 'true');
      if (sidebarFilter.kind === 'unread') params.set('isRead', 'false');
      if (sidebarFilter.kind === 'important') params.set('isImportant', 'true');
      if (sidebarFilter.kind === 'collection') {
        params.set('collectionId', String(sidebarFilter.id));
      }
      if (sidebarFilter.kind === 'tag') {
        params.set('tagId', String(sidebarFilter.id));
      }

      const res = await authenticatedRequest<ApiSuccessResponse<ManagedReference[]>>(
        `/references?${params.toString()}`,
      );
      setReferences(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load references.');
    } finally {
      setLoading(false);
    }
  }, [
    firebaseUser,
    debouncedSearch,
    authorFilter,
    yearFilter,
    typeFilter,
    projectFilter,
    sortBy,
    sidebarFilter,
  ]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadReferences();
  }, [loadReferences]);

  const refreshAll = async (toastMsg?: string) => {
    await Promise.all([loadReferences(), loadMetadata()]);
    if (toastMsg) showToast(toastMsg, 'success');
  };

  const handleToggleFlag = async (ref: ManagedReference, field: 'isRead' | 'isImportant') => {
    try {
      const nextVal = !ref[field];
      await authenticatedRequest(`/references/${ref.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: nextVal }),
      });
      setReferences((prev) =>
        prev.map((item) => (item.id === ref.id ? { ...item, [field]: nextVal } : item)),
      );
      showToast(
        field === 'isRead'
          ? nextVal
            ? 'Marked as read.'
            : 'Marked as unread.'
          : nextVal
            ? 'Marked as important.'
            : 'Removed important flag.',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update reference.', 'error');
    }
  };

  const handleCreateCollection = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    try {
      await authenticatedRequest('/references/collections', {
        method: 'POST',
        body: JSON.stringify({ name: newCollectionName.trim() }),
      });
      setNewCollectionName('');
      await loadMetadata();
      showToast('Collection created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create collection.', 'error');
    }
  };

  const handleCreateTag = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    try {
      await authenticatedRequest('/references/tags', {
        method: 'POST',
        body: JSON.stringify({ name: newTagName.trim() }),
      });
      setNewTagName('');
      await loadMetadata();
      showToast('Tag created.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create tag.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    try {
      if (pendingDelete.kind === 'reference') {
        await authenticatedRequest(`/references/${pendingDelete.id}`, { method: 'DELETE' });
        showToast('Reference deleted.', 'success');
      } else if (pendingDelete.kind === 'collection') {
        await authenticatedRequest(`/references/collections/${pendingDelete.id}`, {
          method: 'DELETE',
        });
        if (sidebarFilter.kind === 'collection' && sidebarFilter.id === pendingDelete.id) {
          setSidebarFilter({ kind: 'all' });
        }
        showToast('Collection deleted.', 'success');
      } else if (pendingDelete.kind === 'tag') {
        await authenticatedRequest(`/references/tags/${pendingDelete.id}`, { method: 'DELETE' });
        if (sidebarFilter.kind === 'tag' && sidebarFilter.id === pendingDelete.id) {
          setSidebarFilter({ kind: 'all' });
        }
        showToast('Tag deleted.', 'success');
      }
      setPendingDelete(null);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${label}.`, 'success');
    } catch {
      showToast('Unable to access clipboard.', 'error');
    }
  };

  const handleBatchExport = (format: 'bibtex' | 'ris' | 'csv' | 'bibliography') => {
    if (references.length === 0) {
      showToast('No references in the current view to export.', 'info');
      return;
    }
    const citables = references.map((r) => toCitableRecord(r));
    const selectedProjectTitle =
      projectFilter !== 'all'
        ? projects.find((p) => String(p.id) === projectFilter)?.title
        : undefined;
    const prefix = selectedProjectTitle
      ? selectedProjectTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32)
      : 'gnexia_references';

    if (format === 'bibtex') {
      downloadTextFile(`${prefix}.bib`, formatBatchBibtex(citables), 'application/x-bibtex');
      showToast(`Exported ${citables.length} references as BibTeX (.bib).`, 'success');
    } else if (format === 'ris') {
      downloadTextFile(
        `${prefix}.ris`,
        formatBatchRis(citables),
        'application/x-research-info-systems',
      );
      showToast(`Exported ${citables.length} references as RIS (.ris).`, 'success');
    } else if (format === 'csv') {
      downloadTextFile(`${prefix}.csv`, formatBatchCsv(citables), 'text/csv;charset=utf-8');
      showToast(`Exported ${citables.length} references as CSV (.csv).`, 'success');
    } else {
      downloadTextFile(
        `${prefix}_bibliography_${citationStyle}.txt`,
        formatProjectBibliography(citables, citationStyle, selectedProjectTitle),
        'text/plain;charset=utf-8',
      );
      showToast(`Exported bibliography (${citationStyle.toUpperCase()}).`, 'success');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#DCE3EC] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
            Reference Manager
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5B70] max-w-2xl">
            Organize citations, collections, tags, reading statuses, and duplicates. Export validated bibliographies without fabricated metadata.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingRef(null);
              setModalMode('create');
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Reference
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingRef(null);
              setModalMode('import_doi');
              setModalOpen(true);
            }}
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            Import DOI
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingRef(null);
              setModalMode('import_crossref');
              setModalOpen(true);
            }}
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            Import Crossref
          </Button>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Organization Rail */}
        <aside className="xl:col-span-3 space-y-5">
          <Card padding="md" surface="white" className="space-y-1">
            <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Library
            </p>
            {(
              [
                { kind: 'all', label: 'All References' },
                { kind: 'unread', label: 'Unread' },
                { kind: 'read', label: 'Read' },
                { kind: 'important', label: 'Important' },
              ] as const
            ).map((opt) => {
              const active = sidebarFilter.kind === opt.kind;
              return (
                <button
                  key={opt.kind}
                  type="button"
                  onClick={() => setSidebarFilter({ kind: opt.kind })}
                  className={`w-full text-start px-3 py-2 rounded-md text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#10253F] text-white font-medium'
                      : 'text-[#202B3C] hover:bg-[#F5F7FA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSidebarFilter({ kind: 'duplicates' })}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors cursor-pointer ${
                sidebarFilter.kind === 'duplicates'
                  ? 'bg-[#10253F] text-white font-medium'
                  : 'text-[#202B3C] hover:bg-[#F5F7FA]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                Possible Duplicates
              </span>
              <span className="font-mono text-xs tabular-nums opacity-80">
                {duplicates.length}
              </span>
            </button>
          </Card>

          {/* Collections */}
          <Card padding="md" surface="white" className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Collections
            </p>
            {collections.length === 0 ? (
              <p className="text-xs text-[#64748B]">No collections yet.</p>
            ) : (
              <ul className="space-y-1">
                {collections.map((col) => {
                  const active =
                    sidebarFilter.kind === 'collection' && sidebarFilter.id === col.id;
                  return (
                    <li key={col.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSidebarFilter({ kind: 'collection', id: col.id })}
                        className={`flex-1 min-w-0 flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#244C75] text-white font-medium'
                            : 'text-[#202B3C] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        <span className="truncate">{col.name}</span>
                        <span className="font-mono tabular-nums opacity-75 ms-2">
                          {col.itemCount ?? 0}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete collection ${col.name}`}
                        onClick={() =>
                          setPendingDelete({ kind: 'collection', id: col.id, label: col.name })
                        }
                        className="p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <form onSubmit={handleCreateCollection} className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                placeholder="New collection"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                className="flex-1 min-w-0 min-h-[32px] rounded-md border border-[#DCE3EC] px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
              />
              <Button type="submit" variant="secondary" size="sm">
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </form>
          </Card>

          {/* Tags */}
          <Card padding="md" surface="white" className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Tags</p>
            {tags.length === 0 ? (
              <p className="text-xs text-[#64748B]">No tags yet.</p>
            ) : (
              <ul className="space-y-1">
                {tags.map((tag) => {
                  const active = sidebarFilter.kind === 'tag' && sidebarFilter.id === tag.id;
                  return (
                    <li key={tag.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSidebarFilter({ kind: 'tag', id: tag.id })}
                        className={`flex-1 min-w-0 flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#18A6A6] text-white font-medium'
                            : 'text-[#202B3C] hover:bg-[#F5F7FA]'
                        }`}
                      >
                        <span className="truncate">#{tag.name}</span>
                        <span className="font-mono tabular-nums opacity-75 ms-2">
                          {tag.itemCount ?? 0}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete tag ${tag.name}`}
                        onClick={() =>
                          setPendingDelete({ kind: 'tag', id: tag.id, label: tag.name })
                        }
                        className="p-1 text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <form onSubmit={handleCreateTag} className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                placeholder="New tag"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                className="flex-1 min-w-0 min-h-[32px] rounded-md border border-[#DCE3EC] px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
              />
              <Button type="submit" variant="secondary" size="sm">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </form>
          </Card>
        </aside>

        {/* Main Content */}
        <section className="xl:col-span-9 space-y-4">
          {sidebarFilter.kind === 'duplicates' ? (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-[#10253F]">Possible Duplicates</h2>
              {duplicates.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
                  title="No possible duplicates detected"
                  description="All saved references have distinct DOIs and title/year combinations."
                />
              ) : (
                duplicates.map((group, idx) => (
                  <Card key={`${group.reason}-${idx}`} padding="md" surface="white" className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                      {group.reason === 'doi' ? 'Matching DOI' : 'Matching Title & Year'} ·{' '}
                      <span className="font-mono normal-case">{group.matchKey}</span>
                    </p>
                    <ul className="divide-y divide-[#EDF1F6]">
                      {group.items.map((item) => (
                        <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#10253F] truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {item.authors || 'Authors n/a'} · {item.year ?? 'n.d.'} ·{' '}
                              {item.source}
                            </p>
                          </div>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() =>
                              setPendingDelete({
                                kind: 'reference',
                                id: item.id,
                                label: item.title,
                              })
                            }
                          >
                            Remove
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </Card>
                ))
              )}
            </div>
          ) : (
            <>
              {/* Toolbar: Search, Filters, Citation Style & Export */}
              <Card padding="md" surface="white" className="space-y-3">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      className="w-4 h-4 text-[#64748B] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search titles, authors, journals, DOIs, or notes..."
                      className="w-full min-h-[38px] rounded-md border border-[#DCE3EC] ps-10 pe-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
                    />
                  </div>
                  <select
                    aria-label="Citation style"
                    value={citationStyle}
                    onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm font-medium text-[#10253F]"
                  >
                    {CITATION_STYLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    placeholder="Author filter"
                    value={authorFilter}
                    onChange={(e) => setAuthorFilter(e.target.value)}
                    className="min-h-[36px] rounded-md border border-[#DCE3EC] px-2.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1500}
                    max={2100}
                    placeholder="Year"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="min-h-[36px] rounded-md border border-[#DCE3EC] px-2.5 text-xs"
                  />
                  <select
                    aria-label="Filter by reference type"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as ReferenceType | 'all')}
                    className="min-h-[36px] rounded-md border border-[#DCE3EC] bg-white px-2.5 text-xs"
                  >
                    <option value="all">All types</option>
                    {REFERENCE_TYPE_VALUES.map((t) => (
                      <option key={t} value={t}>
                        {REFERENCE_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by project"
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(e.target.value)}
                    className="min-h-[36px] rounded-md border border-[#DCE3EC] bg-white px-2.5 text-xs"
                  >
                    <option value="all">All projects</option>
                    {projects.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort references"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="min-h-[36px] rounded-md border border-[#DCE3EC] bg-white px-2.5 text-xs"
                  >
                    <option value="updated_desc">Sort: Updated</option>
                    <option value="created_desc">Sort: Added</option>
                    <option value="title_asc">Sort: Title (A–Z)</option>
                    <option value="year_desc">Sort: Year (newest)</option>
                    <option value="year_asc">Sort: Year (oldest)</option>
                    <option value="author_asc">Sort: Author (A–Z)</option>
                  </select>
                </div>

                {/* Export Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EDF1F6] text-xs">
                  <span className="font-mono tabular-nums text-[#64748B]">
                    {references.length} reference{references.length === 1 ? '' : 's'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleBatchExport('bibtex')}
                      className="inline-flex items-center gap-1 text-[#244C75] font-medium hover:underline cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      BibTeX
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchExport('ris')}
                      className="inline-flex items-center gap-1 text-[#244C75] font-medium hover:underline cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      RIS
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchExport('csv')}
                      className="inline-flex items-center gap-1 text-[#244C75] font-medium hover:underline cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBatchExport('bibliography')}
                      className="inline-flex items-center gap-1 text-[#118282] font-medium hover:underline cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      {projectFilter !== 'all' ? 'Export Project Bibliography' : 'Export Bibliography'}
                    </button>
                  </div>
                </div>
              </Card>

              {/* References List */}
              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-32 w-full rounded-lg" />
                  ))}
                </div>
              ) : references.length === 0 ? (
                <EmptyState
                  icon={<FolderPlus className="w-5 h-5" aria-hidden="true" />}
                  title="No references match this view"
                  description="Add a reference manually, import by DOI or Crossref, or save papers from Literature Discovery."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setEditingRef(null);
                          setModalMode('create');
                          setModalOpen(true);
                        }}
                      >
                        Add Reference
                      </Button>
                      <Link to="/literature">
                        <Button variant="secondary" size="sm">
                          Discover Literature
                        </Button>
                      </Link>
                    </div>
                  }
                />
              ) : (
                <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                  {references.map((ref, index) => {
                    const citable = toCitableRecord(ref);
                    const inText = formatInTextCitation(citable, citationStyle, index + 1);
                    const bibEntry = formatCitation(citable, citationStyle);
                    const safeUrl = isSafeHttpUrl(ref.url) ? ref.url : null;
                    const previewOpen = expandedPreviewId === ref.id;

                    return (
                      <article key={ref.id} className="p-5 space-y-2.5">
                        <div className="flex items-start gap-3">
                          <div className="flex flex-col items-center gap-2 pt-0.5 shrink-0">
                            <button
                              type="button"
                              aria-label={ref.isRead ? 'Mark as unread' : 'Mark as read'}
                              title={ref.isRead ? 'Read' : 'Unread'}
                              onClick={() => handleToggleFlag(ref, 'isRead')}
                              className={`cursor-pointer ${
                                ref.isRead
                                  ? 'text-[#18A6A6]'
                                  : 'text-[#94A3B8] hover:text-[#18A6A6]'
                              }`}
                            >
                              {ref.isRead ? (
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <Circle className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              aria-label={
                                ref.isImportant ? 'Remove important mark' : 'Mark as important'
                              }
                              title={ref.isImportant ? 'Important' : 'Mark important'}
                              onClick={() => handleToggleFlag(ref, 'isImportant')}
                              className={`cursor-pointer ${
                                ref.isImportant
                                  ? 'text-[#D97706]'
                                  : 'text-[#94A3B8] hover:text-[#D97706]'
                              }`}
                            >
                              <Star
                                className="w-4 h-4"
                                fill={ref.isImportant ? 'currentColor' : 'none'}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <h2 className="text-base font-semibold text-[#10253F] leading-snug">
                              {ref.title}
                            </h2>
                            <p className="text-xs text-[#4B5B70]">
                              {ref.authors || 'Authors not provided'}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{ref.year ?? 'n.d.'}</span>
                              {ref.journal ? ` · ${ref.journal}` : ref.publisher ? ` · ${ref.publisher}` : ''}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{REFERENCE_TYPE_LABELS[ref.referenceType]}</span>
                            </p>
                            <p className="text-xs text-[#64748B]">
                              DOI:{' '}
                              {ref.doi ? (
                                <span className="font-mono text-[#202B3C]">{ref.doi}</span>
                              ) : (
                                'Not available'
                              )}
                              {ref.projectId && ref.projectTitle ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <Link
                                    to={`/projects/${ref.projectId}`}
                                    className="font-medium text-[#244C75] hover:underline"
                                  >
                                    {ref.projectTitle}
                                  </Link>
                                </>
                              ) : null}
                              {ref.tags.length > 0 ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{ref.tags.map((t) => `#${t.name}`).join(' ')}</span>
                                </>
                              ) : null}
                            </p>
                            {ref.notes ? (
                              <p className="text-xs text-[#4B5B70] bg-[#F5F7FA] rounded px-3 py-2 mt-1">
                                {ref.notes}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label="Edit reference"
                              onClick={() => {
                                setEditingRef(ref);
                                setModalMode('edit');
                                setModalOpen(true);
                              }}
                              className="p-1.5 text-[#64748B] hover:text-[#10253F] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete reference"
                              onClick={() =>
                                setPendingDelete({
                                  kind: 'reference',
                                  id: ref.id,
                                  label: ref.title,
                                })
                              }
                              className="p-1.5 text-[#B91C1C] hover:text-[#991B1B] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {previewOpen ? (
                          <div className="ms-7 rounded-md border border-[#DCE3EC] bg-[#F5F7FA] p-3 space-y-2 text-xs">
                            <div>
                              <span className="font-semibold text-[#244C75]">
                                In-text ({citationStyle.toUpperCase()}):{' '}
                              </span>
                              <span className="font-mono text-[#10253F] select-all">{inText}</span>
                            </div>
                            <p className="text-[#202B3C] leading-relaxed select-all">{bibEntry}</p>
                          </div>
                        ) : null}

                        <div className="ms-7 flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => setExpandedPreviewId(previewOpen ? null : ref.id)}
                            className="text-[#10253F] hover:underline cursor-pointer"
                          >
                            {previewOpen ? 'Hide citation preview' : 'Preview citation'}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(inText, `in-text citation ${inText}`)}
                            className="inline-flex items-center gap-1 text-[#244C75] hover:underline cursor-pointer"
                          >
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Copy in-text
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(bibEntry, `${citationStyle.toUpperCase()} bibliography entry`)
                            }
                            className="inline-flex items-center gap-1 text-[#118282] hover:underline cursor-pointer"
                          >
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Copy {citationStyle.toUpperCase()}
                          </button>
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#4B5B70] hover:text-[#10253F] hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              Source
                            </a>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <ReferenceFormModal
        open={modalOpen}
        mode={modalMode}
        initialReference={editingRef}
        projects={projects}
        collections={collections}
        tags={tags}
        onClose={() => setModalOpen(false)}
        onSaved={(msg) => refreshAll(msg)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete ${pendingDelete?.kind ?? 'item'}?`}
        description={`Are you sure you want to delete "${pendingDelete?.label ?? ''}"?`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleteBusy) setPendingDelete(null);
        }}
      />
    </div>
  );
}
