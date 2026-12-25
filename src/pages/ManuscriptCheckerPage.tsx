import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  FilePenLine,
  FolderKanban,
  Loader2,
  Play,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import type {
  CitationStyle,
  ManuscriptCheckFormat,
  ManuscriptCheckReport,
  ProjectDocumentSummary,
  SavedJournal,
  WritingDocument,
} from '../types/index.ts';

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildMarkdownReport(report: ManuscriptCheckReport): string {
  const note = report.officialGuidelinesChecked
    ? 'Checked against user-entered journal guideline limits.'
    : 'General academic readiness check ONLY — official journal instructions have NOT been fetched or verified.';
  const lines = [
    `# Manuscript Readiness Report: ${report.title}`,
    '',
    `- **Date**: ${new Date(report.createdAt).toISOString().slice(0, 10)}`,
    `- **Publisher**: ${report.publisher ?? 'Not specified'}`,
    `- **Journal**: ${report.journalName ?? 'General academic profile'}`,
    `- **Manuscript Type**: ${report.manuscriptType}`,
    `- **Citation Style**: ${report.citationStyle.toUpperCase()}`,
    `- **Document Format**: ${report.documentFormat.toUpperCase()}`,
    `- **Word Count**: ${report.wordCount.toLocaleString()}`,
    `- **Linked References**: ${report.referenceCount}`,
    `- **Rule-Based Score**: ${report.complianceScore}/100 (${report.passedCount} passed · ${report.warningCount} warnings · ${report.errorCount} errors)`,
    '',
    `> **Compliance Notice**: ${note}`,
    '',
    '## Detailed Findings (17 Categories)',
    '',
  ];
  for (const c of report.checks) {
    lines.push(`### [${c.status.toUpperCase()}] ${c.label}`);
    lines.push(`- **Detail**: ${c.detail}`);
    lines.push(`- **Suggested correction**: ${c.suggestion}`);
    lines.push(`- **Rule basis**: ${c.ruleBasis}`);
    lines.push('');
  }
  return lines.join('\n');
}

export function ManuscriptCheckerPage() {
  const { dir } = useI18n();
  const [searchParams] = useSearchParams();
  const preselectedJournalParam = searchParams.get('journal') ?? '';

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  // Connected data sources
  const [studioDocs, setStudioDocs] = useState<WritingDocument[]>([]);
  const [myDocs, setMyDocs] = useState<ProjectDocumentSummary[]>([]);
  const [savedJournals, setSavedJournals] = useState<SavedJournal[]>([]);
  const [reports, setReports] = useState<ManuscriptCheckReport[]>([]);

  // Form state
  const [sourceKind, setSourceKind] = useState<'writing_studio' | 'my_documents' | 'manual'>('writing_studio');
  const [writingDocumentId, setWritingDocumentId] = useState('');
  const [projectDocumentId, setProjectDocumentId] = useState('');
  const [savedJournalId, setSavedJournalId] = useState(preselectedJournalParam);
  const [publisher, setPublisher] = useState('');
  const [journalName, setJournalName] = useState('');
  const [manuscriptType, setManuscriptType] = useState('research_article');
  const [citationStyle, setCitationStyle] = useState<CitationStyle>('apa');
  const [documentFormat, setDocumentFormat] = useState<ManuscriptCheckFormat>('docx');

  // Manual input fields
  const [manualTitle, setManualTitle] = useState('');
  const [manualAbstract, setManualAbstract] = useState('');
  const [manualKeywords, setManualKeywords] = useState('');
  const [manualContent, setManualContent] = useState('');

  // Explicit rule overrides (optional — user sets ONLY after verifying official instructions)
  const [officialGuidelinesChecked, setOfficialGuidelinesChecked] = useState(false);
  const [maxWords, setMaxWords] = useState('');
  const [maxAbstractWords, setMaxAbstractWords] = useState('');
  const [maxKeywords, setMaxKeywords] = useState('');

  // Active report display & filter
  const [activeReport, setActiveReport] = useState<ManuscriptCheckReport | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pass' | 'warning' | 'error'>('all');
  const [deleteTarget, setDeleteTarget] = useState<ManuscriptCheckReport | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [docsRes, myDocsRes, journalsRes, reportsRes] = await Promise.all([
        authenticatedRequest<{ data: WritingDocument[] }>('/writing/documents'),
        authenticatedRequest<{ data: ProjectDocumentSummary[] }>('/manuscript-checker/my-documents'),
        authenticatedRequest<{ data: SavedJournal[] }>('/journals/saved'),
        authenticatedRequest<{ data: ManuscriptCheckReport[] }>('/manuscript-checker/reports'),
      ]);
      const sDocs = docsRes.data ?? [];
      const pDocs = myDocsRes.data ?? [];
      const jList = journalsRes.data ?? [];
      const rList = reportsRes.data ?? [];

      setStudioDocs(sDocs);
      setMyDocs(pDocs);
      setSavedJournals(jList);
      setReports(rList);

      if (sDocs.length > 0 && !writingDocumentId) {
        setWritingDocumentId(String(sDocs[0]!.id));
      } else if (sDocs.length === 0 && pDocs.length > 0 && sourceKind === 'writing_studio') {
        setSourceKind('my_documents');
        setProjectDocumentId(String(pDocs[0]!.id));
      } else if (sDocs.length === 0 && pDocs.length === 0) {
        setSourceKind('manual');
      }

      if (preselectedJournalParam) {
        const match = jList.find((j) => String(j.id) === preselectedJournalParam);
        if (match) {
          setPublisher(match.publisher ?? '');
          setJournalName(match.title);
        }
      }

      if (rList.length > 0 && !activeReport) {
        setActiveReport(rList[0]!);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Manuscript Checker resources.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleJournalSelect = (id: string) => {
    setSavedJournalId(id);
    const match = savedJournals.find((j) => String(j.id) === id);
    if (match) {
      setPublisher(match.publisher ?? '');
      setJournalName(match.title);
    }
  };

  const handleRunCheck = async () => {
    if (sourceKind === 'writing_studio' && !writingDocumentId) {
      setError('Select a Writing Studio document or switch to My Documents / Manual Paste.');
      return;
    }
    if (sourceKind === 'my_documents' && !projectDocumentId) {
      setError('Select a document from My Documents or switch to Manual Paste.');
      return;
    }
    if (sourceKind === 'manual' && !manualTitle.trim() && !manualContent.trim()) {
      setError('Enter at least a manuscript title or body text to check.');
      return;
    }

    setError(null);
    setRunning(true);
    try {
      const res = await authenticatedRequest<{ data: ManuscriptCheckReport }>(
        '/manuscript-checker/run',
        {
          method: 'POST',
          body: JSON.stringify({
            sourceKind,
            writingDocumentId:
              sourceKind === 'writing_studio' ? Number.parseInt(writingDocumentId, 10) : null,
            projectDocumentId:
              sourceKind === 'my_documents' ? Number.parseInt(projectDocumentId, 10) : null,
            savedJournalId: savedJournalId ? Number.parseInt(savedJournalId, 10) : null,
            publisher: publisher.trim() || null,
            journalName: journalName.trim() || null,
            manuscriptType,
            citationStyle,
            documentFormat,
            manualTitle: manualTitle.trim() || undefined,
            manualAbstract: manualAbstract.trim() || undefined,
            manualKeywords: manualKeywords.trim() || undefined,
            manualContent: sourceKind === 'manual' ? manualContent : undefined,
            officialGuidelinesChecked,
            rules: {
              maxWords: maxWords.trim() ? Number.parseInt(maxWords, 10) : null,
              maxAbstractWords: maxAbstractWords.trim()
                ? Number.parseInt(maxAbstractWords, 10)
                : null,
              maxKeywords: maxKeywords.trim() ? Number.parseInt(maxKeywords, 10) : null,
            },
          }),
        },
      );
      setActiveReport(res.data);
      setReports((prev) => [res.data, ...prev]);
      setStatusFilter('all');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run manuscript check.');
    } finally {
      setRunning(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await authenticatedRequest(`/manuscript-checker/reports/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setReports((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      if (activeReport?.id === deleteTarget.id) {
        setActiveReport(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete report.');
    } finally {
      setDeleting(false);
    }
  };

  const visibleChecks = useMemo(() => {
    if (!activeReport) return [];
    if (statusFilter === 'all') return activeReport.checks;
    return activeReport.checks.filter((c) => c.status === statusFilter);
  }, [activeReport, statusFilter]);

  return (
    <div dir={dir} className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DCE3EC] pb-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl space-y-1.5">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#10253F]">
            Manuscript Checker
          </h1>
          <p className="text-sm leading-relaxed text-[#475569]">
            Evaluate manuscript readiness across 17 explicit checks connected to Academic Writing Studio, My Documents, and your Reference Manager.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/journal-finder"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3.5 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <Search className="h-4 w-4 text-[#18A6A6]" />
            <span>Journal Finder</span>
          </Link>
          <Link
            to="/writing-studio"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3.5 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <FilePenLine className="h-4 w-4 text-[#244C75]" />
            <span>Writing Studio</span>
          </Link>
          <Link
            to="/references"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3.5 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <BookOpen className="h-4 w-4 text-[#244C75]" />
            <span>References</span>
          </Link>
          <Link
            to="/projects"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3.5 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <FolderKanban className="h-4 w-4 text-[#244C75]" />
            <span>My Documents</span>
          </Link>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-[#64748B]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Configuration */}
          <div className="space-y-5 xl:col-span-5">
            <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#10253F]">Source document</h2>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'writing_studio', label: 'Writing Studio' },
                    { id: 'my_documents', label: 'My Documents' },
                    { id: 'manual', label: 'Manual paste' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSourceKind(opt.id)}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                      sourceKind === opt.id
                        ? 'border-[#18A6A6] bg-[#E6F6F6] text-[#10253F]'
                        : 'border-[#DCE3EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {sourceKind === 'writing_studio' ? (
                studioDocs.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No Writing Studio documents yet. Create one in Writing Studio or choose Manual paste.
                  </p>
                ) : (
                  <Select
                    label="Select Writing Studio manuscript"
                    value={writingDocumentId}
                    onChange={(e) => setWritingDocumentId(e.target.value)}
                    options={studioDocs.map((d) => ({
                      value: String(d.id),
                      label: `${d.title} (${d.wordCount} words)`,
                    }))}
                  />
                )
              ) : null}

              {sourceKind === 'my_documents' ? (
                myDocs.length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    No project documents found yet under My Documents.
                  </p>
                ) : (
                  <Select
                    label="Select from My Documents"
                    value={projectDocumentId}
                    onChange={(e) => setProjectDocumentId(e.target.value)}
                    options={myDocs.map((d) => ({
                      value: String(d.id),
                      label: `${d.title} — ${d.projectTitle}`,
                    }))}
                  />
                )
              ) : null}

              {sourceKind === 'manual' ? (
                <div className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#10253F]">Manuscript title</label>
                    <input
                      type="text"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="Full manuscript title"
                      className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#10253F]">Full text or draft</label>
                    <textarea
                      rows={6}
                      value={manualContent}
                      onChange={(e) => setManualContent(e.target.value)}
                      placeholder="Paste manuscript sections (Introduction, Methods, Results, Discussion, Conclusion, Declarations, References)…"
                      className="rounded-md border border-[#DCE3EC] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 border-t border-[#EEF2F6] pt-4 sm:grid-cols-2">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#10253F]">
                    Optional abstract override
                  </label>
                  <textarea
                    rows={2}
                    value={manualAbstract}
                    onChange={(e) => setManualAbstract(e.target.value)}
                    placeholder="Provide separately if not embedded under an Abstract heading"
                    className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#10253F]">
                    Optional keywords override (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={manualKeywords}
                    onChange={(e) => setManualKeywords(e.target.value)}
                    placeholder="e.g., public health, survey, regression"
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] px-3 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#10253F]">Target journal & parameters</h2>

              {savedJournals.length > 0 ? (
                <Select
                  label="Saved journal shortlist (optional)"
                  value={savedJournalId}
                  onChange={(e) => handleJournalSelect(e.target.value)}
                  options={[
                    { value: '', label: 'General academic profile' },
                    ...savedJournals.map((j) => ({ value: String(j.id), label: j.title })),
                  ]}
                />
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#10253F]">Publisher</label>
                  <input
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="e.g., Elsevier, Wiley"
                    className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#10253F]">Journal name</label>
                  <input
                    type="text"
                    value={journalName}
                    onChange={(e) => setJournalName(e.target.value)}
                    placeholder="e.g., Target Journal"
                    className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                  />
                </div>
                <Select
                  label="Manuscript type"
                  value={manuscriptType}
                  onChange={(e) => setManuscriptType(e.target.value)}
                  options={[
                    { value: 'research_article', label: 'Research article' },
                    { value: 'literature_review', label: 'Literature / Systematic review' },
                    { value: 'conference_paper', label: 'Conference paper' },
                    { value: 'thesis', label: 'Thesis / Dissertation' },
                    { value: 'abstract', label: 'Abstract only' },
                  ]}
                />
                <Select
                  label="Citation style"
                  value={citationStyle}
                  onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}
                  options={[
                    { value: 'apa', label: 'APA 7th' },
                    { value: 'mla', label: 'MLA' },
                    { value: 'chicago', label: 'Chicago' },
                    { value: 'harvard', label: 'Harvard' },
                    { value: 'ieee', label: 'IEEE' },
                    { value: 'vancouver', label: 'Vancouver' },
                  ]}
                />
                <Select
                  label="Document format"
                  value={documentFormat}
                  onChange={(e) => setDocumentFormat(e.target.value as ManuscriptCheckFormat)}
                  options={[
                    { value: 'docx', label: 'DOCX' },
                    { value: 'pdf', label: 'PDF' },
                    { value: 'latex', label: 'LaTeX' },
                    { value: 'markdown', label: 'Markdown' },
                    { value: 'plain_text', label: 'Plain Text' },
                  ]}
                />
              </div>

              <div className="border-t border-[#EEF2F6] pt-3 space-y-3">
                <label className="flex items-start gap-2.5 text-xs text-[#334155]">
                  <input
                    type="checkbox"
                    checked={officialGuidelinesChecked}
                    onChange={(e) => setOfficialGuidelinesChecked(e.target.checked)}
                    className="mt-0.5 rounded border-[#CBD5E1]"
                  />
                  <span>
                    I have verified the target journal’s current official instructions and entered custom limits below.
                  </span>
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={200}
                    value={maxWords}
                    onChange={(e) => setMaxWords(e.target.value)}
                    placeholder="Max words"
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] px-2.5 text-xs"
                  />
                  <input
                    type="number"
                    min={50}
                    value={maxAbstractWords}
                    onChange={(e) => setMaxAbstractWords(e.target.value)}
                    placeholder="Max abstract"
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] px-2.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={maxKeywords}
                    onChange={(e) => setMaxKeywords(e.target.value)}
                    placeholder="Max keywords"
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] px-2.5 text-xs"
                  />
                </div>
              </div>

              <Button disabled={running} onClick={() => void handleRunCheck()} className="w-full">
                {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                <span>{running ? 'Running 17 checks…' : 'Run manuscript check'}</span>
              </Button>
            </div>

            {/* Saved Report History */}
            {reports.length > 0 ? (
              <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#10253F]">Recent reports</h2>
                <div className="space-y-2 max-h-[260px] overflow-y-auto">
                  {reports.map((r) => (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${
                        activeReport?.id === r.id
                          ? 'border-[#18A6A6] bg-[#E6F6F6]/60'
                          : 'border-[#EEF2F6] bg-[#FAFBFD]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveReport(r)}
                        className="flex-1 text-start"
                      >
                        <div className="font-semibold text-[#10253F] truncate">{r.title}</div>
                        <div className="text-[#64748B] tabular-nums">
                          {r.complianceScore}/100 · {r.journalName ?? 'General'} ·{' '}
                          {new Date(r.createdAt).toISOString().slice(0, 10)}
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Delete report"
                        onClick={() => setDeleteTarget(r)}
                        className="text-[#94A3B8] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Right: Detailed Results */}
          <div className="space-y-5 xl:col-span-7">
            {!activeReport ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] px-6 py-12 text-center">
                <CheckCircle2 className="mb-3 h-8 w-8 text-[#18A6A6]" />
                <h2 className="font-serif text-xl font-semibold text-[#10253F]">
                  No check report selected
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#64748B]">
                  Choose a manuscript from Writing Studio, My Documents, or paste text manually to evaluate all 17 readiness categories with explicit rule-based scoring.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Summary Card */}
                <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF2F6] pb-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold text-[#10253F]">
                        {activeReport.title}
                      </h2>
                      <p className="mt-1 text-xs text-[#64748B]">
                        {activeReport.journalName ?? 'General academic profile'}
                        {activeReport.publisher ? ` · ${activeReport.publisher}` : ''} ·{' '}
                        {activeReport.citationStyle.toUpperCase()} ·{' '}
                        {activeReport.documentFormat.toUpperCase()} ·{' '}
                        <span className="tabular-nums">
                          {activeReport.wordCount.toLocaleString()} words · {activeReport.referenceCount} linked refs
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          downloadTextFile(
                            `manuscript-check-${activeReport.id}.md`,
                            buildMarkdownReport(activeReport),
                            'text/markdown;charset=utf-8',
                          )
                        }
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Markdown</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          downloadTextFile(
                            `manuscript-check-${activeReport.id}.json`,
                            JSON.stringify(activeReport, null, 2),
                            'application/json',
                          )
                        }
                      >
                        <span>Export JSON</span>
                      </Button>
                    </div>
                  </div>

                  {/* Honesty disclaimer */}
                  <div className="rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-3.5 py-2.5 text-xs leading-relaxed text-[#475569]">
                    <span className="font-semibold text-[#10253F]">Compliance status: </span>
                    {activeReport.officialGuidelinesChecked
                      ? 'Evaluated using user-entered journal guideline limits. Confirm directly on the journal website before submission.'
                      : 'General academic readiness check ONLY — official journal instructions have NOT been fetched or verified. Do not treat this score as certified journal compliance.'}
                  </div>

                  {/* Numeric Metrics */}
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="rounded-md border border-[#EEF2F6] bg-[#FAFBFD] p-3">
                      <div className="text-xs text-[#64748B]">Rule-based score</div>
                      <div className="mt-1 text-2xl font-semibold tabular-nums text-[#10253F]">
                        {activeReport.complianceScore}/100
                      </div>
                    </div>
                    <div className="rounded-md border border-[#EEF2F6] bg-[#FAFBFD] p-3">
                      <div className="text-xs text-[#0E7C7B]">Passed</div>
                      <div className="mt-1 text-2xl font-semibold tabular-nums text-[#0E7C7B]">
                        {activeReport.passedCount}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#EEF2F6] bg-[#FAFBFD] p-3">
                      <div className="text-xs text-[#B45309]">Warnings</div>
                      <div className="mt-1 text-2xl font-semibold tabular-nums text-[#B45309]">
                        {activeReport.warningCount}
                      </div>
                    </div>
                    <div className="rounded-md border border-[#EEF2F6] bg-[#FAFBFD] p-3">
                      <div className="text-xs text-[#B91C1C]">Errors</div>
                      <div className="mt-1 text-2xl font-semibold tabular-nums text-[#B91C1C]">
                        {activeReport.errorCount}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#64748B]">
                    Score formula: Pass = 1.0, Warning = 0.5, Error = 0.0 across all 17 categories, rounded to 100.
                  </p>

                  {/* Filter pills */}
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'all', label: `All (${activeReport.checks.length})` },
                        { id: 'error', label: `Errors (${activeReport.errorCount})` },
                        { id: 'warning', label: `Warnings (${activeReport.warningCount})` },
                        { id: 'pass', label: `Passed (${activeReport.passedCount})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStatusFilter(f.id)}
                        className={`rounded-md border px-3 py-1 text-xs font-medium ${
                          statusFilter === f.id
                            ? 'border-[#10253F] bg-[#10253F] text-white'
                            : 'border-[#DCE3EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 17 Checks List */}
                <div className="space-y-3">
                  {visibleChecks.map((item) => (
                    <div
                      key={item.category}
                      className="rounded-lg border border-[#DCE3EC] bg-white p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {item.status === 'pass' ? (
                            <CheckCircle2 className="h-4 w-4 text-[#0E7C7B] shrink-0" />
                          ) : item.status === 'warning' ? (
                            <AlertTriangle className="h-4 w-4 text-[#B45309] shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 text-[#B91C1C] shrink-0" />
                          )}
                          <h3 className="text-sm font-semibold text-[#10253F]">{item.label}</h3>
                        </div>
                        <span
                          className={`text-xs font-semibold uppercase ${
                            item.status === 'pass'
                              ? 'text-[#0E7C7B]'
                              : item.status === 'warning'
                                ? 'text-[#B45309]'
                                : 'text-[#B91C1C]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#202B3C]">{item.detail}</p>
                      <p className="text-xs leading-relaxed text-[#475569]">
                        <span className="font-semibold text-[#10253F]">Suggested correction: </span>
                        {item.suggestion}
                      </p>
                      <p className="text-[11px] text-[#64748B]">Rule: {item.ruleBasis}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete check report?"
        description="This removes the saved report from your history. Your manuscripts and references will not be changed."
        confirmLabel="Delete report"
        cancelLabel="Cancel"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
