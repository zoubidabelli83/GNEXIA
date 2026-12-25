import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkPlus,
  Download,
  FolderPlus,
  HelpCircle,
  Info,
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
import { ReferencePicker } from '../components/research/ReferencePicker.tsx';
import { GapEditModal, type GapFormValues } from '../components/research/GapEditModal.tsx';
import {
  EVIDENCE_STRENGTH_LABELS,
  evidenceStrengthTone,
  formatResearchGapReport,
  GAP_CATEGORY_LABELS,
  GAP_CATEGORY_VALUES,
} from '../components/research/researchLabels.ts';
import { downloadTextFile } from '../utils/citations.ts';
import type {
  ApiSuccessResponse,
  GapAnalysisResponse,
  GapCategory,
  GapQuestionsResponse,
  ManagedReference,
  ProposedGapDraft,
  ResearchGapAnalysis,
  ResearchGapItem,
  ResearchProject,
} from '../types/index.ts';

type ActiveView = 'discover' | 'saved';

export function ResearchGapPage() {
  const { locale } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [view, setView] = useState<ActiveView>('discover');
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [references, setReferences] = useState<ManagedReference[]>([]);
  const [savedGaps, setSavedGaps] = useState<ResearchGapItem[]>([]);
  const [analyses, setAnalyses] = useState<ResearchGapAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 10-field discovery form state
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [topic, setTopic] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [objectives, setObjectives] = useState('');
  const [researchQuestions, setResearchQuestions] = useState('');
  const [keywords, setKeywords] = useState('');
  const [geographicContext, setGeographicContext] = useState('');
  const [targetPopulation, setTargetPopulation] = useState('');
  const [timePeriod, setTimePeriod] = useState('');
  const [existingNotes, setExistingNotes] = useState('');
  const [selectedRefIds, setSelectedRefIds] = useState<number[]>([]);

  // AI analysis output
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<GapAnalysisResponse | null>(null);
  const [savingProposedIdx, setSavingProposedIdx] = useState<number | null>(null);
  const [savedProposedKeys, setSavedProposedKeys] = useState<Set<string>>(new Set());

  // Saved gaps filters & actions
  const [filterCategory, setFilterCategory] = useState<'all' | GapCategory>('all');
  const [filterProject, setFilterProject] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGap, setEditingGap] = useState<ResearchGapItem | null>(null);
  const [modalSaving, setModalSaving] = useState(false);
  const [questionBusyId, setQuestionBusyId] = useState<number | null>(null);
  const [questionCaveats, setQuestionCaveats] = useState<Record<number, string>>({});
  const [attachTarget, setAttachTarget] = useState<ResearchGapItem | null>(null);
  const [attachProjectId, setAttachProjectId] = useState('');
  const [attachBusy, setAttachBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResearchGapItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, refRes, gapRes, histRes] = await Promise.all([
        authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects'),
        authenticatedRequest<ApiSuccessResponse<ManagedReference[]>>('/references'),
        authenticatedRequest<ApiSuccessResponse<ResearchGapItem[]>>('/research-gaps'),
        authenticatedRequest<ApiSuccessResponse<ResearchGapAnalysis[]>>('/research-gaps/analyses'),
      ]);
      setProjects(projRes.data);
      setReferences(refRes.data);
      setSavedGaps(gapRes.data);
      setAnalyses(histRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load research gap workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleSelectProject = (value: string) => {
    setSelectedProjectId(value);
    const project = projects.find((p) => String(p.id) === value);
    if (!project) return;
    setDiscipline(project.discipline || '');
    setTopic(project.topic || project.title || '');
    setProblemStatement(project.problemStatement || '');
    setObjectives(project.objectives || '');
    setResearchQuestions(project.researchQuestion || '');
    setKeywords(project.keywords || '');
    const linkedRefs = references.filter((r) => r.projectId === project.id).map((r) => r.id);
    if (linkedRefs.length > 0) setSelectedRefIds(linkedRefs.slice(0, 20));
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (discipline.trim().length < 2 || topic.trim().length < 3) {
      setError('Please enter both a research discipline and topic before running analysis.');
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const response = await authenticatedRequest<ApiSuccessResponse<GapAnalysisResponse>>(
        '/research-gaps/analyze',
        {
          method: 'POST',
          body: JSON.stringify({
            projectId: selectedProjectId ? Number(selectedProjectId) : null,
            discipline: discipline.trim(),
            topic: topic.trim(),
            problemStatement: problemStatement.trim() || null,
            objectives: objectives.trim() || null,
            researchQuestions: researchQuestions.trim() || null,
            keywords: keywords.trim() || null,
            geographicContext: geographicContext.trim() || null,
            targetPopulation: targetPopulation.trim() || null,
            timePeriod: timePeriod.trim() || null,
            existingNotes: existingNotes.trim() || null,
            referenceIds: selectedRefIds,
            locale,
          }),
        },
      );
      setAnalysisResult(response.data);
      setSavedProposedKeys(new Set());
      setAnalyses((prev) => [response.data.analysis, ...prev]);
      showToast('Candidate research gaps generated. Review and save the ones worth investigating.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Research gap analysis failed.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveProposed = async (draft: ProposedGapDraft, idx: number) => {
    setSavingProposedIdx(idx);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ResearchGapItem>>('/research-gaps', {
        method: 'POST',
        body: JSON.stringify({
          analysisId: analysisResult?.analysis.id ?? null,
          projectId: selectedProjectId ? Number(selectedProjectId) : null,
          title: draft.title,
          category: draft.category,
          explanation: draft.explanation,
          supportingEvidence: draft.supportingEvidence,
          relevantReferences: draft.relevantReferences,
          researchOpportunity: draft.researchOpportunity,
          possibleResearchQuestion: draft.possibleResearchQuestion,
          suggestedDirection: draft.suggestedDirection,
          evidenceStrength: draft.evidenceStrength,
          evidenceBasis: draft.evidenceBasis,
          isAiGenerated: true,
        }),
      });
      setSavedGaps((prev) => [res.data, ...prev]);
      setSavedProposedKeys((prev) => new Set(prev).add(`${analysisResult?.analysis.id ?? 'x'}-${idx}`));
      showToast('Research gap saved to your workspace.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save research gap.', 'error');
    } finally {
      setSavingProposedIdx(null);
    }
  };

  const handleSaveGapModal = async (values: GapFormValues) => {
    setModalSaving(true);
    try {
      if (editingGap) {
        const res = await authenticatedRequest<ApiSuccessResponse<ResearchGapItem>>(
          `/research-gaps/${editingGap.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              ...values,
              supportingEvidence: values.supportingEvidence || null,
              relevantReferences: values.relevantReferences || null,
              researchOpportunity: values.researchOpportunity || null,
              possibleResearchQuestion: values.possibleResearchQuestion || null,
              suggestedDirection: values.suggestedDirection || null,
              evidenceBasis: values.evidenceBasis || null,
            }),
          },
        );
        setSavedGaps((prev) => prev.map((g) => (g.id === res.data.id ? res.data : g)));
        showToast('Research gap updated.', 'success');
      } else {
        const res = await authenticatedRequest<ApiSuccessResponse<ResearchGapItem>>('/research-gaps', {
          method: 'POST',
          body: JSON.stringify({
            ...values,
            supportingEvidence: values.supportingEvidence || null,
            relevantReferences: values.relevantReferences || null,
            researchOpportunity: values.researchOpportunity || null,
            possibleResearchQuestion: values.possibleResearchQuestion || null,
            suggestedDirection: values.suggestedDirection || null,
            evidenceBasis: values.evidenceBasis || null,
            isAiGenerated: false,
          }),
        });
        setSavedGaps((prev) => [res.data, ...prev]);
        showToast('Custom research gap saved.', 'success');
        setView('saved');
      }
      setModalOpen(false);
      setEditingGap(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save gap.', 'error');
    } finally {
      setModalSaving(false);
    }
  };

  const handleGenerateQuestions = async (gap: ResearchGapItem) => {
    setQuestionBusyId(gap.id);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<GapQuestionsResponse>>(
        `/research-gaps/${gap.id}/questions`,
        { method: 'POST', body: JSON.stringify({ locale }) },
      );
      setSavedGaps((prev) => prev.map((g) => (g.id === gap.id ? res.data.gap : g)));
      setQuestionCaveats((prev) => ({ ...prev, [gap.id]: res.data.caveat }));
      showToast(`Generated ${res.data.questions.length} candidate research questions.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not generate questions.', 'error');
    } finally {
      setQuestionBusyId(null);
    }
  };

  const handleAttachToProject = async () => {
    if (!attachTarget || !attachProjectId) return;
    setAttachBusy(true);
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ item: ResearchGapItem; projectTitle: string }>
      >(`/research-gaps/${attachTarget.id}/add-to-project`, {
        method: 'POST',
        body: JSON.stringify({ projectId: Number(attachProjectId) }),
      });
      setSavedGaps((prev) => prev.map((g) => (g.id === attachTarget.id ? res.data.item : g)));
      showToast(`Added to project "${res.data.projectTitle}".`, 'success');
      setAttachTarget(null);
      setAttachProjectId('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not link gap to project.', 'error');
    } finally {
      setAttachBusy(false);
    }
  };

  const handleDeleteGap = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await authenticatedRequest(`/research-gaps/${deleteTarget.id}`, { method: 'DELETE' });
      setSavedGaps((prev) => prev.filter((g) => g.id !== deleteTarget.id));
      showToast('Research gap deleted.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete research gap.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleOpenInMethodology = (gap: {
    title: string;
    possibleResearchQuestion?: string | null;
    projectId?: number | null;
    discipline?: string;
  }) => {
    navigate('/methodology', {
      state: {
        prefill: {
          title: `Methodology for: ${gap.title}`.slice(0, 180),
          discipline: gap.discipline || discipline || '',
          researchQuestions: gap.possibleResearchQuestion || '',
          projectId: gap.projectId ? String(gap.projectId) : selectedProjectId,
        },
      },
    });
  };

  const filteredSavedGaps = useMemo(() => {
    return savedGaps.filter((g) => {
      if (filterCategory !== 'all' && g.category !== filterCategory) return false;
      if (filterProject !== 'all') {
        if (filterProject === 'unlinked' && g.projectId !== null) return false;
        if (filterProject !== 'unlinked' && String(g.projectId) !== filterProject) return false;
      }
      return true;
    });
  }, [savedGaps, filterCategory, filterProject]);

  const handleExportCurrentReport = () => {
    if (view === 'discover' && analysisResult) {
      const content = formatResearchGapReport(
        analysisResult.proposedGaps.map((g) => ({ ...g, isAiGenerated: true })),
        `Research Gap Analysis — ${analysisResult.analysis.topic}`,
        analysisResult.epistemicNote,
      );
      downloadTextFile(
        `gnexia-gap-analysis-${analysisResult.analysis.id}.md`,
        content,
        'text/markdown;charset=utf-8',
      );
      showToast('Gap analysis report exported.', 'success');
      return;
    }
    if (filteredSavedGaps.length === 0) {
      showToast('No saved gaps to export yet.', 'error');
      return;
    }
    const content = formatResearchGapReport(filteredSavedGaps, 'Saved Research Gaps Report');
    downloadTextFile('gnexia-saved-research-gaps.md', content, 'text/markdown;charset=utf-8');
    showToast('Saved gaps report exported.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DCE3EC] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#244C75]">Research Analysis · Discover & Frame</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10253F] tracking-tight">
            Research Gap Finder
          </h1>
          <p className="text-sm text-[#64748B] max-w-2xl">
            Explore candidate research gaps grounded in your topic, project framing, and saved
            library references—always separating verified sources from hypotheses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingGap(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Custom Gap
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={handleExportCurrentReport}>
            <Download className="w-4 h-4" aria-hidden="true" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Epistemic integrity notice */}
      <div className="flex items-start gap-3 rounded-lg border border-[#DCE3EC] bg-white px-4 py-3 text-xs text-[#334155]">
        <Info className="w-4 h-4 shrink-0 text-[#244C75] mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-[#10253F]">Academic integrity notice:</strong>{' '}
          AI-generated gaps are exploratory suggestions and hypotheses—never proven absences in the
          scientific literature. Attach saved references for grounded comparisons, and verify each
          candidate gap systematically in{' '}
          <Link to="/literature" className="text-[#0E7474] underline hover:text-[#10253F]">
            Literature Discovery
          </Link>
          .
        </p>
      </div>

      {/* View switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Research Gap Finder views"
          className="inline-flex items-center gap-1 rounded-lg bg-[#E8EDF3] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'discover'}
            onClick={() => setView('discover')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'discover'
                ? 'bg-white text-[#10253F] shadow-sm'
                : 'text-[#475569] hover:text-[#10253F]'
            }`}
          >
            Analyze & Discover
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'saved'}
            onClick={() => setView('saved')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'saved'
                ? 'bg-white text-[#10253F] shadow-sm'
                : 'text-[#475569] hover:text-[#10253F]'
            }`}
          >
            Saved Gaps (<span className="tabular-nums font-mono">{savedGaps.length}</span>)
          </button>
        </div>

        <Link
          to="/methodology"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#244C75] hover:text-[#10253F] transition-colors whitespace-nowrap shrink-0"
        >
          Open Methodology Assistant
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
          action={
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="text-xs font-medium underline text-[#991B1B] cursor-pointer"
            >
              Retry
            </button>
          }
        />
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : view === 'discover' ? (
        <div className="space-y-6">
          <Card className="p-6">
            <form onSubmit={handleAnalyze} className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#DCE3EC]">
                <div>
                  <h2 className="text-base font-semibold text-[#10253F]">
                    Research Context & Inputs
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Optionally load framing fields from an existing project, then refine any field.
                  </p>
                </div>
                <div className="sm:w-64">
                  <Select
                    label="Load from project"
                    value={selectedProjectId}
                    onChange={(e) => handleSelectProject(e.target.value)}
                    options={[
                      { value: '', label: 'Start blank or select a project...' },
                      ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                    ]}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Discipline"
                  required
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  placeholder="e.g., Public Health, Educational Technology, Civil Engineering"
                />
                <Input
                  label="Research topic"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Mobile learning adoption in rural secondary education"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Textarea
                  label="Research problem"
                  rows={2}
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="Summarize the practical or theoretical problem you want to address..."
                />
                <Textarea
                  label="Objectives"
                  rows={2}
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  placeholder="List key study objectives..."
                />
              </div>

              <Textarea
                label="Research questions"
                rows={2}
                value={researchQuestions}
                onChange={(e) => setResearchQuestions(e.target.value)}
                placeholder="One question per line..."
              />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Keywords"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g., m-learning, retention, rural"
                />
                <Input
                  label="Geographic context"
                  value={geographicContext}
                  onChange={(e) => setGeographicContext(e.target.value)}
                  placeholder="e.g., North Africa, EU, Global"
                />
                <Input
                  label="Target population"
                  value={targetPopulation}
                  onChange={(e) => setTargetPopulation(e.target.value)}
                  placeholder="e.g., Grade 10–12 teachers"
                />
                <Input
                  label="Time period"
                  value={timePeriod}
                  onChange={(e) => setTimePeriod(e.target.value)}
                  placeholder="e.g., 2019–2026"
                />
              </div>

              <Textarea
                label="Existing references or notes"
                rows={3}
                value={existingNotes}
                onChange={(e) => setExistingNotes(e.target.value)}
                placeholder="Summarize key findings, contradictions, or gaps you have already noticed in your reading..."
              />

              <ReferencePicker
                references={references}
                selectedIds={selectedRefIds}
                onChange={setSelectedRefIds}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DCE3EC]">
                <span className="text-xs text-[#64748B]">
                  {selectedRefIds.length > 0
                    ? `Analysis will reference ${selectedRefIds.length} verified item(s) from your library.`
                    : 'No references attached — results will be strictly exploratory hypotheses.'}
                </span>
                <Button type="submit" disabled={analyzing}>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  {analyzing ? 'Analyzing context...' : 'Analyze Candidate Gaps'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Proposed Gaps Output */}
          {analysisResult ? (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#10253F]">
                    Proposed Candidate Gaps ({analysisResult.proposedGaps.length})
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {analysisResult.epistemicNote}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#64748B] shrink-0">
                  <span className="tabular-nums font-mono">
                    {analysisResult.verifiedReferenceCount} verified refs used
                  </span>
                  <span aria-hidden="true">·</span>
                  <Button type="button" variant="secondary" size="sm" onClick={handleExportCurrentReport}>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export Report
                  </Button>
                </div>
              </div>

              <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                {analysisResult.proposedGaps.map((gap, idx) => {
                  const key = `${analysisResult.analysis.id}-${idx}`;
                  const isSaved = savedProposedKeys.has(key);
                  return (
                    <article key={key} className="p-6 space-y-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                            <span>{GAP_CATEGORY_LABELS[gap.category][locale]}</span>
                            <span aria-hidden="true">·</span>
                            <span className={evidenceStrengthTone(gap.evidenceStrength)}>
                              Evidence: {EVIDENCE_STRENGTH_LABELS[gap.evidenceStrength][locale]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>AI-assisted hypothesis</span>
                          </div>
                          <h3 className="text-base font-semibold text-[#10253F]">{gap.title}</h3>
                          <p className="text-xs text-[#64748B]">{gap.evidenceBasis}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant={isSaved ? 'secondary' : 'primary'}
                            disabled={isSaved || savingProposedIdx === idx}
                            onClick={() => void handleSaveProposed(gap, idx)}
                          >
                            <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            {isSaved ? 'Saved' : savingProposedIdx === idx ? 'Saving...' : 'Save Gap'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              handleOpenInMethodology({
                                title: gap.title,
                                possibleResearchQuestion: gap.possibleResearchQuestion,
                                discipline,
                              })
                            }
                          >
                            Build Methodology
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>

                      <p className="text-sm text-[#202B3C] leading-relaxed">{gap.explanation}</p>

                      <dl className="grid gap-4 sm:grid-cols-2 text-xs pt-2 border-t border-[#E8EDF3]">
                        <div>
                          <dt className="font-semibold text-[#10253F] mb-1">Supporting evidence</dt>
                          <dd className="text-[#475569] leading-relaxed">{gap.supportingEvidence}</dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-[#10253F] mb-1">Relevant references</dt>
                          <dd className="text-[#475569] leading-relaxed">{gap.relevantReferences}</dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-[#10253F] mb-1">Research opportunity</dt>
                          <dd className="text-[#475569] leading-relaxed">{gap.researchOpportunity}</dd>
                        </div>
                        <div>
                          <dt className="font-semibold text-[#10253F] mb-1">Suggested direction</dt>
                          <dd className="text-[#475569] leading-relaxed">{gap.suggestedDirection}</dd>
                        </div>
                      </dl>

                      <div className="rounded-md bg-[#F5F7FA] px-4 py-3 text-xs">
                        <span className="font-semibold text-[#10253F]">Possible research question: </span>
                        <span className="text-[#202B3C]">{gap.possibleResearchQuestion}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Recent analyses history */}
          {analyses.length > 0 ? (
            <section className="space-y-3 pt-2">
              <h2 className="text-sm font-semibold text-[#10253F]">
                Recent Gap Analyses ({analyses.length})
              </h2>
              <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                {analyses.slice(0, 6).map((run) => (
                  <div
                    key={run.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#10253F] truncate">{run.topic}</p>
                      <p className="text-[#64748B] mt-0.5">
                        {run.discipline}
                        {run.projectTitle ? ` · ${run.projectTitle}` : ''}
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums font-mono">
                          {run.referenceIds.length} refs
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums font-mono">
                          {run.createdAt.slice(0, 10)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDiscipline(run.discipline);
                        setTopic(run.topic);
                        setProblemStatement(run.problemStatement ?? '');
                        setObjectives(run.objectives ?? '');
                        setResearchQuestions(run.researchQuestions ?? '');
                        setKeywords(run.keywords ?? '');
                        setGeographicContext(run.geographicContext ?? '');
                        setTargetPopulation(run.targetPopulation ?? '');
                        setTimePeriod(run.timePeriod ?? '');
                        setExistingNotes(run.existingNotes ?? '');
                        setSelectedRefIds(run.referenceIds);
                        if (run.projectId) setSelectedProjectId(String(run.projectId));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-[#244C75] hover:text-[#10253F] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Reload Inputs
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : (
        /* SAVED GAPS VIEW */
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Select
              label="Category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as 'all' | GapCategory)}
              options={[
                { value: 'all', label: 'All categories' },
                ...GAP_CATEGORY_VALUES.map((cat) => ({
                  value: cat,
                  label: GAP_CATEGORY_LABELS[cat][locale],
                })),
              ]}
            />
            <Select
              label="Project"
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              options={[
                { value: 'all', label: 'All projects' },
                { value: 'unlinked', label: 'Unlinked' },
                ...projects.map((p) => ({ value: String(p.id), label: p.title })),
              ]}
            />
          </div>

          {filteredSavedGaps.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <h2 className="text-base font-semibold text-[#10253F]">No saved research gaps yet</h2>
              <p className="text-sm text-[#64748B] max-w-md mx-auto">
                Run an exploratory gap analysis or add a researcher-authored gap manually to start
                building your project agenda.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <Button type="button" onClick={() => setView('discover')}>
                  Analyze Topic
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEditingGap(null);
                    setModalOpen(true);
                  }}
                >
                  Add Custom Gap
                </Button>
              </div>
            </Card>
          ) : (
            <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
              {filteredSavedGaps.map((gap) => (
                <article key={gap.id} className="p-6 space-y-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span>{GAP_CATEGORY_LABELS[gap.category][locale]}</span>
                        <span aria-hidden="true">·</span>
                        <span className={evidenceStrengthTone(gap.evidenceStrength)}>
                          Evidence: {EVIDENCE_STRENGTH_LABELS[gap.evidenceStrength][locale]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{gap.isAiGenerated ? 'AI-assisted suggestion' : 'Researcher-authored'}</span>
                        {gap.projectTitle ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#244C75] font-medium">{gap.projectTitle}</span>
                          </>
                        ) : null}
                      </div>
                      <h3 className="text-base font-semibold text-[#10253F]">{gap.title}</h3>
                      {gap.evidenceBasis ? (
                        <p className="text-xs text-[#64748B]">{gap.evidenceBasis}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={questionBusyId === gap.id}
                        onClick={() => void handleGenerateQuestions(gap)}
                      >
                        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        {questionBusyId === gap.id ? 'Generating...' : 'Generate Questions'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setAttachTarget(gap);
                          setAttachProjectId(gap.projectId ? String(gap.projectId) : projects[0]?.id ? String(projects[0].id) : '');
                        }}
                      >
                        <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add to Project
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          handleOpenInMethodology({
                            title: gap.title,
                            possibleResearchQuestion:
                              gap.possibleResearchQuestion || gap.generatedQuestions[0] || '',
                            projectId: gap.projectId,
                          })
                        }
                      >
                        Methodology
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label="Edit gap"
                        onClick={() => {
                          setEditingGap(gap);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label="Delete gap"
                        onClick={() => setDeleteTarget(gap)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                      </Button>
                    </div>
                  </div>

                  <p className="text-sm text-[#202B3C] leading-relaxed">{gap.explanation}</p>

                  <dl className="grid gap-4 sm:grid-cols-2 text-xs pt-2 border-t border-[#E8EDF3]">
                    {gap.supportingEvidence ? (
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Supporting evidence</dt>
                        <dd className="text-[#475569] leading-relaxed">{gap.supportingEvidence}</dd>
                      </div>
                    ) : null}
                    {gap.relevantReferences ? (
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Relevant references</dt>
                        <dd className="text-[#475569] leading-relaxed">{gap.relevantReferences}</dd>
                      </div>
                    ) : null}
                    {gap.researchOpportunity ? (
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Research opportunity</dt>
                        <dd className="text-[#475569] leading-relaxed">{gap.researchOpportunity}</dd>
                      </div>
                    ) : null}
                    {gap.suggestedDirection ? (
                      <div>
                        <dt className="font-semibold text-[#10253F] mb-1">Suggested direction</dt>
                        <dd className="text-[#475569] leading-relaxed">{gap.suggestedDirection}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {gap.possibleResearchQuestion ? (
                    <div className="rounded-md bg-[#F5F7FA] px-4 py-2.5 text-xs">
                      <span className="font-semibold text-[#10253F]">Possible research question: </span>
                      <span className="text-[#202B3C]">{gap.possibleResearchQuestion}</span>
                    </div>
                  ) : null}

                  {gap.generatedQuestions.length > 0 ? (
                    <div className="space-y-1.5 pt-2 border-t border-[#E8EDF3]">
                      <p className="text-xs font-semibold text-[#10253F]">
                        Generated candidate research questions
                      </p>
                      <ul className="list-disc ps-5 space-y-1 text-xs text-[#334155]">
                        {gap.generatedQuestions.map((q, i) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                      {questionCaveats[gap.id] ? (
                        <p className="text-[11px] text-[#64748B] italic pt-1">
                          {questionCaveats[gap.id]}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Gap Modal */}
      <GapEditModal
        key={editingGap ? `edit-${editingGap.id}` : modalOpen ? 'create-open' : 'closed'}
        open={modalOpen}
        initial={editingGap}
        projects={projects}
        locale={locale}
        saving={modalSaving}
        onClose={() => {
          setModalOpen(false);
          setEditingGap(null);
        }}
        onSubmit={handleSaveGapModal}
      />

      {/* Attach to Project Modal */}
      {attachTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1829]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-[#DCE3EC] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#10253F]">Add Gap to Research Project</h2>
            <p className="text-xs text-[#64748B]">
              Links <strong>{attachTarget.title}</strong> to the selected project and appends a
              labeled candidate-gap note to the project&apos;s Research Gaps section.
            </p>
            {projects.length === 0 ? (
              <p className="text-xs text-[#B45309]">
                No projects exist yet. Create one in <Link to="/projects" className="underline">Projects</Link> first.
              </p>
            ) : (
              <Select
                label="Target project"
                value={attachProjectId}
                onChange={(e) => setAttachProjectId(e.target.value)}
                options={projects.map((p) => ({ value: String(p.id), label: p.title }))}
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setAttachTarget(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!attachProjectId || attachBusy}
                onClick={() => void handleAttachToProject()}
              >
                {attachBusy ? 'Adding...' : 'Confirm Link'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete research gap?"
        description={
          deleteTarget
            ? `This removes "${deleteTarget.title}" from your saved gaps. Existing text already synced into a project will remain intact.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteGap()}
      />
    </div>
  );
}
