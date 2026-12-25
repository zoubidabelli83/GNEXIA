import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext.tsx';
import { createProjectSchema } from '../../validation/schemas.ts';
import { Button } from '../ui/Button.tsx';
import { Input, Textarea } from '../ui/Input.tsx';
import { Select } from '../ui/Select.tsx';
import { ErrorBanner } from '../ui/ErrorBanner.tsx';
import {
  ACADEMIC_LEVEL_VALUES,
  getAcademicLevelLabel,
  getProjectStatusLabel,
  getResearchTypeLabel,
  getStageLabel,
  PROJECT_STATUS_VALUES,
  RESEARCH_TYPE_VALUES,
  STAGE_VALUES,
} from './projectLabels.ts';
import type {
  AcademicRole,
  ProjectStatus,
  ResearchLifecycleStage,
  ResearchProject,
  ResearchType,
} from '../../types/index.ts';

interface ProjectFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialProject?: ResearchProject | null;
  submitting?: boolean;
  defaultInstitution?: string | null;
  defaultDiscipline?: string | null;
  defaultAcademicLevel?: AcademicRole;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}

interface FormState {
  title: string;
  discipline: string;
  specialization: string;
  academicLevel: AcademicRole;
  researchType: ResearchType;
  topic: string;
  problemStatement: string;
  objectives: string;
  researchQuestion: string;
  hypotheses: string;
  keywords: string;
  description: string;
  supervisor: string;
  institution: string;
  startDate: string;
  targetCompletionDate: string;
  status: ProjectStatus;
  stage: ResearchLifecycleStage;
}

function buildInitialState(
  project: ResearchProject | null | undefined,
  defaults: {
    institution?: string | null;
    discipline?: string | null;
    academicLevel?: AcademicRole;
  },
): FormState {
  if (project) {
    return {
      title: project.title,
      discipline: project.discipline,
      specialization: project.specialization ?? '',
      academicLevel: project.academicLevel,
      researchType: project.researchType,
      topic: project.topic ?? '',
      problemStatement: project.problemStatement ?? '',
      objectives: project.objectives ?? '',
      researchQuestion: project.researchQuestion ?? '',
      hypotheses: project.hypotheses ?? '',
      keywords: project.keywords ?? '',
      description: project.description ?? '',
      supervisor: project.supervisor ?? '',
      institution: project.institution ?? '',
      startDate: project.startDate ?? '',
      targetCompletionDate: project.targetCompletionDate ?? '',
      status: project.status,
      stage: project.stage,
    };
  }
  return {
    title: '',
    discipline: defaults.discipline ?? '',
    specialization: '',
    academicLevel: defaults.academicLevel ?? 'researcher',
    researchType: 'other',
    topic: '',
    problemStatement: '',
    objectives: '',
    researchQuestion: '',
    hypotheses: '',
    keywords: '',
    description: '',
    supervisor: '',
    institution: defaults.institution ?? '',
    startDate: '',
    targetCompletionDate: '',
    status: 'active',
    stage: 'discover',
  };
}

export function ProjectFormModal({
  open,
  mode,
  initialProject,
  submitting = false,
  defaultInstitution,
  defaultDiscipline,
  defaultAcademicLevel,
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const { locale } = useI18n();
  const [form, setForm] = useState<FormState>(() =>
    buildInitialState(initialProject, {
      institution: defaultInstitution,
      discipline: defaultDiscipline,
      academicLevel: defaultAcademicLevel,
    }),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(
        buildInitialState(mode === 'edit' ? initialProject : null, {
          institution: defaultInstitution,
          discipline: defaultDiscipline,
          academicLevel: defaultAcademicLevel,
        }),
      );
      setFieldErrors({});
      setSubmitError(null);
    }
  }, [open, mode, initialProject, defaultInstitution, defaultDiscipline, defaultAcademicLevel]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const copy = {
    en: {
      createTitle: 'Create Research Project',
      editTitle: 'Edit Research Project',
      subtitle: 'Define your study metadata, research framing, and schedule.',
      sectionCore: 'Core Information',
      sectionFraming: 'Research Framing',
      sectionLogistics: 'Supervision & Timeline',
      title: 'Project Title *',
      discipline: 'Discipline *',
      specialization: 'Specialization',
      academicLevel: 'Academic Level',
      researchType: 'Research Type',
      topic: 'Research Topic',
      problemStatement: 'Problem Statement',
      objectives: 'Objectives',
      researchQuestions: 'Research Questions',
      hypotheses: 'Hypotheses',
      keywords: 'Keywords (comma-separated)',
      description: 'Project Description',
      supervisor: 'Supervisor',
      institution: 'Institution',
      startDate: 'Start Date',
      targetCompletionDate: 'Target Completion Date',
      status: 'Status',
      stage: 'Lifecycle Stage',
      cancel: 'Cancel',
      saveCreate: 'Create Project',
      saveEdit: 'Save Changes',
      saving: 'Saving...',
      dateOrderError: 'Target completion date must be on or after the start date.',
    },
    fr: {
      createTitle: 'Créer un projet de recherche',
      editTitle: 'Modifier le projet de recherche',
      subtitle: 'Définissez les métadonnées, le cadre scientifique et le calendrier.',
      sectionCore: 'Informations générales',
      sectionFraming: 'Cadrage scientifique',
      sectionLogistics: 'Encadrement et calendrier',
      title: 'Titre du projet *',
      discipline: 'Discipline *',
      specialization: 'Spécialisation',
      academicLevel: 'Niveau académique',
      researchType: 'Type de recherche',
      topic: 'Sujet de recherche',
      problemStatement: 'Problématique',
      objectives: 'Objectifs',
      researchQuestions: 'Questions de recherche',
      hypotheses: 'Hypothèses',
      keywords: 'Mots-clés (séparés par des virgules)',
      description: 'Description du projet',
      supervisor: 'Directeur / Encadrant',
      institution: 'Institution',
      startDate: 'Date de début',
      targetCompletionDate: 'Date cible de fin',
      status: 'Statut',
      stage: 'Étape du cycle',
      cancel: 'Annuler',
      saveCreate: 'Créer le projet',
      saveEdit: 'Enregistrer',
      saving: 'Enregistrement...',
      dateOrderError: 'La date cible doit être postérieure ou égale à la date de début.',
    },
    ar: {
      createTitle: 'إنشاء مشروع بحثي',
      editTitle: 'تعديل المشروع البحثي',
      subtitle: 'حدد بيانات الدراسة والإطار البحثي والجدول الزمني.',
      sectionCore: 'المعلومات الأساسية',
      sectionFraming: 'الإطار البحثي',
      sectionLogistics: 'الإشراف والجدول الزمني',
      title: 'عنوان المشروع *',
      discipline: 'التخصص الرئيسي *',
      specialization: 'التخصص الدقيق',
      academicLevel: 'المستوى الأكاديمي',
      researchType: 'نوع البحث',
      topic: 'موضوع البحث',
      problemStatement: 'إشكالية البحث',
      objectives: 'الأهداف',
      researchQuestions: 'أسئلة البحث',
      hypotheses: 'الفرضيات',
      keywords: 'الكلمات المفتاحية (مفصولة بفواصل)',
      description: 'وصف المشروع',
      supervisor: 'المشرف الأكاديمي',
      institution: 'المؤسسة',
      startDate: 'تاريخ البدء',
      targetCompletionDate: 'تاريخ الإنجاز المستهدف',
      status: 'الحالة',
      stage: 'مرحلة البحث',
      cancel: 'إلغاء',
      saveCreate: 'إنشاء المشروع',
      saveEdit: 'حفظ التغييرات',
      saving: 'جارٍ الحفظ...',
      dateOrderError: 'يجب أن يكون تاريخ الإنجاز مساوياً لتاريخ البدء أو بعده.',
    },
  }[locale];

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    if (form.startDate && form.targetCompletionDate && form.targetCompletionDate < form.startDate) {
      setFieldErrors({ targetCompletionDate: copy.dateOrderError });
      return;
    }

    const candidate = {
      title: form.title,
      discipline: form.discipline,
      specialization: form.specialization || null,
      academicLevel: form.academicLevel,
      researchType: form.researchType,
      topic: form.topic || null,
      problemStatement: form.problemStatement || null,
      objectives: form.objectives || null,
      researchQuestion: form.researchQuestion || null,
      hypotheses: form.hypotheses || null,
      keywords: form.keywords || null,
      description: form.description || null,
      supervisor: form.supervisor || null,
      institution: form.institution || null,
      startDate: form.startDate || null,
      targetCompletionDate: form.targetCompletionDate || null,
      status: form.status,
      stage: form.stage,
    };

    const parsed = createProjectSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    try {
      await onSubmit(parsed.data);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save project.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1C30]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-modal-title"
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
            <h2 id="project-form-modal-title" className="text-lg font-semibold text-[#10253F]">
              {mode === 'create' ? copy.createTitle : copy.editTitle}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={copy.cancel}
            className="p-1.5 text-[#64748B] hover:text-[#10253F] rounded-md cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="overflow-y-auto px-6 py-5 space-y-7 flex-1">
            {submitError ? (
              <ErrorBanner message={submitError} onDismiss={() => setSubmitError(null)} />
            ) : null}

            <section className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                {copy.sectionCore}
              </h3>
              <Input
                label={copy.title}
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                error={fieldErrors['title']}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={copy.discipline}
                  value={form.discipline}
                  onChange={(e) => update('discipline', e.target.value)}
                  error={fieldErrors['discipline']}
                  required
                />
                <Input
                  label={copy.specialization}
                  value={form.specialization}
                  onChange={(e) => update('specialization', e.target.value)}
                  error={fieldErrors['specialization']}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label={copy.academicLevel}
                  value={form.academicLevel}
                  onChange={(e) => update('academicLevel', e.target.value as AcademicRole)}
                  options={ACADEMIC_LEVEL_VALUES.map((v) => ({
                    value: v,
                    label: getAcademicLevelLabel(locale, v),
                  }))}
                />
                <Select
                  label={copy.researchType}
                  value={form.researchType}
                  onChange={(e) => update('researchType', e.target.value as ResearchType)}
                  options={RESEARCH_TYPE_VALUES.map((v) => ({
                    value: v,
                    label: getResearchTypeLabel(locale, v),
                  }))}
                />
              </div>
              <Input
                label={copy.topic}
                value={form.topic}
                onChange={(e) => update('topic', e.target.value)}
                error={fieldErrors['topic']}
              />
              <Textarea
                label={copy.description}
                rows={3}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                error={fieldErrors['description']}
              />
            </section>

            <section className="space-y-4 pt-5 border-t border-[#EDF1F6]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                {copy.sectionFraming}
              </h3>
              <Textarea
                label={copy.problemStatement}
                rows={3}
                value={form.problemStatement}
                onChange={(e) => update('problemStatement', e.target.value)}
                error={fieldErrors['problemStatement']}
              />
              <Textarea
                label={copy.objectives}
                rows={3}
                value={form.objectives}
                onChange={(e) => update('objectives', e.target.value)}
                error={fieldErrors['objectives']}
              />
              <Textarea
                label={copy.researchQuestions}
                rows={3}
                value={form.researchQuestion}
                onChange={(e) => update('researchQuestion', e.target.value)}
                error={fieldErrors['researchQuestion']}
              />
              <Textarea
                label={copy.hypotheses}
                rows={2}
                value={form.hypotheses}
                onChange={(e) => update('hypotheses', e.target.value)}
                error={fieldErrors['hypotheses']}
              />
              <Input
                label={copy.keywords}
                value={form.keywords}
                onChange={(e) => update('keywords', e.target.value)}
                error={fieldErrors['keywords']}
              />
            </section>

            <section className="space-y-4 pt-5 border-t border-[#EDF1F6]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                {copy.sectionLogistics}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={copy.supervisor}
                  value={form.supervisor}
                  onChange={(e) => update('supervisor', e.target.value)}
                  error={fieldErrors['supervisor']}
                />
                <Input
                  label={copy.institution}
                  value={form.institution}
                  onChange={(e) => update('institution', e.target.value)}
                  error={fieldErrors['institution']}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  type="date"
                  label={copy.startDate}
                  value={form.startDate}
                  onChange={(e) => update('startDate', e.target.value)}
                  error={fieldErrors['startDate']}
                />
                <Input
                  type="date"
                  label={copy.targetCompletionDate}
                  value={form.targetCompletionDate}
                  onChange={(e) => update('targetCompletionDate', e.target.value)}
                  error={fieldErrors['targetCompletionDate']}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label={copy.status}
                  value={form.status}
                  onChange={(e) => update('status', e.target.value as ProjectStatus)}
                  options={PROJECT_STATUS_VALUES.map((v) => ({
                    value: v,
                    label: getProjectStatusLabel(locale, v),
                  }))}
                />
                <Select
                  label={copy.stage}
                  value={form.stage}
                  onChange={(e) => update('stage', e.target.value as ResearchLifecycleStage)}
                  options={STAGE_VALUES.map((v) => ({
                    value: v,
                    label: getStageLabel(locale, v),
                  }))}
                />
              </div>
            </section>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#DCE3EC] bg-[#F5F7FA] shrink-0 rounded-b-lg">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
              {copy.cancel}
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? copy.saving : mode === 'create' ? copy.saveCreate : copy.saveEdit}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
