import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Download,
  FolderSync,
  Info,
  Plus,
  Save,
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
import {
  APPROACH_META,
  DATA_ANALYSIS_LABELS,
  DATA_ANALYSIS_VALUES,
  DATA_COLLECTION_LABELS,
  DATA_COLLECTION_VALUES,
  DESIGN_META,
  formatMethodologyReport,
  PHILOSOPHY_META,
  RESEARCH_APPROACH_VALUES,
  RESEARCH_DESIGN_VALUES,
  RESEARCH_PHILOSOPHY_VALUES,
} from '../components/research/researchLabels.ts';
import { downloadTextFile } from '../utils/citations.ts';
import type {
  ApiSuccessResponse,
  DataAnalysisMethod,
  DataCollectionMethod,
  ManagedReference,
  MethodologyAiSuggestions,
  MethodologyAssistResponse,
  MethodologyPlan,
  ResearchApproach,
  ResearchDesign,
  ResearchPhilosophy,
  ResearchProject,
} from '../types/index.ts';

type BuilderStep = 1 | 2 | 3 | 4 | 5 | 6;
type PageView = 'builder' | 'saved';

interface PrefillState {
  prefill?: {
    title?: string;
    discipline?: string;
    researchQuestions?: string;
    projectId?: string;
  };
}

const STEPS: Array<{ step: BuilderStep; label: string }> = [
  { step: 1, label: '1. Context & Questions' },
  { step: 2, label: '2. Design & Philosophy' },
  { step: 3, label: '3. Sampling' },
  { step: 4, label: '4. Collection & Analysis' },
  { step: 5, label: '5. Rigor & Ethics' },
  { step: 6, label: '6. AI Review & Export' },
];

export function MethodologyAssistantPage() {
  const { locale } = useI18n();
  const { showToast } = useToast();
  const location = useLocation();
  const navPrefill = (location.state as PrefillState | null)?.prefill;

  const [view, setView] = useState<PageView>('builder');
  const [step, setStep] = useState<BuilderStep>(1);

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [references, setReferences] = useState<ManagedReference[]>([]);
  const [plans, setPlans] = useState<MethodologyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active plan form fields
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [title, setTitle] = useState(navPrefill?.title ?? 'Untitled Methodology Plan');
  const [projectId, setProjectId] = useState(navPrefill?.projectId ?? '');
  const [discipline, setDiscipline] = useState(navPrefill?.discipline ?? '');
  const [researchQuestions, setResearchQuestions] = useState(navPrefill?.researchQuestions ?? '');
  const [researchDesign, setResearchDesign] = useState<ResearchDesign>('quantitative');
  const [researchPhilosophy, setResearchPhilosophy] = useState<ResearchPhilosophy>('pragmatism');
  const [researchApproach, setResearchApproach] = useState<ResearchApproach>('deductive');
  const [targetPopulation, setTargetPopulation] = useState('');
  const [sampleSize, setSampleSize] = useState('');
  const [samplingMethod, setSamplingMethod] = useState('');
  const [inclusionCriteria, setInclusionCriteria] = useState('');
  const [exclusionCriteria, setExclusionCriteria] = useState('');
  const [dataCollectionMethods, setDataCollectionMethods] = useState<DataCollectionMethod[]>([]);
  const [dataAnalysisMethods, setDataAnalysisMethods] = useState<DataAnalysisMethod[]>([]);
  const [variables, setVariables] = useState('');
  const [instruments, setInstruments] = useState('');
  const [validity, setValidity] = useState('');
  const [reliability, setReliability] = useState('');
  const [ethics, setEthics] = useState('');
  const [limitations, setLimitations] = useState('');
  const [selectedRefIds, setSelectedRefIds] = useState<number[]>([]);
  const [aiRationale, setAiRationale] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<MethodologyAiSuggestions | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);

  const [assisting, setAssisting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MethodologyPlan | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, refRes, planRes] = await Promise.all([
        authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects'),
        authenticatedRequest<ApiSuccessResponse<ManagedReference[]>>('/references'),
        authenticatedRequest<ApiSuccessResponse<MethodologyPlan[]>>('/methodologies'),
      ]);
      setProjects(projRes.data);
      setReferences(refRes.data);
      setPlans(planRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load methodology workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingPlanId(null);
    setTitle('Untitled Methodology Plan');
    setProjectId('');
    setDiscipline('');
    setResearchQuestions('');
    setResearchDesign('quantitative');
    setResearchPhilosophy('pragmatism');
    setResearchApproach('deductive');
    setTargetPopulation('');
    setSampleSize('');
    setSamplingMethod('');
    setInclusionCriteria('');
    setExclusionCriteria('');
    setDataCollectionMethods([]);
    setDataAnalysisMethods([]);
    setVariables('');
    setInstruments('');
    setValidity('');
    setReliability('');
    setEthics('');
    setLimitations('');
    setSelectedRefIds([]);
    setAiRationale(null);
    setAiSuggestions(null);
    setModelUsed(null);
    setStep(1);
    setView('builder');
  };

  const loadPlanIntoBuilder = (plan: MethodologyPlan) => {
    setEditingPlanId(plan.id);
    setTitle(plan.title);
    setProjectId(plan.projectId ? String(plan.projectId) : '');
    setDiscipline(plan.discipline ?? '');
    setResearchQuestions(plan.researchQuestions ?? '');
    setResearchDesign(plan.researchDesign);
    setResearchPhilosophy(plan.researchPhilosophy);
    setResearchApproach(plan.researchApproach);
    setTargetPopulation(plan.targetPopulation ?? '');
    setSampleSize(plan.sampleSize ?? '');
    setSamplingMethod(plan.samplingMethod ?? '');
    setInclusionCriteria(plan.inclusionCriteria ?? '');
    setExclusionCriteria(plan.exclusionCriteria ?? '');
    setDataCollectionMethods(plan.dataCollectionMethods);
    setDataAnalysisMethods(plan.dataAnalysisMethods);
    setVariables(plan.variables ?? '');
    setInstruments(plan.instruments ?? '');
    setValidity(plan.validity ?? '');
    setReliability(plan.reliability ?? '');
    setEthics(plan.ethics ?? '');
    setLimitations(plan.limitations ?? '');
    setSelectedRefIds(plan.referenceIds);
    setAiRationale(plan.aiRationale);
    setAiSuggestions(plan.aiSuggestions);
    setModelUsed(plan.modelUsed);
    setStep(1);
    setView('builder');
  };

  const handleProjectSelect = (value: string) => {
    setProjectId(value);
    const proj = projects.find((p) => String(p.id) === value);
    if (!proj) return;
    if (!discipline) setDiscipline(proj.discipline);
    if (!researchQuestions && proj.researchQuestion) setResearchQuestions(proj.researchQuestion);
    if (title === 'Untitled Methodology Plan') setTitle(`Methodology — ${proj.title}`.slice(0, 180));
    const linkedRefs = references.filter((r) => r.projectId === proj.id).map((r) => r.id);
    if (selectedRefIds.length === 0 && linkedRefs.length > 0) {
      setSelectedRefIds(linkedRefs.slice(0, 20));
    }
  };

  const toggleCollection = (method: DataCollectionMethod) => {
    setDataCollectionMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method],
    );
  };

  const toggleAnalysis = (method: DataAnalysisMethod) => {
    setDataAnalysisMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method],
    );
  };

  const handleRequestAiGuidance = async () => {
    if (researchQuestions.trim().length < 5) {
      setError('Add at least one research question (Step 1) before requesting methodology guidance.');
      setStep(1);
      return;
    }
    setAssisting(true);
    setError(null);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<MethodologyAssistResponse>>(
        '/methodologies/assist',
        {
          method: 'POST',
          body: JSON.stringify({
            discipline: discipline.trim() || null,
            researchQuestions: researchQuestions.trim(),
            researchDesign,
            researchPhilosophy,
            researchApproach,
            targetPopulation: targetPopulation.trim() || null,
            sampleSize: sampleSize.trim() || null,
            samplingMethod: samplingMethod.trim() || null,
            dataCollectionMethods,
            dataAnalysisMethods,
            variables: variables.trim() || null,
            instruments: instruments.trim() || null,
            referenceIds: selectedRefIds,
            locale,
          }),
        },
      );
      setAiRationale(res.data.summaryRationale);
      setAiSuggestions(res.data.suggestions);
      setModelUsed(res.data.modelUsed);
      setStep(6);
      showToast('Methodology guidance ready. Review caveats before finalizing.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate methodology guidance.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setAssisting(false);
    }
  };

  const buildPayload = () => ({
    projectId: projectId ? Number(projectId) : null,
    title: title.trim() || 'Untitled Methodology Plan',
    discipline: discipline.trim() || null,
    researchQuestions: researchQuestions.trim() || null,
    researchDesign,
    researchPhilosophy,
    researchApproach,
    targetPopulation: targetPopulation.trim() || null,
    sampleSize: sampleSize.trim() || null,
    samplingMethod: samplingMethod.trim() || null,
    inclusionCriteria: inclusionCriteria.trim() || null,
    exclusionCriteria: exclusionCriteria.trim() || null,
    dataCollectionMethods,
    dataAnalysisMethods,
    variables: variables.trim() || null,
    instruments: instruments.trim() || null,
    validity: validity.trim() || null,
    reliability: reliability.trim() || null,
    ethics: ethics.trim() || null,
    limitations: limitations.trim() || null,
    referenceIds: selectedRefIds,
    aiRationale,
    aiSuggestions,
    modelUsed,
  });

  const handleSavePlan = async () => {
    if (title.trim().length < 3) {
      setError('Enter a plan title (at least 3 characters) before saving.');
      setStep(1);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editingPlanId) {
        const res = await authenticatedRequest<ApiSuccessResponse<MethodologyPlan>>(
          `/methodologies/${editingPlanId}`,
          { method: 'PATCH', body: JSON.stringify(buildPayload()) },
        );
        setPlans((prev) => prev.map((p) => (p.id === res.data.id ? res.data : p)));
        showToast('Methodology plan updated.', 'success');
      } else {
        const res = await authenticatedRequest<ApiSuccessResponse<MethodologyPlan>>('/methodologies', {
          method: 'POST',
          body: JSON.stringify(buildPayload()),
        });
        setPlans((prev) => [res.data, ...prev]);
        setEditingPlanId(res.data.id);
        showToast('Methodology plan saved.', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save methodology plan.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncToProject = async (plan: MethodologyPlan) => {
    if (!plan.projectId) {
      showToast('Link this methodology plan to a research project before syncing.', 'error');
      return;
    }
    setSyncingId(plan.id);
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ item: MethodologyPlan; projectTitle: string }>
      >(`/methodologies/${plan.id}/sync-to-project`, {
        method: 'POST',
        body: JSON.stringify({ projectId: plan.projectId }),
      });
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? res.data.item : p)));
      showToast(`Methodology synced to "${res.data.projectTitle}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to sync methodology.', 'error');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDeletePlan = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await authenticatedRequest(`/methodologies/${deleteTarget.id}`, { method: 'DELETE' });
      setPlans((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (editingPlanId === deleteTarget.id) resetForm();
      showToast('Methodology plan deleted.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete methodology plan.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const buildPreviewPlan = (): MethodologyPlan => {
    const linked = projects.find((p) => String(p.id) === projectId);
    return {
      id: editingPlanId ?? 0,
      userId: 0,
      projectId: projectId ? Number(projectId) : null,
      projectTitle: linked?.title ?? null,
      title: title.trim() || 'Untitled Methodology Plan',
      discipline: discipline || null,
      researchQuestions: researchQuestions || null,
      researchDesign,
      researchPhilosophy,
      researchApproach,
      targetPopulation: targetPopulation || null,
      sampleSize: sampleSize || null,
      samplingMethod: samplingMethod || null,
      inclusionCriteria: inclusionCriteria || null,
      exclusionCriteria: exclusionCriteria || null,
      dataCollectionMethods,
      dataAnalysisMethods,
      variables: variables || null,
      instruments: instruments || null,
      validity: validity || null,
      reliability: reliability || null,
      ethics: ethics || null,
      limitations: limitations || null,
      referenceIds: selectedRefIds,
      aiRationale,
      aiSuggestions,
      modelUsed,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  const handleExport = (targetPlan?: MethodologyPlan) => {
    const plan = targetPlan ?? buildPreviewPlan();
    const md = formatMethodologyReport(plan);
    const slug = plan.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48);
    downloadTextFile(`gnexia-methodology-${slug || 'plan'}.md`, md, 'text/markdown;charset=utf-8');
    showToast('Methodology plan exported.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DCE3EC] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#244C75]">Research Design · Guided Builder</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10253F] tracking-tight">
            Research Methodology Assistant
          </h1>
          <p className="text-sm text-[#64748B] max-w-2xl">
            Structure your design, philosophy, sampling, data collection, analysis, rigor, and
            ethics—with transparent AI explanations tied to your actual research questions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button type="button" variant="secondary" size="sm" onClick={resetForm}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Plan
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => handleExport()}>
            <Download className="w-4 h-4" aria-hidden="true" />
            Export Plan
          </Button>
          <Button type="button" size="sm" disabled={saving} onClick={() => void handleSavePlan()}>
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving...' : editingPlanId ? 'Update Plan' : 'Save Plan'}
          </Button>
        </div>
      </div>

      {/* Integrity reminder */}
      <div className="flex items-start gap-3 rounded-lg border border-[#DCE3EC] bg-white px-4 py-3 text-xs text-[#334155]">
        <Info className="w-4 h-4 shrink-0 text-[#244C75] mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-[#10253F]">Justification safeguard:</strong> AI
          suggestions explain standard methodological options and flag trade-offs, but do not supply
          verified power calculations, instrument citations, or ethics approvals. Verify every
          justification against authoritative textbooks and your supervisor&apos;s guidelines.
        </p>
      </div>

      {/* View toggle + Gap finder link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Methodology Assistant views"
          className="inline-flex items-center gap-1 rounded-lg bg-[#E8EDF3] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'builder'}
            onClick={() => setView('builder')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'builder'
                ? 'bg-white text-[#10253F] shadow-sm'
                : 'text-[#475569] hover:text-[#10253F]'
            }`}
          >
            Guided Builder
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
            Saved Plans (<span className="tabular-nums font-mono">{plans.length}</span>)
          </button>
        </div>

        <Link
          to="/research-gap"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#244C75] hover:text-[#10253F] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to Research Gap Finder
        </Link>
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
          action={
            <button
              type="button"
              onClick={() => void loadData()}
              className="text-xs font-medium underline text-[#991B1B] cursor-pointer"
            >
              Retry
            </button>
          }
        />
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : view === 'builder' ? (
        <div className="space-y-5">
          {/* Step navigation */}
          <nav
            aria-label="Methodology builder steps"
            className="flex flex-wrap gap-1.5 rounded-lg border border-[#DCE3EC] bg-white p-1.5"
          >
            {STEPS.map((item) => {
              const active = step === item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setStep(item.step)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#10253F] text-white'
                      : 'text-[#475569] hover:bg-[#F5F7FA] hover:text-[#10253F]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <Card className="p-6 space-y-6">
            {step === 1 ? (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Methodology plan title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Mixed-Methods Protocol — Urban Air Quality Study"
                  />
                  <Select
                    label="Link to research project"
                    value={projectId}
                    onChange={(e) => handleProjectSelect(e.target.value)}
                    options={[
                      { value: '', label: 'Standalone plan (unlinked)' },
                      ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                    ]}
                  />
                </div>

                <Input
                  label="Discipline"
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  placeholder="e.g., Environmental Engineering, Applied Linguistics, Nursing"
                />

                <Textarea
                  label="Research questions"
                  rows={4}
                  value={researchQuestions}
                  onChange={(e) => setResearchQuestions(e.target.value)}
                  placeholder="Enter your primary and secondary research questions (one per line) so methodological choices can be aligned directly to them..."
                />

                <ReferencePicker
                  references={references}
                  selectedIds={selectedRefIds}
                  onChange={setSelectedRefIds}
                  title="Attach supporting references from your library"
                />
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#10253F]">Research design</h2>
                    <p className="text-xs text-[#64748B]">Select the primary blueprint for answering your research questions.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {RESEARCH_DESIGN_VALUES.map((val) => {
                      const active = researchDesign === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setResearchDesign(val)}
                          className={`text-start rounded-lg border p-3.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#18A6A6] bg-[#E6F6F6]/60'
                              : 'border-[#DCE3EC] bg-white hover:border-[#94A3B8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#10253F]">
                              {DESIGN_META[val].label[locale]}
                            </span>
                            {active ? <Check className="w-4 h-4 text-[#0E7474]" /> : null}
                          </div>
                          <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                            {DESIGN_META[val].brief[locale]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#DCE3EC] pt-5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#10253F]">Research philosophy</h2>
                    <p className="text-xs text-[#64748B]">Clarify the epistemological lens guiding your evidence claims.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {RESEARCH_PHILOSOPHY_VALUES.map((val) => {
                      const active = researchPhilosophy === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setResearchPhilosophy(val)}
                          className={`text-start rounded-lg border p-3.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#18A6A6] bg-[#E6F6F6]/60'
                              : 'border-[#DCE3EC] bg-white hover:border-[#94A3B8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#10253F]">
                              {PHILOSOPHY_META[val].label[locale]}
                            </span>
                            {active ? <Check className="w-4 h-4 text-[#0E7474]" /> : null}
                          </div>
                          <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                            {PHILOSOPHY_META[val].brief[locale]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#DCE3EC] pt-5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#10253F]">Research approach</h2>
                    <p className="text-xs text-[#64748B]">Define how theory interacts with empirical observation.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {RESEARCH_APPROACH_VALUES.map((val) => {
                      const active = researchApproach === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setResearchApproach(val)}
                          className={`text-start rounded-lg border p-3.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#18A6A6] bg-[#E6F6F6]/60'
                              : 'border-[#DCE3EC] bg-white hover:border-[#94A3B8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#10253F]">
                              {APPROACH_META[val].label[locale]}
                            </span>
                            {active ? <Check className="w-4 h-4 text-[#0E7474]" /> : null}
                          </div>
                          <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                            {APPROACH_META[val].brief[locale]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#10253F]">Sampling strategy</h2>
                  <p className="text-xs text-[#64748B]">
                    Specify who or what will be studied and justify sample size externally (e.g., power analysis or saturation plan).
                  </p>
                </div>
                <Input
                  label="Target population"
                  value={targetPopulation}
                  onChange={(e) => setTargetPopulation(e.target.value)}
                  placeholder="e.g., Full-time undergraduate engineering students across 3 public universities"
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Planned sample size"
                    value={sampleSize}
                    onChange={(e) => setSampleSize(e.target.value)}
                    placeholder="e.g., n = 240 survey responses; 18 interviewees"
                  />
                  <Input
                    label="Sampling method"
                    value={samplingMethod}
                    onChange={(e) => setSamplingMethod(e.target.value)}
                    placeholder="e.g., Stratified random / purposive sampling"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Textarea
                    label="Inclusion criteria"
                    rows={3}
                    value={inclusionCriteria}
                    onChange={(e) => setInclusionCriteria(e.target.value)}
                    placeholder="Characteristics required to participate..."
                  />
                  <Textarea
                    label="Exclusion criteria"
                    rows={3}
                    value={exclusionCriteria}
                    onChange={(e) => setExclusionCriteria(e.target.value)}
                    placeholder="Conditions that exclude participants or records..."
                  />
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#10253F]">Data collection methods</h2>
                    <p className="text-xs text-[#64748B]">Select one or more data collection techniques.</p>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {DATA_COLLECTION_VALUES.map((method) => {
                      const active = dataCollectionMethods.includes(method);
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => toggleCollection(method)}
                          className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm text-start transition-colors cursor-pointer ${
                            active
                              ? 'border-[#18A6A6] bg-[#E6F6F6]/60 text-[#10253F] font-medium'
                              : 'border-[#DCE3EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              active
                                ? 'border-[#18A6A6] bg-[#18A6A6] text-white'
                                : 'border-[#CBD5E1] bg-white'
                            }`}
                          >
                            {active ? <Check className="w-3 h-3" aria-hidden="true" /> : null}
                          </span>
                          <span>{DATA_COLLECTION_LABELS[method][locale]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#DCE3EC] pt-5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#10253F]">Data analysis methods</h2>
                    <p className="text-xs text-[#64748B]">Select analytical procedures matched to your data types.</p>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {DATA_ANALYSIS_VALUES.map((method) => {
                      const active = dataAnalysisMethods.includes(method);
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => toggleAnalysis(method)}
                          className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm text-start transition-colors cursor-pointer ${
                            active
                              ? 'border-[#18A6A6] bg-[#E6F6F6]/60 text-[#10253F] font-medium'
                              : 'border-[#DCE3EC] bg-white text-[#475569] hover:border-[#94A3B8]'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              active
                                ? 'border-[#18A6A6] bg-[#18A6A6] text-white'
                                : 'border-[#CBD5E1] bg-white'
                            }`}
                          >
                            {active ? <Check className="w-3 h-3" aria-hidden="true" /> : null}
                          </span>
                          <span>{DATA_ANALYSIS_LABELS[method][locale]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#10253F]">
                    Variables, instruments, rigor, ethics & limitations
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Document operational details and safeguards before submitting your proposal or ethics application.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Textarea
                    label="Variables / core constructs"
                    rows={3}
                    value={variables}
                    onChange={(e) => setVariables(e.target.value)}
                    placeholder="Independent, dependent, mediating, moderating variables or sensitizing concepts..."
                  />
                  <Textarea
                    label="Instruments & materials"
                    rows={3}
                    value={instruments}
                    onChange={(e) => setInstruments(e.target.value)}
                    placeholder="Validated scales, interview guide, observation protocol, software..."
                  />
                  <Textarea
                    label="Validity / credibility"
                    rows={3}
                    value={validity}
                    onChange={(e) => setValidity(e.target.value)}
                    placeholder="Internal, external, construct validity or qualitative triangulation..."
                  />
                  <Textarea
                    label="Reliability / trustworthiness"
                    rows={3}
                    value={reliability}
                    onChange={(e) => setReliability(e.target.value)}
                    placeholder="Test-retest, internal consistency, inter-coder agreement, audit trail..."
                  />
                  <Textarea
                    label="Ethics & data protection"
                    rows={3}
                    value={ethics}
                    onChange={(e) => setEthics(e.target.value)}
                    placeholder="IRB/ethics approval, informed consent, anonymization, data retention..."
                  />
                  <Textarea
                    label="Limitations & threats"
                    rows={3}
                    value={limitations}
                    onChange={(e) => setLimitations(e.target.value)}
                    placeholder="Anticipated sampling bias, generalizability limits, resource constraints..."
                  />
                </div>
              </div>
            ) : null}

            {step === 6 ? (
              <div className="space-y-6">
                {/* Summary Matrix */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-[#10253F]">Methodology Summary</h2>
                    <Button
                      type="button"
                      size="sm"
                      disabled={assisting}
                      onClick={() => void handleRequestAiGuidance()}
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      {assisting ? 'Reviewing methodology...' : 'Explain & Suggest with AI'}
                    </Button>
                  </div>

                  <dl className="grid gap-3 sm:grid-cols-3 rounded-lg border border-[#DCE3EC] bg-[#F5F7FA] p-4 text-xs">
                    <div>
                      <dt className="text-[#64748B]">Design</dt>
                      <dd className="font-semibold text-[#10253F] mt-0.5">
                        {DESIGN_META[researchDesign].label[locale]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Philosophy</dt>
                      <dd className="font-semibold text-[#10253F] mt-0.5">
                        {PHILOSOPHY_META[researchPhilosophy].label[locale]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Approach</dt>
                      <dd className="font-semibold text-[#10253F] mt-0.5">
                        {APPROACH_META[researchApproach].label[locale]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Collection</dt>
                      <dd className="text-[#202B3C] mt-0.5">
                        {dataCollectionMethods.length > 0
                          ? dataCollectionMethods.map((m) => DATA_COLLECTION_LABELS[m][locale]).join(', ')
                          : 'None selected'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Analysis</dt>
                      <dd className="text-[#202B3C] mt-0.5">
                        {dataAnalysisMethods.length > 0
                          ? dataAnalysisMethods.map((m) => DATA_ANALYSIS_LABELS[m][locale]).join(', ')
                          : 'None selected'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Attached references</dt>
                      <dd className="font-mono tabular-nums text-[#202B3C] mt-0.5">
                        {selectedRefIds.length}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* AI Guidance Output */}
                {aiRationale || aiSuggestions ? (
                  <div className="space-y-4 border-t border-[#DCE3EC] pt-5">
                    <div>
                      <p className="text-xs text-[#64748B]">
                        AI-assisted methodological guidance · Verify formal justifications before citing
                      </p>
                      <h3 className="text-base font-semibold text-[#10253F] mt-1">
                        Alignment Review
                      </h3>
                      <p className="text-sm text-[#202B3C] leading-relaxed mt-2">{aiRationale}</p>
                    </div>

                    {aiSuggestions ? (
                      <dl className="grid gap-4 sm:grid-cols-2 text-xs pt-2 border-t border-[#E8EDF3]">
                        {aiSuggestions.designRecommendation ? (
                          <div>
                            <dt className="font-semibold text-[#10253F] mb-1">Design alignment</dt>
                            <dd className="text-[#475569] leading-relaxed">
                              {aiSuggestions.designRecommendation}
                            </dd>
                          </div>
                        ) : null}
                        {aiSuggestions.philosophyExplanation ? (
                          <div>
                            <dt className="font-semibold text-[#10253F] mb-1">Philosophy fit</dt>
                            <dd className="text-[#475569] leading-relaxed">
                              {aiSuggestions.philosophyExplanation}
                            </dd>
                          </div>
                        ) : null}
                        {aiSuggestions.approachExplanation ? (
                          <div>
                            <dt className="font-semibold text-[#10253F] mb-1">Approach fit</dt>
                            <dd className="text-[#475569] leading-relaxed">
                              {aiSuggestions.approachExplanation}
                            </dd>
                          </div>
                        ) : null}
                        {aiSuggestions.samplingGuidance ? (
                          <div>
                            <dt className="font-semibold text-[#10253F] mb-1">Sampling guidance</dt>
                            <dd className="text-[#475569] leading-relaxed">
                              {aiSuggestions.samplingGuidance}
                            </dd>
                          </div>
                        ) : null}
                        {aiSuggestions.collectionAndAnalysisAlignment ? (
                          <div>
                            <dt className="font-semibold text-[#10253F] mb-1">
                              Collection & analysis alignment
                            </dt>
                            <dd className="text-[#475569] leading-relaxed">
                              {aiSuggestions.collectionAndAnalysisAlignment}
                            </dd>
                          </div>
                        ) : null}
                        {aiSuggestions.rigorAndEthicsNotes ? (
                          <div>
                            <dt className="font-semibold text-[#10253F] mb-1">
                              Validity, reliability & ethics notes
                            </dt>
                            <dd className="text-[#475569] leading-relaxed">
                              {aiSuggestions.rigorAndEthicsNotes}
                            </dd>
                          </div>
                        ) : null}
                      </dl>
                    ) : null}

                    {aiSuggestions?.verificationCaveats?.length ? (
                      <div className="rounded-md bg-[#F5F7FA] p-4 space-y-1.5 text-xs">
                        <p className="font-semibold text-[#10253F]">
                          Items requiring empirical or literature verification
                        </p>
                        <ul className="list-disc ps-5 space-y-1 text-[#334155]">
                          {aiSuggestions.verificationCaveats.map((c, idx) => (
                            <li key={idx}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {aiSuggestions?.suggestedAlternatives?.length ? (
                      <div className="space-y-2 pt-2 border-t border-[#E8EDF3]">
                        <p className="text-xs font-semibold text-[#10253F]">
                          Alternative methodological options to consider
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {aiSuggestions.suggestedAlternatives.map((alt, idx) => (
                            <div
                              key={idx}
                              className="rounded-md border border-[#DCE3EC] bg-white p-3 text-xs"
                            >
                              <p className="font-semibold text-[#10253F]">{alt.option}</p>
                              <p className="text-[#475569] mt-1 leading-relaxed">{alt.rationale}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B] border-t border-[#DCE3EC] pt-4">
                    Click <strong>Explain &amp; Suggest with AI</strong> to receive a structured
                    review of how your selected design, philosophy, approach, sampling, and analysis
                    fit your research questions.
                  </p>
                )}
              </div>
            ) : null}

            {/* Step footer controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#DCE3EC]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={step === 1}
                onClick={() => setStep((prev) => (prev > 1 ? ((prev - 1) as BuilderStep) : prev))}
              >
                Previous
              </Button>
              <div className="flex items-center gap-2">
                {step < 6 ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setStep((prev) => (prev < 6 ? ((prev + 1) as BuilderStep) : prev))}
                  >
                    Next Step
                  </Button>
                ) : (
                  <>
                    <Button type="button" variant="secondary" size="sm" onClick={() => handleExport()}>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Export Markdown
                    </Button>
                    <Button type="button" size="sm" disabled={saving} onClick={() => void handleSavePlan()}>
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      {saving ? 'Saving...' : editingPlanId ? 'Update Plan' : 'Save Plan'}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>
        </div>
      ) : (
        /* SAVED PLANS VIEW */
        <div className="space-y-4">
          {plans.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <h2 className="text-base font-semibold text-[#10253F]">No saved methodology plans yet</h2>
              <p className="text-sm text-[#64748B] max-w-md mx-auto">
                Complete the guided builder and save your first methodology plan to link it with a
                research project or export it as Markdown.
              </p>
              <Button type="button" onClick={resetForm}>
                Start Methodology Plan
              </Button>
            </Card>
          ) : (
            <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
              {plans.map((plan) => (
                <article key={plan.id} className="p-5 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span>{DESIGN_META[plan.researchDesign].label[locale]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PHILOSOPHY_META[plan.researchPhilosophy].label[locale]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{APPROACH_META[plan.researchApproach].label[locale]}</span>
                      {plan.projectTitle ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#244C75] font-medium">{plan.projectTitle}</span>
                        </>
                      ) : null}
                    </div>
                    <h3 className="text-base font-semibold text-[#10253F]">{plan.title}</h3>
                    <p className="text-xs text-[#64748B]">
                      {plan.discipline || 'No discipline specified'}
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums font-mono">{plan.referenceIds.length} refs</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums font-mono">Updated {plan.updatedAt.slice(0, 10)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => loadPlanIntoBuilder(plan)}
                    >
                      Open &amp; Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!plan.projectId || syncingId === plan.id}
                      onClick={() => void handleSyncToProject(plan)}
                    >
                      <FolderSync className="w-3.5 h-3.5" aria-hidden="true" />
                      {syncingId === plan.id ? 'Syncing...' : 'Sync to Project'}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => handleExport(plan)}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Export
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-label="Delete plan"
                      onClick={() => setDeleteTarget(plan)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete methodology plan?"
        description={
          deleteTarget
            ? `This permanently deletes "${deleteTarget.title}". Any methodology summary already synced to a project remains untouched.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleteBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeletePlan()}
      />
    </div>
  );
}
