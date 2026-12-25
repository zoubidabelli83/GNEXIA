import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CopyCheck,
  Download,
  FileText,
  Library,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { ReviewFormModal, type ReviewFormValues } from '../components/review/ReviewFormModal.tsx';
import { SearchStrategyBuilder } from '../components/review/SearchStrategyBuilder.tsx';
import { PrismaDiagram } from '../components/review/PrismaDiagram.tsx';
import {
  buildReviewReportingMarkdown,
  DECISION_LABELS,
  DEFAULT_EXTRACTION_FIELDS,
  exportReviewRecordsCsv,
  REVIEW_STATUS_LABELS,
  REVIEW_TYPE_LABELS,
  SCREENING_STAGE_LABELS,
  SCREENING_STAGE_VALUES,
  SYNTHESIS_CATEGORY_LABELS,
  SYNTHESIS_CATEGORY_VALUES,
} from '../components/review/reviewLabels.ts';
import {
  computePrismaStats,
  type SearchQueryClause,
} from '../utils/prismaCalculator.ts';
import { downloadTextFile } from '../utils/citations.ts';
import type {
  ApiSuccessResponse,
  LiteratureReview,
  LiteratureReviewDetail,
  ManagedReference,
  ResearchProject,
  ReviewExtraction,
  ReviewRecord,
  ReviewSearchLog,
  ReviewSynthesisItem,
  ScreeningDecision,
  ScreeningStage,
  SynthesisCategory,
} from '../types/index.ts';

type WorkspaceTab = 'overview' | 'search' | 'screening' | 'extraction' | 'synthesis' | 'prisma';

export function LiteratureReviewPage() {
  const { locale } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState<LiteratureReview[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [references, setReferences] = useState<ManagedReference[]>([]);
  const [selectedReviewId, setSelectedReviewId] = useState<number | null>(null);
  const [detail, setDetail] = useState<LiteratureReviewDetail | null>(null);
  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Review create/edit modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<LiteratureReview | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [deleteReviewTarget, setDeleteReviewTarget] = useState<LiteratureReview | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Search log saving
  const [savingSearchLog, setSavingSearchLog] = useState(false);

  // Screening state
  const [screeningView, setScreeningView] = useState<ScreeningStage>('retrieved');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importSelectedIds, setImportSelectedIds] = useState<number[]>([]);
  const [importBusy, setImportBusy] = useState(false);
  const [manualRecOpen, setManualRecOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthors, setManualAuthors] = useState('');
  const [manualYear, setManualYear] = useState('');
  const [manualJournal, setManualJournal] = useState('');
  const [manualDoi, setManualDoi] = useState('');
  const [manualAbstract, setManualAbstract] = useState('');
  const [manualDb, setManualDb] = useState('manual');
  const [manualSaving, setManualSaving] = useState(false);
  const [dedupBusy, setDedupBusy] = useState(false);
  const [aiBusyRecordId, setAiBusyRecordId] = useState<number | null>(null);
  const [reasonDrafts, setReasonDrafts] = useState<Record<number, string>>({});

  // Extraction state
  const [activeExtractRecordId, setActiveExtractRecordId] = useState<number | null>(null);
  const [extractForm, setExtractForm] = useState<Record<string, string>>({});
  const [extractCustom, setExtractCustom] = useState<Record<string, string>>({});
  const [extractSaving, setExtractSaving] = useState(false);
  const [newCustomLabel, setNewCustomLabel] = useState('');

  // Synthesis state
  const [synCategory, setSynCategory] = useState<SynthesisCategory>('theme');
  const [synParentId, setSynParentId] = useState('');
  const [synTitle, setSynTitle] = useState('');
  const [synDesc, setSynDesc] = useState('');
  const [synLinkedIds, setSynLinkedIds] = useState<number[]>([]);
  const [synSaving, setSynSaving] = useState(false);
  const [sendingDoc, setSendingDoc] = useState(false);

  const loadBaseData = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const [revRes, projRes, refRes] = await Promise.all([
        authenticatedRequest<ApiSuccessResponse<LiteratureReview[]>>('/literature-reviews'),
        authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects'),
        authenticatedRequest<ApiSuccessResponse<ManagedReference[]>>('/references'),
      ]);
      setReviews(revRes.data);
      setProjects(projRes.data);
      setReferences(refRes.data);
      if (revRes.data.length > 0) {
        setSelectedReviewId((prev) =>
          prev && revRes.data.some((r) => r.id === prev) ? prev : revRes.data[0].id,
        );
      } else {
        setSelectedReviewId(null);
        setDetail(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load literature reviews.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadDetail = useCallback(async (reviewId: number) => {
    setLoadingDetail(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<LiteratureReviewDetail>>(
        `/literature-reviews/${reviewId}`,
      );
      setDetail(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load review details.');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (selectedReviewId) {
      void loadDetail(selectedReviewId);
    }
  }, [selectedReviewId, loadDetail]);

  const prismaStats = useMemo(
    () => computePrismaStats(detail?.records ?? []),
    [detail?.records],
  );

  const includedStudies = useMemo(
    () => (detail?.records ?? []).filter((r) => !r.isDuplicate && r.currentStage === 'included'),
    [detail?.records],
  );

  const stageCounts = useMemo(() => {
    const map: Record<ScreeningStage, number> = {
      retrieved: 0,
      duplicate: 0,
      title: 0,
      abstract: 0,
      full_text: 0,
      included: 0,
      excluded: 0,
    };
    for (const r of detail?.records ?? []) {
      map[r.currentStage] = (map[r.currentStage] ?? 0) + 1;
    }
    return map;
  }, [detail?.records]);

  const visibleScreeningRecords = useMemo(() => {
    const all = detail?.records ?? [];
    if (screeningView === 'retrieved') return all;
    return all.filter((r) => r.currentStage === screeningView);
  }, [detail?.records, screeningView]);

  useEffect(() => {
    if (includedStudies.length > 0 && !includedStudies.some((s) => s.id === activeExtractRecordId)) {
      setActiveExtractRecordId(includedStudies[0].id);
    } else if (includedStudies.length === 0) {
      setActiveExtractRecordId(null);
    }
  }, [includedStudies, activeExtractRecordId]);

  useEffect(() => {
    if (!activeExtractRecordId || !detail) {
      setExtractForm({});
      setExtractCustom({});
      return;
    }
    const rec = detail.records.find((r) => r.id === activeExtractRecordId);
    const ext = detail.extractions.find((e) => e.recordId === activeExtractRecordId);
    setExtractForm({
      author: ext?.author ?? rec?.authors ?? '',
      year: ext?.year ?? (rec?.year ? String(rec.year) : ''),
      country: ext?.country ?? '',
      studyDesign: ext?.studyDesign ?? '',
      objectives: ext?.objectives ?? '',
      sample: ext?.sample ?? '',
      population: ext?.population ?? '',
      methods: ext?.methods ?? '',
      variables: ext?.variables ?? '',
      findings: ext?.findings ?? '',
      limitations: ext?.limitations ?? '',
      conclusions: ext?.conclusions ?? '',
    });
    setExtractCustom(ext?.customFields ?? {});
  }, [activeExtractRecordId, detail]);

  const handleSaveReviewModal = async (values: ReviewFormValues) => {
    setSavingReview(true);
    try {
      const payload = {
        ...values,
        scope: values.scope || null,
        dateRangeStart: values.dateRangeStart || null,
        dateRangeEnd: values.dateRangeEnd || null,
        keywords: values.keywords || null,
        searchStrategy: values.searchStrategy || null,
        inclusionCriteria: values.inclusionCriteria || null,
        exclusionCriteria: values.exclusionCriteria || null,
      };
      if (editingReview) {
        const res = await authenticatedRequest<ApiSuccessResponse<LiteratureReview>>(
          `/literature-reviews/${editingReview.id}`,
          { method: 'PATCH', body: JSON.stringify(payload) },
        );
        setReviews((prev) => prev.map((r) => (r.id === res.data.id ? { ...r, ...res.data } : r)));
        setDetail((prev) => (prev ? { ...prev, review: { ...prev.review, ...res.data } } : prev));
        showToast('Literature review updated.', 'success');
      } else {
        const res = await authenticatedRequest<ApiSuccessResponse<LiteratureReview>>(
          '/literature-reviews',
          { method: 'POST', body: JSON.stringify(payload) },
        );
        setReviews((prev) => [res.data, ...prev]);
        setSelectedReviewId(res.data.id);
        setTab('overview');
        showToast('Literature review created.', 'success');
      }
      setReviewModalOpen(false);
      setEditingReview(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save literature review.', 'error');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!deleteReviewTarget) return;
    setDeleteBusy(true);
    try {
      await authenticatedRequest(`/literature-reviews/${deleteReviewTarget.id}`, { method: 'DELETE' });
      const next = reviews.filter((r) => r.id !== deleteReviewTarget.id);
      setReviews(next);
      if (selectedReviewId === deleteReviewTarget.id) {
        setSelectedReviewId(next[0]?.id ?? null);
        if (!next[0]) setDetail(null);
      }
      showToast('Literature review deleted.', 'success');
      setDeleteReviewTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete review.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleSaveSearchLog = async (payload: {
    databaseName: string;
    queryString: string;
    clauses: SearchQueryClause[];
    searchDate: string;
    recordsFound: number;
    notes: string;
  }) => {
    if (!detail) return;
    setSavingSearchLog(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ReviewSearchLog>>(
        `/literature-reviews/${detail.review.id}/searches`,
        {
          method: 'POST',
          body: JSON.stringify({ ...payload, notes: payload.notes || null }),
        },
      );
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              review: { ...prev.review, searchStrategy: payload.queryString },
              searchLogs: [res.data, ...prev.searchLogs],
            }
          : prev,
      );
      showToast('Search query saved to history.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save search log.', 'error');
    } finally {
      setSavingSearchLog(false);
    }
  };

  const handleDeleteSearchLog = async (logId: number) => {
    if (!detail) return;
    try {
      await authenticatedRequest(`/literature-reviews/${detail.review.id}/searches/${logId}`, {
        method: 'DELETE',
      });
      setDetail((prev) =>
        prev ? { ...prev, searchLogs: prev.searchLogs.filter((l) => l.id !== logId) } : prev,
      );
      showToast('Search log deleted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete search log.', 'error');
    }
  };

  const handleImportReferences = async () => {
    if (!detail || importSelectedIds.length === 0) return;
    setImportBusy(true);
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ imported: ReviewRecord[]; duplicateCount: number }>
      >(`/literature-reviews/${detail.review.id}/records/import-references`, {
        method: 'POST',
        body: JSON.stringify({ referenceIds: importSelectedIds }),
      });
      setDetail((prev) =>
        prev ? { ...prev, records: [...prev.records, ...res.data.imported] } : prev,
      );
      showToast(
        `Imported ${res.data.imported.length} record(s) (${res.data.duplicateCount} flagged as duplicates).`,
        'success',
      );
      setImportSelectedIds([]);
      setImportModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed.', 'error');
    } finally {
      setImportBusy(false);
    }
  };

  const handleAddManualRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || manualTitle.trim().length < 2) return;
    setManualSaving(true);
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ item: ReviewRecord; duplicateDetected: boolean }>
      >(`/literature-reviews/${detail.review.id}/records`, {
        method: 'POST',
        body: JSON.stringify({
          title: manualTitle.trim(),
          authors: manualAuthors.trim() || null,
          year: manualYear ? Number(manualYear) : null,
          journal: manualJournal.trim() || null,
          doi: manualDoi.trim() || null,
          abstract: manualAbstract.trim() || null,
          sourceDatabase: manualDb.trim() || 'manual',
        }),
      });
      setDetail((prev) =>
        prev ? { ...prev, records: [...prev.records, res.data.item] } : prev,
      );
      showToast(
        res.data.duplicateDetected
          ? 'Record added and flagged as a duplicate.'
          : 'Record added to review.',
        'success',
      );
      setManualTitle('');
      setManualAuthors('');
      setManualYear('');
      setManualJournal('');
      setManualDoi('');
      setManualAbstract('');
      setManualRecOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add record.', 'error');
    } finally {
      setManualSaving(false);
    }
  };

  const handleRunDedup = async () => {
    if (!detail) return;
    setDedupBusy(true);
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ newlyMarkedDuplicates: number; totalDuplicates: number }>
      >(`/literature-reviews/${detail.review.id}/deduplicate`, { method: 'POST' });
      await loadDetail(detail.review.id);
      showToast(
        `Deduplication complete: ${res.data.newlyMarkedDuplicates} new duplicate(s) flagged (${res.data.totalDuplicates} total).`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Deduplication failed.', 'error');
    } finally {
      setDedupBusy(false);
    }
  };

  const handleScreenDecision = async (
    record: ReviewRecord,
    stage: 'title' | 'abstract' | 'full_text',
    decision: ScreeningDecision,
  ) => {
    if (!detail) return;
    const reason = reasonDrafts[record.id]?.trim() || null;
    const patch: Record<string, unknown> = {};
    if (stage === 'title') {
      patch['titleDecision'] = decision;
      if (reason !== null) patch['titleReason'] = reason;
    } else if (stage === 'abstract') {
      patch['abstractDecision'] = decision;
      if (reason !== null) patch['abstractReason'] = reason;
    } else {
      patch['fullTextDecision'] = decision;
      if (reason !== null) patch['fullTextReason'] = reason;
    }

    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ReviewRecord>>(
        `/literature-reviews/${detail.review.id}/records/${record.id}`,
        { method: 'PATCH', body: JSON.stringify(patch) },
      );
      setDetail((prev) =>
        prev
          ? { ...prev, records: prev.records.map((r) => (r.id === record.id ? res.data : r)) }
          : prev,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update decision.', 'error');
    }
  };

  const handleToggleDuplicate = async (record: ReviewRecord) => {
    if (!detail) return;
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ReviewRecord>>(
        `/literature-reviews/${detail.review.id}/records/${record.id}`,
        { method: 'PATCH', body: JSON.stringify({ isDuplicate: !record.isDuplicate }) },
      );
      setDetail((prev) =>
        prev
          ? { ...prev, records: prev.records.map((r) => (r.id === record.id ? res.data : r)) }
          : prev,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not toggle duplicate flag.', 'error');
    }
  };

  const handleAiSuggest = async (record: ReviewRecord) => {
    if (!detail) return;
    setAiBusyRecordId(record.id);
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ record: ReviewRecord }>
      >(`/literature-reviews/${detail.review.id}/records/${record.id}/ai-suggest`, {
        method: 'POST',
        body: JSON.stringify({ locale }),
      });
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              records: prev.records.map((r) => (r.id === record.id ? res.data.record : r)),
            }
          : prev,
      );
      showToast('Advisory AI suggestion added. Your final decision remains authoritative.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI suggestion failed.', 'error');
    } finally {
      setAiBusyRecordId(null);
    }
  };

  const handleDeleteRecord = async (recordId: number) => {
    if (!detail) return;
    try {
      await authenticatedRequest(`/literature-reviews/${detail.review.id}/records/${recordId}`, {
        method: 'DELETE',
      });
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              records: prev.records.filter((r) => r.id !== recordId),
              extractions: prev.extractions.filter((e) => e.recordId !== recordId),
            }
          : prev,
      );
      showToast('Record removed.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete record.', 'error');
    }
  };

  const handleSaveExtraction = async () => {
    if (!detail || !activeExtractRecordId) return;
    setExtractSaving(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ReviewExtraction>>(
        `/literature-reviews/${detail.review.id}/records/${activeExtractRecordId}/extraction`,
        {
          method: 'PUT',
          body: JSON.stringify({
            ...Object.fromEntries(
              Object.entries(extractForm).map(([k, v]) => [k, v.trim() || null]),
            ),
            customFields: extractCustom,
          }),
        },
      );
      setDetail((prev) => {
        if (!prev) return prev;
        const exists = prev.extractions.some((e) => e.recordId === activeExtractRecordId);
        return {
          ...prev,
          extractions: exists
            ? prev.extractions.map((e) => (e.recordId === activeExtractRecordId ? res.data : e))
            : [...prev.extractions, res.data],
        };
      });
      showToast('Extraction saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save extraction.', 'error');
    } finally {
      setExtractSaving(false);
    }
  };

  const handleAddCustomField = async () => {
    if (!detail || !newCustomLabel.trim()) return;
    const key = newCustomLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/(^_|_$)/g, '')
      .slice(0, 40);
    if (!key) return;
    if (detail.review.customExtractionFields.some((f) => f.key === key)) {
      showToast('A field with this name already exists.', 'error');
      return;
    }
    const nextFields = [
      ...detail.review.customExtractionFields,
      { key, label: newCustomLabel.trim(), type: 'text' as const },
    ];
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<LiteratureReview>>(
        `/literature-reviews/${detail.review.id}`,
        { method: 'PATCH', body: JSON.stringify({ customExtractionFields: nextFields }) },
      );
      setDetail((prev) => (prev ? { ...prev, review: { ...prev.review, ...res.data } } : prev));
      setNewCustomLabel('');
      showToast('Custom extraction field added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add field.', 'error');
    }
  };

  const handleRemoveCustomField = async (key: string) => {
    if (!detail) return;
    const nextFields = detail.review.customExtractionFields.filter((f) => f.key !== key);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<LiteratureReview>>(
        `/literature-reviews/${detail.review.id}`,
        { method: 'PATCH', body: JSON.stringify({ customExtractionFields: nextFields }) },
      );
      setDetail((prev) => (prev ? { ...prev, review: { ...prev.review, ...res.data } } : prev));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove field.', 'error');
    }
  };

  const handleAddSynthesis = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || synTitle.trim().length < 2) return;
    setSynSaving(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ReviewSynthesisItem>>(
        `/literature-reviews/${detail.review.id}/synthesis`,
        {
          method: 'POST',
          body: JSON.stringify({
            category: synCategory,
            parentId: synCategory === 'subtheme' && synParentId ? Number(synParentId) : null,
            title: synTitle.trim(),
            description: synDesc.trim() || null,
            linkedRecordIds: synLinkedIds,
          }),
        },
      );
      setDetail((prev) => (prev ? { ...prev, synthesis: [...prev.synthesis, res.data] } : prev));
      setSynTitle('');
      setSynDesc('');
      setSynLinkedIds([]);
      showToast('Synthesis item added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add synthesis item.', 'error');
    } finally {
      setSynSaving(false);
    }
  };

  const handleDeleteSynthesis = async (itemId: number) => {
    if (!detail) return;
    try {
      await authenticatedRequest(`/literature-reviews/${detail.review.id}/synthesis/${itemId}`, {
        method: 'DELETE',
      });
      setDetail((prev) =>
        prev ? { ...prev, synthesis: prev.synthesis.filter((s) => s.id !== itemId) } : prev,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete item.', 'error');
    }
  };

  const handleExportCsv = () => {
    if (!detail) return;
    const csv = exportReviewRecordsCsv(detail.review, detail.records, detail.extractions);
    downloadTextFile(
      `gnexia-review-${detail.review.id}-records.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    showToast('Review records CSV exported.', 'success');
  };

  const handleExportMarkdown = () => {
    if (!detail) return;
    const md = buildReviewReportingMarkdown(
      detail.review,
      detail.records,
      detail.extractions,
      detail.synthesis,
    );
    downloadTextFile(
      `gnexia-review-${detail.review.id}-prisma-report.md`,
      md,
      'text/markdown;charset=utf-8',
    );
    showToast('PRISMA summary report exported.', 'success');
  };

  const handleSendToProjectDoc = async () => {
    if (!detail) return;
    if (!detail.review.projectId) {
      showToast('Link this review to a research project first (Edit Protocol).', 'error');
      return;
    }
    setSendingDoc(true);
    try {
      const md = buildReviewReportingMarkdown(
        detail.review,
        detail.records,
        detail.extractions,
        detail.synthesis,
      );
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ documentId: number; projectTitle: string }>
      >(`/literature-reviews/${detail.review.id}/send-to-document`, {
        method: 'POST',
        body: JSON.stringify({
          title: `${detail.review.title} — PRISMA Summary`,
          markdown: md,
        }),
      });
      showToast(`Saved draft to project "${res.data.projectTitle}" Documents.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send summary.', 'error');
    } finally {
      setSendingDoc(false);
    }
  };

  const themes = useMemo(
    () => (detail?.synthesis ?? []).filter((s) => s.category === 'theme'),
    [detail?.synthesis],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DCE3EC] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#244C75]">
            Systematic · Scoping · Narrative Reviews
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10253F] tracking-tight">
            Literature Review Workspace
          </h1>
          <p className="text-sm text-[#64748B] max-w-2xl">
            Manage protocols, Boolean search history, transparent multi-stage screening, data
            extraction, evidence synthesis, and live PRISMA counts from actual recorded rows.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditingReview(null);
            setReviewModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Review
        </Button>
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
          action={
            <button
              type="button"
              onClick={() => void loadBaseData()}
              className="text-xs font-medium underline text-[#991B1B] cursor-pointer"
            >
              Retry
            </button>
          }
        />
      ) : null}

      {loadingList ? (
        <Skeleton className="h-64 w-full" />
      ) : reviews.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#10253F]">No literature reviews yet</h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Create your first narrative, systematic, or scoping review to build search strategies,
            screen imported references, extract evidence, and generate live PRISMA diagrams.
          </p>
          <Button
            type="button"
            onClick={() => {
              setEditingReview(null);
              setReviewModalOpen(true);
            }}
          >
            Create Literature Review
          </Button>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Review Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 rounded-lg border border-[#DCE3EC] bg-white p-4">
            <div className="flex-1 max-w-lg">
              <Select
                label="Active literature review"
                value={selectedReviewId ? String(selectedReviewId) : ''}
                onChange={(e) => setSelectedReviewId(Number(e.target.value))}
                options={reviews.map((r) => ({
                  value: String(r.id),
                  label: `${r.title} (${REVIEW_TYPE_LABELS[r.reviewType][locale]})`,
                }))}
              />
            </div>

            {detail ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingReview(detail.review);
                    setReviewModalOpen(true);
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit Protocol
                </Button>
                <Button type="button" size="sm" variant="secondary" onClick={handleExportCsv}>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export CSV
                </Button>
                <Button type="button" size="sm" variant="secondary" onClick={handleExportMarkdown}>
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  PRISMA Report
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label="Delete review"
                  onClick={() => setDeleteReviewTarget(detail.review)}
                >
                  <Trash2 className="w-4 h-4 text-[#B91C1C]" />
                </Button>
              </div>
            ) : null}
          </div>

          {/* Workspace tabs */}
          <nav
            aria-label="Literature review sections"
            className="flex flex-wrap gap-1 rounded-lg bg-[#E8EDF3] p-1"
          >
            {(
              [
                ['overview', 'Overview'],
                ['search', 'Search Strategy'],
                ['screening', `Screening (${detail?.records.length ?? 0})`],
                ['extraction', `Data Extraction (${includedStudies.length})`],
                ['synthesis', `Synthesis (${detail?.synthesis.length ?? 0})`],
                ['prisma', 'PRISMA & Reporting'],
              ] as Array<[WorkspaceTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-white text-[#10253F] shadow-sm'
                    : 'text-[#475569] hover:text-[#10253F]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {loadingDetail || !detail ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {tab === 'overview' ? (
                <div className="space-y-5">
                  <Card className="p-6 space-y-5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span>{REVIEW_TYPE_LABELS[detail.review.reviewType][locale]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{REVIEW_STATUS_LABELS[detail.review.status][locale]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{detail.review.discipline}</span>
                        {detail.review.projectTitle ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <Link
                              to={`/projects/${detail.review.projectId}`}
                              className="text-[#244C75] hover:underline font-medium"
                            >
                              {detail.review.projectTitle}
                            </Link>
                          </>
                        ) : null}
                      </div>
                      <h2 className="text-xl font-semibold text-[#10253F]">{detail.review.title}</h2>
                    </div>

                    <div className="rounded-md bg-[#F5F7FA] p-4 text-sm">
                      <p className="text-xs font-semibold text-[#244C75] mb-1">Research Question</p>
                      <p className="text-[#202B3C] leading-relaxed">
                        {detail.review.researchQuestion}
                      </p>
                    </div>

                    <dl className="grid gap-4 sm:grid-cols-2 text-xs pt-2 border-t border-[#E8EDF3]">
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Inclusion criteria</dt>
                        <dd className="text-[#475569] whitespace-pre-line">
                          {detail.review.inclusionCriteria || 'Not specified yet.'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Exclusion criteria</dt>
                        <dd className="text-[#475569] whitespace-pre-line">
                          {detail.review.exclusionCriteria || 'Not specified yet.'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Databases &amp; range</dt>
                        <dd className="text-[#475569]">
                          {detail.review.databases.join(', ') || 'None specified'}
                          {(detail.review.dateRangeStart || detail.review.dateRangeEnd)
                            ? ` · ${detail.review.dateRangeStart || '?'} to ${detail.review.dateRangeEnd || '?'}`
                            : ''}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Keywords &amp; scope</dt>
                        <dd className="text-[#475569]">
                          {detail.review.keywords || 'Not specified'}
                          {detail.review.scope ? ` · ${detail.review.scope}` : ''}
                        </dd>
                      </div>
                    </dl>

                    {detail.review.searchStrategy ? (
                      <div className="pt-2 border-t border-[#E8EDF3]">
                        <p className="text-xs font-semibold text-[#10253F] mb-1">Primary search string</p>
                        <p className="font-mono text-xs text-[#202B3C] bg-[#F5F7FA] rounded p-3 break-words">
                          {detail.review.searchStrategy}
                        </p>
                      </div>
                    ) : null}
                  </Card>

                  {/* Connected module shortcuts */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <Link
                      to="/literature"
                      className="rounded-lg border border-[#DCE3EC] bg-white p-4 hover:border-[#18A6A6] transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#10253F]">Literature Discovery</span>
                      <ArrowRight className="w-4 h-4 text-[#0E7474]" />
                    </Link>
                    <Link
                      to="/references"
                      className="rounded-lg border border-[#DCE3EC] bg-white p-4 hover:border-[#18A6A6] transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#10253F]">Reference Manager</span>
                      <ArrowRight className="w-4 h-4 text-[#0E7474]" />
                    </Link>
                    <Link
                      to="/research-gap"
                      className="rounded-lg border border-[#DCE3EC] bg-white p-4 hover:border-[#18A6A6] transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#10253F]">Research Gap Finder</span>
                      <ArrowRight className="w-4 h-4 text-[#0E7474]" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleSendToProjectDoc()}
                      disabled={sendingDoc || !detail.review.projectId}
                      className="rounded-lg border border-[#DCE3EC] bg-white p-4 hover:border-[#18A6A6] transition-colors flex items-center justify-between gap-2 text-start disabled:opacity-50 cursor-pointer"
                    >
                      <span className="font-medium text-[#10253F]">
                        {sendingDoc ? 'Saving draft...' : 'Send to Project Docs'}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#0E7474]" />
                    </button>
                  </div>
                </div>
              ) : null}

              {/* TAB 2: SEARCH STRATEGY */}
              {tab === 'search' ? (
                <SearchStrategyBuilder
                  defaultDatabase={detail.review.databases[0] ?? 'Crossref'}
                  logs={detail.searchLogs}
                  saving={savingSearchLog}
                  onSaveLog={handleSaveSearchLog}
                  onDeleteLog={handleDeleteSearchLog}
                />
              ) : null}

              {/* TAB 3: SCREENING */}
              {tab === 'screening' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setImportModalOpen(true)}
                      >
                        <Library className="w-3.5 h-3.5" aria-hidden="true" />
                        Import from References
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setManualRecOpen(true)}
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add Record
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={dedupBusy || detail.records.length < 2}
                        onClick={() => void handleRunDedup()}
                      >
                        <CopyCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        {dedupBusy ? 'Checking...' : 'Run Deduplication'}
                      </Button>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      AI suggestions are advisory only — your manual decision always wins.
                    </p>
                  </div>

                  {/* 7 Screening sections */}
                  <div className="flex flex-wrap gap-1.5 rounded-lg border border-[#DCE3EC] bg-white p-1.5">
                    {SCREENING_STAGE_VALUES.map((st) => {
                      const active = screeningView === st;
                      const countVal = st === 'retrieved' ? detail.records.length : stageCounts[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setScreeningView(st)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#10253F] text-white'
                              : 'text-[#475569] hover:bg-[#F5F7FA] hover:text-[#10253F]'
                          }`}
                        >
                          {SCREENING_STAGE_LABELS[st][locale]}{' '}
                          <span className="font-mono tabular-nums opacity-80">({countVal})</span>
                        </button>
                      );
                    })}
                  </div>

                  {visibleScreeningRecords.length === 0 ? (
                    <Card className="p-8 text-center text-xs text-[#64748B]">
                      No records in <strong>{SCREENING_STAGE_LABELS[screeningView][locale]}</strong>.
                      Import references from your library or add records manually.
                    </Card>
                  ) : (
                    <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                      {visibleScreeningRecords.map((rec) => {
                        const activeStageForControls: 'title' | 'abstract' | 'full_text' =
                          screeningView === 'abstract'
                            ? 'abstract'
                            : screeningView === 'full_text' || rec.currentStage === 'full_text' || rec.currentStage === 'included'
                              ? 'full_text'
                              : rec.currentStage === 'abstract'
                                ? 'abstract'
                                : 'title';

                        const stageDec: ScreeningDecision =
                          activeStageForControls === 'title'
                            ? rec.titleDecision
                            : activeStageForControls === 'abstract'
                              ? rec.abstractDecision
                              : rec.fullTextDecision;

                        return (
                          <article key={rec.id} className="p-5 space-y-3">
                            <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                                  <span>{rec.sourceDatabase}</span>
                                  {rec.year ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono tabular-nums">{rec.year}</span>
                                    </>
                                  ) : null}
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[#244C75]">
                                    Stage: {SCREENING_STAGE_LABELS[rec.currentStage][locale]}
                                  </span>
                                  {rec.isDuplicate ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#B45309] font-semibold">
                                        Duplicate
                                      </span>
                                    </>
                                  ) : null}
                                </div>
                                <h3 className="text-sm font-semibold text-[#10253F]">{rec.title}</h3>
                                <p className="text-xs text-[#64748B]">
                                  {rec.authors || 'Authors not listed'}
                                  {rec.journal ? ` · ${rec.journal}` : ''}
                                  {rec.doi ? ` · ${rec.doi}` : ''}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  disabled={aiBusyRecordId === rec.id}
                                  onClick={() => void handleAiSuggest(rec)}
                                >
                                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                                  {aiBusyRecordId === rec.id ? 'Thinking...' : 'AI Suggestion'}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => void handleToggleDuplicate(rec)}
                                >
                                  {rec.isDuplicate ? 'Unmark Duplicate' : 'Mark Duplicate'}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  aria-label="Remove record"
                                  onClick={() => void handleDeleteRecord(rec.id)}
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                                </Button>
                              </div>
                            </div>

                            {rec.abstract ? (
                              <p className="text-xs text-[#475569] leading-relaxed line-clamp-3">
                                {rec.abstract}
                              </p>
                            ) : (
                              <p className="text-xs italic text-[#94A3B8]">No abstract available.</p>
                            )}

                            {/* Advisory AI suggestion */}
                            {rec.aiSuggestedDecision ? (
                              <div className="rounded-md border border-[#DCE3EC] bg-[#F5F7FA] px-3 py-2 text-xs text-[#334155]">
                                <span className="font-semibold text-[#10253F]">
                                  AI Advisory Suggestion (non-binding):{' '}
                                  {DECISION_LABELS[rec.aiSuggestedDecision][locale]}
                                </span>
                                {rec.aiSuggestedRationale ? (
                                  <p className="mt-0.5 text-[#475569]">{rec.aiSuggestedRationale}</p>
                                ) : null}
                              </div>
                            ) : null}

                            {/* Authoritative manual decisions */}
                            {!rec.isDuplicate ? (
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-[#E8EDF3]">
                                <span className="text-[11px] font-semibold text-[#244C75] whitespace-nowrap">
                                  {SCREENING_STAGE_LABELS[activeStageForControls][locale]}:
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {(['include', 'maybe', 'exclude'] as const).map((dec) => (
                                    <button
                                      key={dec}
                                      type="button"
                                      onClick={() =>
                                        void handleScreenDecision(rec, activeStageForControls, dec)
                                      }
                                      className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                                        stageDec === dec
                                          ? dec === 'include'
                                            ? 'border-[#0E7474] bg-[#0E7474] text-white'
                                            : dec === 'exclude'
                                              ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                                              : 'border-[#B45309] bg-[#B45309] text-white'
                                          : 'border-[#DCE3EC] bg-white text-[#334155] hover:border-[#94A3B8]'
                                      }`}
                                    >
                                      {DECISION_LABELS[dec][locale]}
                                    </button>
                                  ))}
                                </div>
                                <input
                                  type="text"
                                  value={
                                    reasonDrafts[rec.id] ??
                                    (activeStageForControls === 'full_text'
                                      ? rec.fullTextReason ?? ''
                                      : activeStageForControls === 'abstract'
                                        ? rec.abstractReason ?? ''
                                        : rec.titleReason ?? '')
                                  }
                                  onChange={(e) =>
                                    setReasonDrafts((prev) => ({
                                      ...prev,
                                      [rec.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional reason (logged in PRISMA if excluded)..."
                                  className="flex-1 min-w-[200px] rounded-md border border-[#DCE3EC] bg-white px-2.5 py-1 text-xs text-[#202B3C] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]"
                                />
                              </div>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}

              {/* TAB 4: DATA EXTRACTION */}
              {tab === 'extraction' ? (
                <div className="space-y-4">
                  {/* Custom field manager */}
                  <div className="rounded-lg border border-[#DCE3EC] bg-white p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-[#10253F]">
                          Configurable Extraction Schema
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          12 standard academic fields enabled. Add custom fields tailored to your review.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={newCustomLabel}
                          onChange={(e) => setNewCustomLabel(e.target.value)}
                          placeholder="New custom field label..."
                          className="rounded-md border border-[#DCE3EC] bg-white px-3 py-1.5 text-xs text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleAddCustomField()}
                        >
                          Add Field
                        </Button>
                      </div>
                    </div>
                    {detail.review.customExtractionFields.length > 0 ? (
                      <div className="flex flex-wrap gap-3 text-xs">
                        {detail.review.customExtractionFields.map((f) => (
                          <span key={f.key} className="inline-flex items-center gap-1.5 text-[#334155]">
                            <span>{f.label}</span>
                            <button
                              type="button"
                              onClick={() => void handleRemoveCustomField(f.key)}
                              className="text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                              aria-label={`Remove ${f.label}`}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {includedStudies.length === 0 ? (
                    <Card className="p-8 text-center text-xs text-[#64748B]">
                      Include at least one study during full-text screening to extract structured data.
                    </Card>
                  ) : (
                    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
                      <div className="rounded-lg border border-[#DCE3EC] bg-white divide-y divide-[#E8EDF3] h-fit">
                        {includedStudies.map((study) => (
                          <button
                            key={study.id}
                            type="button"
                            onClick={() => setActiveExtractRecordId(study.id)}
                            className={`w-full text-start p-3 text-xs transition-colors cursor-pointer ${
                              activeExtractRecordId === study.id
                                ? 'bg-[#E6F6F6]/70 text-[#10253F] font-semibold'
                                : 'text-[#334155] hover:bg-[#F5F7FA]'
                            }`}
                          >
                            <p className="truncate">{study.title}</p>
                            <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                              {study.authors || 'Unknown'} {study.year ? `· ${study.year}` : ''}
                            </p>
                          </button>
                        ))}
                      </div>

                      <Card className="p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCE3EC]">
                          <h3 className="text-sm font-semibold text-[#10253F]">
                            Extract Study Details
                          </h3>
                          <Button
                            type="button"
                            size="sm"
                            disabled={extractSaving}
                            onClick={() => void handleSaveExtraction()}
                          >
                            {extractSaving ? 'Saving...' : 'Save Extraction'}
                          </Button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          {DEFAULT_EXTRACTION_FIELDS.map((field) =>
                            field.multiline ? (
                              <div key={field.key} className="sm:col-span-2">
                                <Textarea
                                  label={field.label}
                                  rows={2}
                                  value={extractForm[field.key] ?? ''}
                                  onChange={(e) =>
                                    setExtractForm((prev) => ({
                                      ...prev,
                                      [field.key]: e.target.value,
                                    }))
                                  }
                                />
                              </div>
                            ) : (
                              <Input
                                key={field.key}
                                label={field.label}
                                value={extractForm[field.key] ?? ''}
                                onChange={(e) =>
                                  setExtractForm((prev) => ({
                                    ...prev,
                                    [field.key]: e.target.value,
                                  }))
                                }
                              />
                            ),
                          )}

                          {detail.review.customExtractionFields.map((field) => (
                            <Input
                              key={field.key}
                              label={`${field.label} (custom)`}
                              value={extractCustom[field.key] ?? ''}
                              onChange={(e) =>
                                setExtractCustom((prev) => ({
                                  ...prev,
                                  [field.key]: e.target.value,
                                }))
                              }
                            />
                          ))}
                        </div>
                      </Card>
                    </div>
                  )}
                </div>
              ) : null}

              {/* TAB 5: EVIDENCE SYNTHESIS */}
              {tab === 'synthesis' ? (
                <div className="space-y-5">
                  <Card className="p-5">
                    <form onSubmit={handleAddSynthesis} className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold text-[#10253F]">
                          Add Synthesis Entry
                        </h2>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate('/research-gap')}
                        >
                          Explore Gaps in Gap Finder
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <Select
                          label="Category"
                          value={synCategory}
                          onChange={(e) => setSynCategory(e.target.value as SynthesisCategory)}
                          options={SYNTHESIS_CATEGORY_VALUES.map((c) => ({
                            value: c,
                            label: SYNTHESIS_CATEGORY_LABELS[c][locale],
                          }))}
                        />
                        {synCategory === 'subtheme' ? (
                          <Select
                            label="Parent theme"
                            value={synParentId}
                            onChange={(e) => setSynParentId(e.target.value)}
                            options={[
                              { value: '', label: 'None (top-level)' },
                              ...themes.map((t) => ({ value: String(t.id), label: t.title })),
                            ]}
                          />
                        ) : null}
                        <div className={synCategory === 'subtheme' ? '' : 'sm:col-span-2'}>
                          <Input
                            label="Title"
                            required
                            value={synTitle}
                            onChange={(e) => setSynTitle(e.target.value)}
                            placeholder="e.g., Divergent outcomes on rural connectivity"
                          />
                        </div>
                      </div>

                      <Textarea
                        label="Synthesis note"
                        rows={2}
                        value={synDesc}
                        onChange={(e) => setSynDesc(e.target.value)}
                        placeholder="Summarize supporting or contrasting findings across your included studies..."
                      />

                      {includedStudies.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="text-xs font-medium text-[#10253F]">
                            Link included studies ({synLinkedIds.length} selected)
                          </p>
                          <div className="flex flex-wrap gap-2 text-xs">
                            {includedStudies.map((s) => {
                              const checked = synLinkedIds.includes(s.id);
                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() =>
                                    setSynLinkedIds((prev) =>
                                      checked ? prev.filter((i) => i !== s.id) : [...prev, s.id],
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-md border text-[11px] max-w-[260px] truncate cursor-pointer ${
                                    checked
                                      ? 'border-[#18A6A6] bg-[#E6F6F6] text-[#10253F] font-medium'
                                      : 'border-[#DCE3EC] bg-white text-[#475569]'
                                  }`}
                                >
                                  {s.title}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      <div className="flex justify-end">
                        <Button type="submit" size="sm" disabled={synSaving}>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          {synSaving ? 'Saving...' : 'Add to Synthesis'}
                        </Button>
                      </div>
                    </form>
                  </Card>

                  {detail.synthesis.length === 0 ? (
                    <Card className="p-8 text-center text-xs text-[#64748B]">
                      No synthesis items yet. Organize extracted evidence into themes, subthemes,
                      similarities, differences, contradictions, limitations, and research trends.
                    </Card>
                  ) : (
                    <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                      {detail.synthesis.map((item) => {
                        const parent = item.parentId
                          ? detail.synthesis.find((s) => s.id === item.parentId)
                          : null;
                        return (
                          <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                                <span className="font-semibold text-[#244C75]">
                                  {SYNTHESIS_CATEGORY_LABELS[item.category][locale]}
                                </span>
                                {parent ? (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>under {parent.title}</span>
                                  </>
                                ) : null}
                                {item.linkedRecordIds.length > 0 ? (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      {item.linkedRecordIds.length} linked study(ies)
                                    </span>
                                  </>
                                ) : null}
                              </div>
                              <h3 className="text-sm font-semibold text-[#10253F]">{item.title}</h3>
                              {item.description ? (
                                <p className="text-xs text-[#475569] leading-relaxed">
                                  {item.description}
                                </p>
                              ) : null}
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              aria-label="Delete synthesis item"
                              onClick={() => void handleDeleteSynthesis(item.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}

              {/* TAB 6: PRISMA & REPORTING */}
              {tab === 'prisma' ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-[#10253F]">
                        PRISMA Flow Diagram &amp; Reporting Summary
                      </h2>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Every count below is calculated directly from recorded screening rows—zero estimated figures.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button type="button" size="sm" variant="secondary" onClick={handleExportCsv}>
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Export CSV
                      </Button>
                      <Button type="button" size="sm" variant="secondary" onClick={handleExportMarkdown}>
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        Export PRISMA Report
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={sendingDoc || !detail.review.projectId}
                        onClick={() => void handleSendToProjectDoc()}
                      >
                        {sendingDoc ? 'Saving...' : 'Save to Project Docs'}
                      </Button>
                    </div>
                  </div>

                  <PrismaDiagram stats={prismaStats} />
                </div>
              ) : null}
            </>
          )}
        </div>
      )}

      {/* Review create/edit modal */}
      <ReviewFormModal
        key={editingReview ? `rev-${editingReview.id}` : reviewModalOpen ? 'rev-new' : 'rev-closed'}
        open={reviewModalOpen}
        initial={editingReview}
        projects={projects}
        locale={locale}
        saving={savingReview}
        onClose={() => {
          setReviewModalOpen(false);
          setEditingReview(null);
        }}
        onSubmit={handleSaveReviewModal}
      />

      {/* Import from Reference Manager Modal */}
      {importModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1829]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-lg border border-[#DCE3EC] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#10253F]">
              Import from Reference Manager
            </h2>
            <p className="text-xs text-[#64748B]">
              Select saved references to pull into this review. Matching DOIs or normalized title+year
              entries are flagged automatically as duplicates.
            </p>
            {references.length === 0 ? (
              <p className="text-xs text-[#B45309]">
                Your reference library is empty. Save papers in <Link to="/literature" className="underline">Literature Discovery</Link> first.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E8EDF3] rounded-md border border-[#DCE3EC]">
                {references.map((ref) => {
                  const checked = importSelectedIds.includes(ref.id);
                  return (
                    <label
                      key={ref.id}
                      className="flex items-start gap-3 px-3 py-2.5 text-xs hover:bg-[#F5F7FA] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setImportSelectedIds((prev) =>
                            checked ? prev.filter((id) => id !== ref.id) : [...prev, ref.id],
                          )
                        }
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="block font-medium text-[#10253F]">{ref.title}</span>
                        <span className="block text-[11px] text-[#64748B]">
                          {ref.authors || 'Unknown'}
                          {ref.year ? ` · ${ref.year}` : ''}
                          {ref.doi ? ` · ${ref.doi}` : ''}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-[#DCE3EC]">
              <Button type="button" variant="secondary" onClick={() => setImportModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={importSelectedIds.length === 0 || importBusy}
                onClick={() => void handleImportReferences()}
              >
                {importBusy ? 'Importing...' : `Import (${importSelectedIds.length})`}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Manual Record Modal */}
      {manualRecOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1829]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-lg border border-[#DCE3EC] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#10253F]">Add Screening Record Manually</h2>
            <form onSubmit={handleAddManualRecord} className="space-y-3">
              <Input
                label="Article title"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Authors"
                  value={manualAuthors}
                  onChange={(e) => setManualAuthors(e.target.value)}
                />
                <Input
                  label="Source database"
                  value={manualDb}
                  onChange={(e) => setManualDb(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="Year"
                  type="number"
                  value={manualYear}
                  onChange={(e) => setManualYear(e.target.value)}
                />
                <Input
                  label="Journal"
                  value={manualJournal}
                  onChange={(e) => setManualJournal(e.target.value)}
                />
                <Input
                  label="DOI"
                  value={manualDoi}
                  onChange={(e) => setManualDoi(e.target.value)}
                />
              </div>
              <Textarea
                label="Abstract"
                rows={3}
                value={manualAbstract}
                onChange={(e) => setManualAbstract(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2 border-t border-[#DCE3EC]">
                <Button type="button" variant="secondary" onClick={() => setManualRecOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={manualSaving}>
                  {manualSaving ? 'Adding...' : 'Add Record'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteReviewTarget)}
        title="Delete literature review?"
        description={
          deleteReviewTarget
            ? `This deletes "${deleteReviewTarget.title}" along with its search history, screening records, extractions, and synthesis notes.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteBusy}
        onCancel={() => setDeleteReviewTarget(null)}
        onConfirm={() => void handleDeleteReview()}
      />
    </div>
  );
}
