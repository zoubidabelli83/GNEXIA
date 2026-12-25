import { useEffect, useState, type FormEvent } from 'react';
import { Link2, Search, X } from 'lucide-react';
import { createManagedReferenceSchema } from '../../validation/schemas.ts';
import { authenticatedRequest, publicRequest } from '../../lib/apiClient.ts';
import { Button } from '../ui/Button.tsx';
import { Input, Textarea } from '../ui/Input.tsx';
import { Select } from '../ui/Select.tsx';
import { ErrorBanner } from '../ui/ErrorBanner.tsx';
import { REFERENCE_TYPE_LABELS, REFERENCE_TYPE_VALUES } from './referenceLabels.ts';
import type {
  ApiSuccessResponse,
  LiteratureSearchResponse,
  ManagedReference,
  ReferenceCollection,
  ReferenceTag,
  ReferenceType,
  ResearchProject,
  ScholarlyArticle,
} from '../../types/index.ts';

interface ReferenceFormModalProps {
  open: boolean;
  mode: 'create' | 'edit' | 'import_doi' | 'import_crossref';
  initialReference?: ManagedReference | null;
  projects: ResearchProject[];
  collections: ReferenceCollection[];
  tags: ReferenceTag[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}

export function ReferenceFormModal({
  open,
  mode,
  initialReference,
  projects,
  collections,
  tags,
  onClose,
  onSaved,
}: ReferenceFormModalProps) {
  const [tab, setTab] = useState<'manual' | 'doi' | 'crossref'>('manual');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Manual form fields
  const [referenceType, setReferenceType] = useState<ReferenceType>('journal_article');
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [year, setYear] = useState('');
  const [journal, setJournal] = useState('');
  const [publisher, setPublisher] = useState('');
  const [volume, setVolume] = useState('');
  const [issue, setIssue] = useState('');
  const [pages, setPages] = useState('');
  const [edition, setEdition] = useState('');
  const [isbn, setIsbn] = useState('');
  const [accessDate, setAccessDate] = useState('');
  const [doi, setDoi] = useState('');
  const [url, setUrl] = useState('');
  const [abstract, setAbstract] = useState('');
  const [notes, setNotes] = useState('');
  const [projectId, setProjectId] = useState('');
  const [selectedCollections, setSelectedCollections] = useState<number[]>([]);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [isRead, setIsRead] = useState(false);
  const [isImportant, setIsImportant] = useState(false);

  // Import by DOI state
  const [doiImportInput, setDoiImportInput] = useState('');

  // Crossref quick search import state
  const [crossrefQuery, setCrossrefQuery] = useState('');
  const [crossrefLoading, setCrossrefLoading] = useState(false);
  const [crossrefResults, setCrossrefResults] = useState<ScholarlyArticle[]>([]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setCrossrefResults([]);

    if (mode === 'edit' && initialReference) {
      setTab('manual');
      setReferenceType(initialReference.referenceType);
      setTitle(initialReference.title);
      setAuthors(initialReference.authors ?? '');
      setYear(initialReference.year ? String(initialReference.year) : '');
      setJournal(initialReference.journal ?? '');
      setPublisher(initialReference.publisher ?? '');
      setVolume(initialReference.volume ?? '');
      setIssue(initialReference.issue ?? '');
      setPages(initialReference.pages ?? '');
      setEdition(initialReference.edition ?? '');
      setIsbn(initialReference.isbn ?? '');
      setAccessDate(initialReference.accessDate ?? '');
      setDoi(initialReference.doi ?? '');
      setUrl(initialReference.url ?? '');
      setAbstract(initialReference.abstract ?? '');
      setNotes(initialReference.notes ?? '');
      setProjectId(initialReference.projectId ? String(initialReference.projectId) : '');
      setSelectedCollections(initialReference.collectionIds);
      setSelectedTags(initialReference.tags.map((t) => t.id));
      setIsRead(initialReference.isRead);
      setIsImportant(initialReference.isImportant);
    } else {
      setTab(mode === 'import_doi' ? 'doi' : mode === 'import_crossref' ? 'crossref' : 'manual');
      setReferenceType('journal_article');
      setTitle('');
      setAuthors('');
      setYear('');
      setJournal('');
      setPublisher('');
      setVolume('');
      setIssue('');
      setPages('');
      setEdition('');
      setIsbn('');
      setAccessDate('');
      setDoi('');
      setUrl('');
      setAbstract('');
      setNotes('');
      setProjectId('');
      setSelectedCollections([]);
      setSelectedTags([]);
      setIsRead(false);
      setIsImportant(false);
      setDoiImportInput('');
      setCrossrefQuery('');
    }
  }, [open, mode, initialReference]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const toggleId = (list: number[], id: number, setter: (next: number[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const candidate = {
      source: mode === 'edit' && initialReference ? initialReference.source : 'manual',
      referenceType,
      title,
      authors: authors.trim() || null,
      year: year.trim() ? Number(year) : null,
      journal: journal.trim() || null,
      publisher: publisher.trim() || null,
      volume: volume.trim() || null,
      issue: issue.trim() || null,
      pages: pages.trim() || null,
      edition: edition.trim() || null,
      isbn: isbn.trim() || null,
      accessDate: accessDate.trim() || null,
      doi: doi.trim() || null,
      url: url.trim() || null,
      abstract: abstract.trim() || null,
      notes: notes.trim() || null,
      isRead,
      isImportant,
      projectId: projectId ? Number(projectId) : null,
      collectionIds: selectedCollections,
      tagIds: selectedTags,
    };

    const parsed = createManagedReferenceSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issueItem of parsed.error.issues) {
        const key = String(issueItem.path[0] ?? '');
        if (key && !next[key]) next[key] = issueItem.message;
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'edit' && initialReference) {
        await authenticatedRequest(`/references/${initialReference.id}`, {
          method: 'PATCH',
          body: JSON.stringify(parsed.data),
        });
        await onSaved('Reference updated.');
      } else {
        await authenticatedRequest('/references', {
          method: 'POST',
          body: JSON.stringify(parsed.data),
        });
        await onSaved('Reference added to your library.');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save reference.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDoiImport = async (e: FormEvent) => {
    e.preventDefault();
    if (!doiImportInput.trim()) {
      setError('Please enter a DOI to import.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await authenticatedRequest('/references/import-doi', {
        method: 'POST',
        body: JSON.stringify({
          doi: doiImportInput.trim(),
          projectId: projectId ? Number(projectId) : null,
          collectionIds: selectedCollections,
        }),
      });
      await onSaved('DOI metadata imported into your reference library.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to import DOI.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCrossrefSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!crossrefQuery.trim()) return;
    setCrossrefLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        source: 'crossref',
        q: crossrefQuery.trim(),
        pageSize: '6',
      });
      const res = await publicRequest<ApiSuccessResponse<LiteratureSearchResponse>>(
        `/literature/search?${params.toString()}`,
      );
      setCrossrefResults(res.data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crossref search failed.');
    } finally {
      setCrossrefLoading(false);
    }
  };

  const handleImportCrossrefArticle = async (article: ScholarlyArticle) => {
    setSubmitting(true);
    setError(null);
    try {
      await authenticatedRequest('/references', {
        method: 'POST',
        body: JSON.stringify({
          source: 'crossref',
          referenceType: 'journal_article',
          title: article.title,
          authors: article.authors.length > 0 ? article.authors.join(', ') : null,
          year: article.year,
          publicationDate: article.publicationDate,
          journal: article.journal,
          publisher: article.publisher,
          volume: article.volume,
          issue: article.issue,
          pages: article.pages,
          doi: article.doi,
          url: article.url,
          abstract: article.abstract,
          discipline: article.discipline,
          isOpenAccess: article.isOpenAccess,
          openAccessStatus: article.openAccessStatus,
          openAccessUrl: article.openAccessUrl,
          projectId: projectId ? Number(projectId) : null,
          collectionIds: selectedCollections,
        }),
      });
      await onSaved('Imported Crossref record into your reference library.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to import Crossref record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1C30]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-lg border border-[#DCE3EC] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DCE3EC] shrink-0">
          <div>
            <h2 id="ref-modal-title" className="text-lg font-semibold text-[#10253F]">
              {mode === 'edit' ? 'Edit Reference' : 'Add or Import Reference'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Duplicate DOIs are blocked automatically to keep your library clean.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="p-1.5 text-[#64748B] hover:text-[#10253F] rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {mode !== 'edit' ? (
          <div className="flex items-center gap-1 px-6 border-b border-[#DCE3EC] bg-[#F5F7FA] shrink-0">
            {(
              [
                { id: 'manual', label: 'Manual Entry' },
                { id: 'doi', label: 'Import DOI' },
                { id: 'crossref', label: 'Import from Crossref' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError(null);
                }}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'border-[#18A6A6] text-[#10253F]'
                    : 'border-transparent text-[#64748B] hover:text-[#10253F]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        ) : null}

        <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
          {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

          {tab === 'doi' ? (
            <form id="doi-import-form" onSubmit={handleDoiImport} className="space-y-4">
              <Input
                label="DOI *"
                placeholder="10.1038/s41586-020-2649-2 or https://doi.org/..."
                value={doiImportInput}
                onChange={(e) => setDoiImportInput(e.target.value)}
                required
              />
              <Select
                label="Associate with Project (optional)"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                options={[
                  { value: '', label: 'None (library only)' },
                  ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                ]}
              />
              <p className="text-xs text-[#64748B]">
                Fetches verified bibliographic metadata from Crossref (with OpenAlex enrichment when available). Never fabricates missing details.
              </p>
            </form>
          ) : tab === 'crossref' ? (
            <div className="space-y-4">
              <form onSubmit={handleCrossrefSearch} className="flex flex-col sm:flex-row gap-2.5 sm:items-end">
                <div className="flex-1 min-w-0">
                  <Input
                    label="Search Crossref"
                    placeholder="Enter title, author, or keywords..."
                    value={crossrefQuery}
                    onChange={(e) => setCrossrefQuery(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" size="md" disabled={crossrefLoading}>
                  <Search className="w-4 h-4" aria-hidden="true" />
                  {crossrefLoading ? 'Searching...' : 'Search'}
                </Button>
              </form>

              <Select
                label="Associate imported item with Project (optional)"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                options={[
                  { value: '', label: 'None (library only)' },
                  ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                ]}
              />

              {crossrefResults.length > 0 ? (
                <ul className="divide-y divide-[#DCE3EC] rounded-md border border-[#DCE3EC]">
                  {crossrefResults.map((art) => (
                    <li
                      key={art.externalId}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[#10253F] leading-snug">
                          {art.title}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {art.authors.length > 0 ? art.authors.slice(0, 3).join(', ') : 'Authors n/a'}
                          {' · '}
                          <span className="font-mono tabular-nums">{art.year ?? 'n.d.'}</span>
                          {art.journal ? ` · ${art.journal}` : ''}
                        </p>
                        {art.doi ? (
                          <p className="font-mono text-[11px] text-[#64748B]">DOI: {art.doi}</p>
                        ) : null}
                      </div>
                      <Button
                        variant="accent"
                        size="sm"
                        disabled={submitting}
                        onClick={() => handleImportCrossrefArticle(art)}
                      >
                        Import
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <form id="manual-ref-form" onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Reference Type *"
                  value={referenceType}
                  onChange={(e) => setReferenceType(e.target.value as ReferenceType)}
                  options={REFERENCE_TYPE_VALUES.map((v) => ({
                    value: v,
                    label: REFERENCE_TYPE_LABELS[v],
                  }))}
                />
                <Select
                  label="Project (optional)"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  options={[
                    { value: '', label: 'None (library only)' },
                    ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                  ]}
                />
              </div>

              <Input
                label="Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={fieldErrors['title']}
                required
              />
              <Input
                label="Authors (comma-separated)"
                placeholder="e.g., Jane Doe, John Smith"
                value={authors}
                onChange={(e) => setAuthors(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Year"
                  type="number"
                  min={1500}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  error={fieldErrors['year']}
                />
                <Input
                  label="Journal / Venue"
                  value={journal}
                  onChange={(e) => setJournal(e.target.value)}
                />
                <Input
                  label="Publisher"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Input label="Volume" value={volume} onChange={(e) => setVolume(e.target.value)} />
                <Input label="Issue" value={issue} onChange={(e) => setIssue(e.target.value)} />
                <Input label="Pages" value={pages} onChange={(e) => setPages(e.target.value)} />
                <Input label="Edition" value={edition} onChange={(e) => setEdition(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="DOI" value={doi} onChange={(e) => setDoi(e.target.value)} />
                <Input label="ISBN" value={isbn} onChange={(e) => setIsbn(e.target.value)} />
                <Input
                  type="date"
                  label="Access Date"
                  value={accessDate}
                  onChange={(e) => setAccessDate(e.target.value)}
                />
              </div>
              <Input
                label="URL"
                type="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                error={fieldErrors['url']}
              />
              <Textarea
                label="Abstract"
                rows={2}
                value={abstract}
                onChange={(e) => setAbstract(e.target.value)}
              />
              <Textarea
                label="Personal Notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              <div className="flex flex-wrap items-center gap-6 pt-1 text-sm text-[#202B3C]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRead}
                    onChange={(e) => setIsRead(e.target.checked)}
                    className="rounded border-[#94A3B8] text-[#18A6A6]"
                  />
                  Mark as read
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isImportant}
                    onChange={(e) => setIsImportant(e.target.checked)}
                    className="rounded border-[#94A3B8] text-[#18A6A6]"
                  />
                  Mark as important
                </label>
              </div>

              {collections.length > 0 ? (
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs font-medium text-[#10253F]">Collections</p>
                  <div className="flex flex-wrap gap-3">
                    {collections.map((col) => (
                      <label key={col.id} className="flex items-center gap-1.5 text-xs text-[#4B5B70] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCollections.includes(col.id)}
                          onChange={() =>
                            toggleId(selectedCollections, col.id, setSelectedCollections)
                          }
                        />
                        {col.name}
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              {tags.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-medium text-[#10253F]">Tags</p>
                  <div className="flex flex-wrap gap-3">
                    {tags.map((tag) => (
                      <label key={tag.id} className="flex items-center gap-1.5 text-xs text-[#4B5B70] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedTags.includes(tag.id)}
                          onChange={() => toggleId(selectedTags, tag.id, setSelectedTags)}
                        />
                        #{tag.name}
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
            </form>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#DCE3EC] bg-[#F5F7FA] shrink-0 rounded-b-lg">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          {tab === 'doi' ? (
            <Button type="submit" form="doi-import-form" variant="primary" size="sm" disabled={submitting}>
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              {submitting ? 'Importing...' : 'Import DOI'}
            </Button>
          ) : tab === 'manual' ? (
            <Button type="submit" form="manual-ref-form" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Save Reference'}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
