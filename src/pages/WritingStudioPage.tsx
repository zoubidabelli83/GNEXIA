import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  BookMarked,
  Copy,
  Download,
  FileText,
  History,
  Languages,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { authFetch } from '../lib/firebase.ts';
import { clientEnv } from '../config/env.ts';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { DocumentCreateModal } from '../components/writing/DocumentCreateModal.tsx';
import {
  RichAcademicEditor,
  type RichAcademicEditorHandle,
} from '../components/writing/RichAcademicEditor.tsx';
import { WritingAiPanel } from '../components/writing/WritingAiPanel.tsx';
import { CitationDrawer } from '../components/writing/CitationDrawer.tsx';
import { VersionHistoryDrawer } from '../components/writing/VersionHistoryDrawer.tsx';
import {
  ACADEMIC_DOCUMENT_TYPES,
  DOC_TYPE_LABELS,
  STATUS_LABELS,
  WRITING_STATUS_VALUES,
} from '../components/writing/writingLabels.ts';
import {
  computeDocumentCounts,
  escapeHtml,
  extractCitedReferenceIds,
  textToSafeHtml,
} from '../utils/documentSanitizer.ts';
import { formatCitation, toCitableRecord } from '../utils/citations.ts';
import { buildReviewReportingMarkdown } from '../components/review/reviewLabels.ts';
import type {
  AcademicDocumentType,
  CitationStyle,
  LiteratureReview,
  LiteratureReviewDetail,
  ManagedReference,
  ResearchProject,
  SupportedLocale,
  WritingDocument,
  WritingDocumentStatus,
  WritingDocumentVersion,
} from '../types/index.ts';

type RightPanel = 'none' | 'ai' | 'citations' | 'history';

interface RecoverySnapshot {
  title: string;
  contentHtml: string;
  savedAt: string;
}

function recoveryKey(docId: number): string {
  return `gnx_writing_draft_${docId}`;
}

export function WritingStudioPage() {
  const { locale } = useI18n();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const requestedDocId = useMemo(() => {
    const raw = searchParams.get('doc');
    const parsed = raw ? Number.parseInt(raw, 10) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [searchParams]);
  const editorRef = useRef<RichAcademicEditorHandle | null>(null);

  const [documents, setDocuments] = useState<WritingDocument[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [reviews, setReviews] = useState<LiteratureReview[]>([]);
  const [references, setReferences] = useState<ManagedReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);

  const [activeDocId, setActiveDocId] = useState<number | null>(null);
  const [editorMountKey, setEditorMountKey] = useState(0);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<AcademicDocumentType>('research_article');
  const [status, setStatus] = useState<WritingDocumentStatus>('draft');
  const [projectId, setProjectId] = useState<number | null>(null);
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [citationStyle, setCitationStyle] = useState<CitationStyle>('apa');
  const [language, setLanguage] = useState<SupportedLocale>('en');
  const [contentHtml, setContentHtml] = useState('<p></p>');
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);

  const [rightPanel, setRightPanel] = useState<RightPanel>('ai');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'docx' | 'pdf' | null>(null);
  const [importingReview, setImportingReview] = useState(false);

  const [versions, setVersions] = useState<WritingDocumentVersion[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);

  const [recoveryCandidate, setRecoveryCandidate] = useState<RecoverySnapshot | null>(null);
  const [pendingDeleteDoc, setPendingDeleteDoc] = useState<WritingDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pendingReplaceAllText, setPendingReplaceAllText] = useState<string | null>(null);
  const [pendingRestoreVersion, setPendingRestoreVersion] =
    useState<WritingDocumentVersion | null>(null);
  const [restoring, setRestoring] = useState(false);

  const autosaveTimerRef = useRef<number | null>(null);

  const activeDoc = useMemo(
    () => documents.find((d) => d.id === activeDocId) ?? null,
    [documents, activeDocId],
  );

  const counts = useMemo(() => computeDocumentCounts(contentHtml), [contentHtml]);
  const citedIds = useMemo(() => extractCitedReferenceIds(contentHtml), [contentHtml]);

  const hydrateDocumentIntoEditor = useCallback((doc: WritingDocument, bumpKey = true) => {
    setActiveDocId(doc.id);
    setTitle(doc.title);
    setDocType(doc.docType);
    setStatus(doc.status);
    setProjectId(doc.projectId);
    setReviewId(doc.reviewId);
    setCitationStyle(doc.citationStyle);
    setLanguage(doc.language);
    setContentHtml(doc.contentHtml || '<p></p>');
    setDirty(false);
    setSaveState('saved');
    setLastSavedLabel(new Date(doc.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    if (bumpKey) {
      setEditorMountKey((k) => k + 1);
    }

    // Check for a newer local recovery snapshot
    try {
      const raw = localStorage.getItem(recoveryKey(doc.id));
      if (raw) {
        const snap = JSON.parse(raw) as RecoverySnapshot;
        const snapTime = new Date(snap.savedAt).getTime();
        const serverTime = new Date(doc.updatedAt).getTime();
        if (
          snap.contentHtml &&
          snap.contentHtml !== doc.contentHtml &&
          Number.isFinite(snapTime) &&
          snapTime > serverTime + 2000
        ) {
          setRecoveryCandidate(snap);
        } else {
          localStorage.removeItem(recoveryKey(doc.id));
          setRecoveryCandidate(null);
        }
      } else {
        setRecoveryCandidate(null);
      }
    } catch {
      setRecoveryCandidate(null);
    }
  }, []);

  const loadWorkspaceData = useCallback(
    async (includeArchivedFlag = showArchived) => {
      setLoading(true);
      setError(null);
      try {
        const [docsRes, projRes, revRes, refRes] = await Promise.all([
          authenticatedRequest<{ data: WritingDocument[] }>(
            `/writing/documents?includeArchived=${includeArchivedFlag ? 'true' : 'false'}`,
          ),
          authenticatedRequest<{ data: ResearchProject[] }>('/projects'),
          authenticatedRequest<{ data: LiteratureReview[] }>('/literature-reviews'),
          authenticatedRequest<{ data: ManagedReference[] }>('/references'),
        ]);
        const list = docsRes.data;
        setDocuments(list);
        setProjects(projRes.data);
        setReviews(revRes.data);
        setReferences(refRes.data);

        if (list.length > 0 && !activeDocId) {
          const requested = requestedDocId
            ? list.find((d) => d.id === requestedDocId)
            : undefined;
          hydrateDocumentIntoEditor(requested ?? list[0]!, true);
        } else if (list.length === 0) {
          setActiveDocId(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load Writing Studio data.');
      } finally {
        setLoading(false);
      }
    },
    [showArchived, activeDocId, hydrateDocumentIntoEditor],
  );

  useEffect(() => {
    void loadWorkspaceData(showArchived);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showArchived]);

  const loadVersions = useCallback(async (docId: number) => {
    setVersionsLoading(true);
    try {
      const res = await authenticatedRequest<{ data: WritingDocumentVersion[] }>(
        `/writing/documents/${docId}/versions`,
      );
      setVersions(res.data);
    } catch {
      setVersions([]);
    } finally {
      setVersionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (rightPanel === 'history' && activeDocId) {
      void loadVersions(activeDocId);
    }
  }, [rightPanel, activeDocId, loadVersions]);

  const persistDocument = useCallback(
    async (opts?: { isAutosave?: boolean; saveVersion?: boolean; versionLabel?: string }) => {
      if (!activeDocId) return;
      const htmlToSave = editorRef.current?.getHtml() ?? contentHtml;
      setSaveState('saving');
      try {
        const res = await authenticatedRequest<{ data: WritingDocument }>(
          `/writing/documents/${activeDocId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              title: title.trim() || 'Untitled Document',
              docType,
              status,
              projectId,
              reviewId,
              citationStyle,
              language,
              contentHtml: htmlToSave,
              isAutosave: Boolean(opts?.isAutosave),
              saveVersion: Boolean(opts?.saveVersion),
              versionLabel: opts?.versionLabel,
            }),
          },
        );
        const updated = res.data;
        setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        setDirty(false);
        setSaveState('saved');
        setLastSavedLabel(
          new Date(updated.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        );
        try {
          localStorage.removeItem(recoveryKey(activeDocId));
        } catch {
          // ignore storage quota
        }
        setRecoveryCandidate(null);
        if (!opts?.isAutosave) {
          showToast(opts?.saveVersion ? 'Document saved with version snapshot.' : 'Document saved.', 'success');
        }
        if (rightPanel === 'history' && opts?.saveVersion) {
          void loadVersions(activeDocId);
        }
      } catch (err) {
        setSaveState('error');
        if (!opts?.isAutosave) {
          setError(err instanceof Error ? err.message : 'Unable to save document.');
        }
      }
    },
    [
      activeDocId,
      contentHtml,
      title,
      docType,
      status,
      projectId,
      reviewId,
      citationStyle,
      language,
      rightPanel,
      loadVersions,
      showToast,
    ],
  );

  // Local recovery backup + debounced server autosave (3 seconds after edits)
  useEffect(() => {
    if (!dirty || !activeDocId) return;

    try {
      const snap: RecoverySnapshot = {
        title,
        contentHtml,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(recoveryKey(activeDocId), JSON.stringify(snap));
    } catch {
      // ignore storage errors
    }

    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      void persistDocument({ isAutosave: true });
    }, 3000);

    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [dirty, activeDocId, title, contentHtml, persistDocument]);

  const handleSelectDocument = (doc: WritingDocument) => {
    if (dirty && activeDocId && activeDocId !== doc.id) {
      void persistDocument({ isAutosave: true });
    }
    hydrateDocumentIntoEditor(doc, true);
  };

  const handleCreateDocument = async (values: {
    title: string;
    docType: AcademicDocumentType;
    projectId: number | null;
    reviewId: number | null;
    citationStyle: CitationStyle;
    language: SupportedLocale;
    contentHtml: string;
  }) => {
    setCreating(true);
    setError(null);
    try {
      const res = await authenticatedRequest<{ data: WritingDocument }>('/writing/documents', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      const created = res.data;
      setDocuments((prev) => [created, ...prev]);
      hydrateDocumentIntoEditor(created, true);
      setCreateOpen(false);
      showToast('Document created.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create document.');
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async () => {
    if (!activeDocId) return;
    try {
      const res = await authenticatedRequest<{ data: WritingDocument }>(
        `/writing/documents/${activeDocId}/duplicate`,
        { method: 'POST' },
      );
      setDocuments((prev) => [res.data, ...prev]);
      hydrateDocumentIntoEditor(res.data, true);
      showToast('Document duplicated.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to duplicate document.');
    }
  };

  const handleToggleArchive = async () => {
    if (!activeDoc) return;
    const nextArchived = !activeDoc.isArchived;
    try {
      const res = await authenticatedRequest<{ data: WritingDocument }>(
        `/writing/documents/${activeDoc.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isArchived: nextArchived }),
        },
      );
      if (nextArchived && !showArchived) {
        const remaining = documents.filter((d) => d.id !== activeDoc.id);
        setDocuments(remaining);
        if (remaining.length > 0) hydrateDocumentIntoEditor(remaining[0]!, true);
        else setActiveDocId(null);
      } else {
        setDocuments((prev) => prev.map((d) => (d.id === res.data.id ? res.data : d)));
        hydrateDocumentIntoEditor(res.data, false);
      }
      showToast(nextArchived ? 'Document archived.' : 'Document restored from archive.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update archive state.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteDoc) return;
    setDeleting(true);
    try {
      await authenticatedRequest(`/writing/documents/${pendingDeleteDoc.id}`, {
        method: 'DELETE',
      });
      try {
        localStorage.removeItem(recoveryKey(pendingDeleteDoc.id));
      } catch {
        // ignore
      }
      const remaining = documents.filter((d) => d.id !== pendingDeleteDoc.id);
      setDocuments(remaining);
      if (activeDocId === pendingDeleteDoc.id) {
        if (remaining.length > 0) hydrateDocumentIntoEditor(remaining[0]!, true);
        else setActiveDocId(null);
      }
      setPendingDeleteDoc(null);
      showToast('Document deleted.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete document.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateSnapshot = async (label: string) => {
    if (!activeDocId) return;
    setSavingSnapshot(true);
    try {
      if (dirty) {
        await persistDocument({ isAutosave: false, saveVersion: false });
      }
      await authenticatedRequest(`/writing/documents/${activeDocId}/versions`, {
        method: 'POST',
        body: JSON.stringify({ label }),
      });
      await loadVersions(activeDocId);
      showToast('Version snapshot saved.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save snapshot.');
    } finally {
      setSavingSnapshot(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!activeDocId || !pendingRestoreVersion) return;
    setRestoring(true);
    try {
      const res = await authenticatedRequest<{ data: WritingDocument }>(
        `/writing/documents/${activeDocId}/versions/${pendingRestoreVersion.id}/restore`,
        { method: 'POST' },
      );
      setDocuments((prev) => prev.map((d) => (d.id === res.data.id ? res.data : d)));
      hydrateDocumentIntoEditor(res.data, true);
      await loadVersions(activeDocId);
      setPendingRestoreVersion(null);
      showToast(`Restored version v${pendingRestoreVersion.versionNumber}.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore version.');
    } finally {
      setRestoring(false);
    }
  };

  const handleExport = async (format: 'docx' | 'pdf') => {
    if (!activeDocId) return;
    setExportingFormat(format);
    setError(null);
    try {
      if (dirty) {
        await persistDocument({ isAutosave: true });
      }
      const res = await authFetch(
        `${clientEnv.apiBaseUrl}/writing/documents/${activeDocId}/export?format=${format}`,
      );
      if (!res.ok) {
        throw new Error(`Export failed (${res.status}).`);
      }
      const blob = await res.blob();
      const disp = res.headers.get('content-disposition') ?? '';
      const nameMatch = /filename="([^"]+)"/.exec(disp);
      const filename = nameMatch?.[1] ?? `gnexia-document.${format}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`Exported ${format.toUpperCase()} document.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to export ${format.toUpperCase()}.`);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleInsertInTextCitation = (ref: ManagedReference, formattedInText: string) => {
    const html = `<span class="gnx-citation" data-ref-id="${ref.id}" data-citation-style="${citationStyle}">${escapeHtml(formattedInText)}</span> `;
    editorRef.current?.insertHtmlAtCursor(html);
    setDirty(true);
  };

  const handleInsertBibliography = (targetRefs?: ManagedReference[]) => {
    const list =
      targetRefs && targetRefs.length > 0
        ? targetRefs
        : citedIds.length > 0
          ? references.filter((r) => citedIds.includes(r.id))
          : references.slice(0, 20);

    if (list.length === 0) {
      showToast('Save references in Reference Manager before inserting a bibliography.', 'error');
      return;
    }

    const itemsHtml = list
      .map((r, idx) => {
        const entry = formatCitation(toCitableRecord(r), citationStyle);
        const prefix =
          citationStyle === 'ieee' ? `[${idx + 1}] ` : citationStyle === 'vancouver' ? `${idx + 1}. ` : '';
        return `<li><p>${escapeHtml(prefix + entry)}</p></li>`;
      })
      .join('');

    const blockHtml = `<div data-bibliography="true" class="gnx-bibliography"><h2>References (${citationStyle.toUpperCase()})</h2><ul>${itemsHtml}</ul></div><p></p>`;
    editorRef.current?.insertHtmlAtCursor(blockHtml);
    setDirty(true);
    showToast(`Inserted ${list.length} verified reference(s).`, 'success');
  };

  const handleImportFromReview = async () => {
    if (!reviewId) return;
    setImportingReview(true);
    setError(null);
    try {
      const res = await authenticatedRequest<{ data: LiteratureReviewDetail }>(
        `/literature-reviews/${reviewId}`,
      );
      const md = buildReviewReportingMarkdown(
        res.data.review,
        res.data.records,
        res.data.extractions,
        res.data.synthesis,
      );
      editorRef.current?.insertHtmlAtCursor(textToSafeHtml(md));
      setDirty(true);
      showToast('Imported literature review summary into document.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to import literature review.');
    } finally {
      setImportingReview(false);
    }
  };

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((d) => {
      if (typeFilter !== 'all' && d.docType !== typeFilter) return false;
      if (q && !d.title.toLowerCase().includes(q) && !d.contentText.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [documents, searchQuery, typeFilter]);

  const statusLine =
    saveState === 'saving'
      ? 'Saving...'
      : saveState === 'error'
        ? 'Save failed — retrying on next edit'
        : dirty
          ? 'Unsaved changes (autosaves shortly)'
          : lastSavedLabel
            ? `Saved at ${lastSavedLabel}`
            : 'All changes saved';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#DCE3EC] pb-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#10253F] tracking-tight">
            Academic Writing Studio
          </h1>
          <p className="text-sm text-[#4B5B70] mt-1">
            Draft, format, cite from your saved library, revise with AI assistance, and export to DOCX or PDF.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/writing-assistant"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75] whitespace-nowrap"
          >
            <Languages className="w-4 h-4 text-[#18A6A6]" />
            <span>Writing Assistant</span>
          </Link>
          <Link
            to="/manuscript-checker"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75] whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 text-[#244C75]" />
            <span>Check Manuscript</span>
          </Link>
          <Button onClick={() => setCreateOpen(true)} size="sm" className="whitespace-nowrap shrink-0">
            <Plus className="w-4 h-4 me-1.5" />
            New document
          </Button>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {loading ? (
        <div className="grid lg:grid-cols-[260px_1fr] gap-6">
          <Skeleton className="h-[460px] rounded-lg" />
          <Skeleton className="h-[540px] rounded-lg" />
        </div>
      ) : (
        <div
          className={`grid gap-6 items-start ${
            rightPanel === 'none'
              ? 'lg:grid-cols-[260px_1fr]'
              : 'lg:grid-cols-[240px_1fr_320px]'
          }`}
        >
          {/* Left Document List */}
          <section className="rounded-lg border border-[#DCE3EC] bg-white p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents..."
                className="w-full min-h-[36px] rounded-md border border-[#DCE3EC] bg-white ps-8 pe-2.5 py-1 text-xs text-[#202B3C] focus:outline-none focus:border-[#18A6A6]"
              />
            </div>

            <select
              aria-label="Filter by document type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full min-h-[34px] rounded-md border border-[#DCE3EC] bg-white px-2.5 py-1 text-xs text-[#334155] focus:outline-none focus:border-[#18A6A6]"
            >
              <option value="all">All document types</option>
              {ACADEMIC_DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {DOC_TYPE_LABELS[type][locale]}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-xs text-[#4B5B70] cursor-pointer px-0.5">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#10253F]"
              />
              <span>Show archived</span>
            </label>

            {filteredDocs.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <FileText className="w-6 h-6 text-[#94A3B8] mx-auto" />
                <p className="text-xs text-[#64748B]">No documents match this view.</p>
                <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
                  Create first draft
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-[#EDF1F6] max-h-[580px] overflow-y-auto">
                {filteredDocs.map((doc) => {
                  const selected = doc.id === activeDocId;
                  return (
                    <li key={doc.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectDocument(doc)}
                        className={`w-full text-start px-2.5 py-3 rounded-md transition-colors cursor-pointer ${
                          selected ? 'bg-[#EDF1F6]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <p className="text-sm font-medium text-[#10253F] truncate">{doc.title}</p>
                        <p className="text-xs text-[#64748B] mt-0.5 tabular-nums truncate">
                          {DOC_TYPE_LABELS[doc.docType][locale]} · {doc.wordCount} w
                          {doc.isArchived ? ' · Archived' : ''}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Center Editor Column */}
          <main className="space-y-4 min-w-0">
            {!activeDoc ? (
              <div className="rounded-lg border border-[#DCE3EC] bg-white p-12 text-center space-y-4">
                <FileText className="w-10 h-10 text-[#94A3B8] mx-auto" />
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-[#10253F]">Start your manuscript</h2>
                  <p className="text-sm text-[#4B5B70] max-w-md mx-auto">
                    Create a research proposal, thesis chapter, literature review, or article linked directly to your projects and reference library.
                  </p>
                </div>
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="w-4 h-4 me-1.5" />
                  Create document
                </Button>
              </div>
            ) : (
              <>
                {recoveryCandidate ? (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
                    <span>
                      Unsaved local draft found from{' '}
                      {new Date(recoveryCandidate.savedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      . Recover it into the editor?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setTitle(recoveryCandidate.title || title);
                          editorRef.current?.replaceAllWithHtml(recoveryCandidate.contentHtml);
                          setContentHtml(recoveryCandidate.contentHtml);
                          setDirty(true);
                          setRecoveryCandidate(null);
                          showToast('Recovered unsaved draft.', 'success');
                        }}
                      >
                        Recover draft
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (activeDocId) {
                            try {
                              localStorage.removeItem(recoveryKey(activeDocId));
                            } catch {
                              // ignore
                            }
                          }
                          setRecoveryCandidate(null);
                        }}
                      >
                        Discard
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* Title & Document Controls */}
                <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
                  <div className="flex flex-col xl:flex-row xl:items-center gap-3 justify-between">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setDirty(true);
                      }}
                      aria-label="Document title"
                      placeholder="Untitled Document"
                      className="flex-1 min-w-0 font-display text-xl font-semibold text-[#10253F] bg-transparent border-b border-transparent hover:border-[#DCE3EC] focus:border-[#18A6A6] focus:outline-none py-1"
                    />
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        onClick={() => void persistDocument({ isAutosave: false, saveVersion: true })}
                        disabled={saveState === 'saving'}
                      >
                        <Save className="w-3.5 h-3.5 me-1.5" />
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleExport('docx')}
                        disabled={exportingFormat !== null}
                      >
                        <Download className="w-3.5 h-3.5 me-1.5" />
                        {exportingFormat === 'docx' ? 'Exporting...' : 'DOCX'}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleExport('pdf')}
                        disabled={exportingFormat !== null}
                      >
                        <Download className="w-3.5 h-3.5 me-1.5" />
                        {exportingFormat === 'pdf' ? 'Exporting...' : 'PDF'}
                      </Button>
                    </div>
                  </div>

                  {/* Metadata selectors */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
                    <Select
                      label="Type"
                      value={docType}
                      onChange={(e) => {
                        setDocType(e.target.value as AcademicDocumentType);
                        setDirty(true);
                      }}
                      options={ACADEMIC_DOCUMENT_TYPES.map((type) => ({
                        value: type,
                        label: DOC_TYPE_LABELS[type][locale],
                      }))}
                    />
                    <Select
                      label="Status"
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value as WritingDocumentStatus);
                        setDirty(true);
                      }}
                      options={WRITING_STATUS_VALUES.map((st) => ({
                        value: st,
                        label: STATUS_LABELS[st][locale],
                      }))}
                    />
                    <Select
                      label="Language"
                      value={language}
                      onChange={(e) => {
                        setLanguage(e.target.value as SupportedLocale);
                        setDirty(true);
                      }}
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'fr', label: 'Français' },
                        { value: 'ar', label: 'العربية' },
                      ]}
                    />
                    <Select
                      label="Project"
                      value={projectId ? String(projectId) : ''}
                      onChange={(e) => {
                        setProjectId(e.target.value ? Number.parseInt(e.target.value, 10) : null);
                        setDirty(true);
                      }}
                      options={[
                        { value: '', label: 'None' },
                        ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                      ]}
                    />
                    <Select
                      label="Literature review"
                      value={reviewId ? String(reviewId) : ''}
                      onChange={(e) => {
                        setReviewId(e.target.value ? Number.parseInt(e.target.value, 10) : null);
                        setDirty(true);
                      }}
                      options={[
                        { value: '', label: 'None' },
                        ...reviews.map((r) => ({ value: String(r.id), label: r.title })),
                      ]}
                    />
                  </div>

                  {/* Action strip & stats */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EDF1F6] text-xs text-[#64748B]">
                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{counts.wordCount} words</span>
                      <span aria-hidden="true">·</span>
                      <span>{counts.charCount} characters</span>
                      <span aria-hidden="true">·</span>
                      <span>{citedIds.length} cited</span>
                      <span aria-hidden="true">·</span>
                      <span>{statusLine}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {reviewId ? (
                        <button
                          type="button"
                          onClick={() => void handleImportFromReview()}
                          disabled={importingReview}
                          className="px-2 py-1 rounded text-xs font-medium text-[#10253F] hover:bg-[#EDF1F6] cursor-pointer"
                        >
                          {importingReview ? 'Importing...' : 'Insert review summary'}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void handleDuplicate()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-[#334155] hover:bg-[#EDF1F6] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleArchive()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-[#334155] hover:bg-[#EDF1F6] cursor-pointer"
                      >
                        {activeDoc.isArchived ? (
                          <>
                            <ArchiveRestore className="w-3.5 h-3.5" />
                            Unarchive
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5" />
                            Archive
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteDoc(activeDoc)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right panel segmented tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#EDF1F6]">
                    <button
                      type="button"
                      onClick={() => setRightPanel(rightPanel === 'ai' ? 'none' : 'ai')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                        rightPanel === 'ai'
                          ? 'bg-white text-[#10253F] shadow-sm'
                          : 'text-[#4B5B70] hover:text-[#10253F]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#18A6A6]" />
                      AI Assistant
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightPanel(rightPanel === 'citations' ? 'none' : 'citations')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                        rightPanel === 'citations'
                          ? 'bg-white text-[#10253F] shadow-sm'
                          : 'text-[#4B5B70] hover:text-[#10253F]'
                      }`}
                    >
                      <BookMarked className="w-3.5 h-3.5 text-[#244C75]" />
                      Citations
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightPanel(rightPanel === 'history' ? 'none' : 'history')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                        rightPanel === 'history'
                          ? 'bg-white text-[#10253F] shadow-sm'
                          : 'text-[#4B5B70] hover:text-[#10253F]'
                      }`}
                    >
                      <History className="w-3.5 h-3.5 text-[#4B5B70]" />
                      Versions
                    </button>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Citations insert strictly from your saved library. AI output requires your review.
                  </p>
                </div>

                {/* Rich Academic Editor */}
                <RichAcademicEditor
                  ref={editorRef}
                  documentKey={editorMountKey}
                  initialHtml={contentHtml}
                  language={language}
                  onHtmlChange={(html) => {
                    setContentHtml(html);
                    setDirty(true);
                  }}
                  onOpenCitations={() => setRightPanel('citations')}
                  onInsertBibliography={() => handleInsertBibliography()}
                />
              </>
            )}
          </main>

          {/* Right Companion Panel */}
          {activeDoc && rightPanel === 'ai' ? (
            <WritingAiPanel
              open
              docType={docType}
              documentTitle={title}
              documentLanguage={language}
              getSelectedText={() => editorRef.current?.getSelectedText() ?? ''}
              getFullPlainText={() => editorRef.current?.getPlainText() ?? ''}
              onApplyInsertBelow={(text) => {
                editorRef.current?.insertHtmlAtCursor(textToSafeHtml(text));
                setDirty(true);
                showToast('Inserted suggestion into draft.', 'success');
              }}
              onApplyReplaceSelection={(text) => {
                editorRef.current?.replaceSelectionWithHtml(textToSafeHtml(text));
                setDirty(true);
                showToast('Replaced selected text with edited suggestion.', 'success');
              }}
              onApplyReplaceDocument={(text) => {
                setPendingReplaceAllText(text);
              }}
              onClose={() => setRightPanel('none')}
            />
          ) : null}

          {activeDoc && rightPanel === 'citations' ? (
            <CitationDrawer
              open
              references={references}
              citedReferenceIds={citedIds}
              citationStyle={citationStyle}
              onChangeStyle={(nextStyle) => {
                setCitationStyle(nextStyle);
                setDirty(true);
              }}
              onInsertInText={handleInsertInTextCitation}
              onInsertBibliography={(refs) => handleInsertBibliography(refs)}
              onClose={() => setRightPanel('none')}
            />
          ) : null}

          {activeDoc && rightPanel === 'history' ? (
            <VersionHistoryDrawer
              open
              versions={versions}
              loading={versionsLoading}
              savingSnapshot={savingSnapshot}
              onCreateSnapshot={handleCreateSnapshot}
              onRequestRestore={(ver) => setPendingRestoreVersion(ver)}
              onClose={() => setRightPanel('none')}
            />
          ) : null}
        </div>
      )}

      <DocumentCreateModal
        open={createOpen}
        locale={locale}
        projects={projects}
        reviews={reviews}
        submitting={creating}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateDocument}
      />

      <ConfirmDialog
        open={pendingDeleteDoc !== null}
        title="Delete document?"
        description={`"${pendingDeleteDoc?.title ?? ''}" and its version history will be permanently removed.`}
        confirmLabel="Delete document"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDeleteDoc(null)}
      />

      <ConfirmDialog
        open={pendingReplaceAllText !== null}
        title="Replace entire document?"
        description="This replaces all text in the editor with the edited AI suggestion. You can still undo or restore from Version History."
        confirmLabel="Replace document"
        variant="primary"
        onConfirm={() => {
          if (pendingReplaceAllText !== null) {
            editorRef.current?.replaceAllWithHtml(textToSafeHtml(pendingReplaceAllText));
            setDirty(true);
            showToast('Replaced document content.', 'success');
          }
          setPendingReplaceAllText(null);
        }}
        onCancel={() => setPendingReplaceAllText(null)}
      />

      <ConfirmDialog
        open={pendingRestoreVersion !== null}
        title="Restore this version?"
        description={`Restore v${pendingRestoreVersion?.versionNumber ?? ''} (${pendingRestoreVersion?.label ?? ''})? Your current draft will be backed up automatically before restoring.`}
        confirmLabel="Restore version"
        variant="primary"
        loading={restoring}
        onConfirm={() => void handleConfirmRestore()}
        onCancel={() => setPendingRestoreVersion(null)}
      />
    </div>
  );
}
