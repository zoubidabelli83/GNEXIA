import type {
  AcademicRole,
  DocumentType,
  ProjectStatus,
  ResearchLifecycleStage,
  ResearchType,
  SupportedLocale,
  TaskPriority,
  TaskStatus,
} from '../../types/index.ts';

export const RESEARCH_TYPE_VALUES: ResearchType[] = [
  'quantitative',
  'qualitative',
  'mixed_methods',
  'experimental',
  'systematic_review',
  'scoping_review',
  'narrative_review',
  'meta_analysis',
  'other',
];

export const PROJECT_STATUS_VALUES: ProjectStatus[] = [
  'active',
  'draft',
  'under_review',
  'archived',
];

export const STAGE_VALUES: ResearchLifecycleStage[] = [
  'discover',
  'analyse',
  'write',
  'publish',
];

export const ACADEMIC_LEVEL_VALUES: AcademicRole[] = [
  'undergraduate',
  'masters',
  'phd',
  'researcher',
  'supervisor',
  'institution',
];

export const TASK_PRIORITY_VALUES: TaskPriority[] = ['low', 'medium', 'high'];
export const TASK_STATUS_VALUES: TaskStatus[] = ['todo', 'in_progress', 'completed'];
export const DOCUMENT_TYPE_VALUES: DocumentType[] = [
  'outline',
  'draft',
  'review',
  'submission',
  'other',
];

const RESEARCH_TYPE_LABELS: Record<SupportedLocale, Record<ResearchType, string>> = {
  en: {
    quantitative: 'Quantitative',
    qualitative: 'Qualitative',
    mixed_methods: 'Mixed Methods',
    experimental: 'Experimental',
    systematic_review: 'Systematic Review',
    scoping_review: 'Scoping Review',
    narrative_review: 'Narrative Review',
    meta_analysis: 'Meta-Analysis',
    other: 'Other',
  },
  fr: {
    quantitative: 'Quantitative',
    qualitative: 'Qualitative',
    mixed_methods: 'Méthodes mixtes',
    experimental: 'Expérimentale',
    systematic_review: 'Revue systématique',
    scoping_review: 'Revue exploratoire',
    narrative_review: 'Revue narrative',
    meta_analysis: 'Méta-analyse',
    other: 'Autre',
  },
  ar: {
    quantitative: 'كمي',
    qualitative: 'نوعي',
    mixed_methods: 'مناهج مختلطة',
    experimental: 'تجريبي',
    systematic_review: 'مراجعة منهجية',
    scoping_review: 'مراجعة استطلاعية',
    narrative_review: 'مراجعة سردية',
    meta_analysis: 'تحليل تلوي',
    other: 'أخرى',
  },
};

const PROJECT_STATUS_LABELS: Record<SupportedLocale, Record<ProjectStatus, string>> = {
  en: {
    active: 'Active',
    draft: 'Draft',
    under_review: 'Under Review',
    archived: 'Archived',
  },
  fr: {
    active: 'Actif',
    draft: 'Brouillon',
    under_review: 'En révision',
    archived: 'Archivé',
  },
  ar: {
    active: 'نشط',
    draft: 'مسودة',
    under_review: 'قيد المراجعة',
    archived: 'مؤرشف',
  },
};

const STAGE_LABELS: Record<SupportedLocale, Record<ResearchLifecycleStage, string>> = {
  en: {
    discover: 'Discover',
    analyse: 'Analyse',
    write: 'Write',
    publish: 'Publish',
  },
  fr: {
    discover: 'Découvrir',
    analyse: 'Analyser',
    write: 'Rédiger',
    publish: 'Publier',
  },
  ar: {
    discover: 'اكتشف',
    analyse: 'حلّل',
    write: 'اكتب',
    publish: 'انشر',
  },
};

const ACADEMIC_LEVEL_LABELS: Record<SupportedLocale, Record<AcademicRole, string>> = {
  en: {
    undergraduate: 'Undergraduate',
    masters: "Master's",
    phd: 'PhD Candidate',
    researcher: 'Researcher',
    supervisor: 'Supervisor',
    institution: 'Institution',
  },
  fr: {
    undergraduate: 'Licence',
    masters: 'Master',
    phd: 'Doctorant',
    researcher: 'Chercheur',
    supervisor: 'Directeur de thèse',
    institution: 'Institution',
  },
  ar: {
    undergraduate: 'بكالوريوس',
    masters: 'ماجستير',
    phd: 'طالب دكتوراه',
    researcher: 'باحث',
    supervisor: 'مشرف أكاديمي',
    institution: 'مؤسسة',
  },
};

const TASK_PRIORITY_LABELS: Record<SupportedLocale, Record<TaskPriority, string>> = {
  en: { low: 'Low', medium: 'Medium', high: 'High' },
  fr: { low: 'Faible', medium: 'Moyenne', high: 'Haute' },
  ar: { low: 'منخفضة', medium: 'متوسطة', high: 'عالية' },
};

const TASK_STATUS_LABELS: Record<SupportedLocale, Record<TaskStatus, string>> = {
  en: { todo: 'To Do', in_progress: 'In Progress', completed: 'Completed' },
  fr: { todo: 'À faire', in_progress: 'En cours', completed: 'Terminée' },
  ar: { todo: 'قيد الانتظار', in_progress: 'قيد التنفيذ', completed: 'مكتملة' },
};

const DOCUMENT_TYPE_LABELS: Record<SupportedLocale, Record<DocumentType, string>> = {
  en: {
    outline: 'Outline',
    draft: 'Draft',
    review: 'Review',
    submission: 'Submission',
    other: 'Other',
  },
  fr: {
    outline: 'Plan',
    draft: 'Brouillon',
    review: 'Revue',
    submission: 'Soumission',
    other: 'Autre',
  },
  ar: {
    outline: 'مخطط',
    draft: 'مسودة',
    review: 'مراجعة',
    submission: 'نسخة تسليم',
    other: 'أخرى',
  },
};

export function getResearchTypeLabel(locale: SupportedLocale, value: ResearchType): string {
  return RESEARCH_TYPE_LABELS[locale][value] ?? value;
}

export function getProjectStatusLabel(locale: SupportedLocale, value: ProjectStatus): string {
  return PROJECT_STATUS_LABELS[locale][value] ?? value;
}

export function getStageLabel(locale: SupportedLocale, value: ResearchLifecycleStage): string {
  return STAGE_LABELS[locale][value] ?? value;
}

export function getAcademicLevelLabel(locale: SupportedLocale, value: AcademicRole): string {
  return ACADEMIC_LEVEL_LABELS[locale][value] ?? value;
}

export function getTaskPriorityLabel(locale: SupportedLocale, value: TaskPriority): string {
  return TASK_PRIORITY_LABELS[locale][value] ?? value;
}

export function getTaskStatusLabel(locale: SupportedLocale, value: TaskStatus): string {
  return TASK_STATUS_LABELS[locale][value] ?? value;
}

export function getDocumentTypeLabel(locale: SupportedLocale, value: DocumentType): string {
  return DOCUMENT_TYPE_LABELS[locale][value] ?? value;
}

export function formatActivityAction(locale: SupportedLocale, action: string): string {
  const map: Record<SupportedLocale, Record<string, string>> = {
    en: {
      created_project: 'Created project',
      updated_project: 'Updated project',
      duplicated_project: 'Duplicated project',
      archived_project: 'Archived project',
      deleted_project: 'Deleted project',
      created_task: 'Added task',
      updated_task: 'Updated task',
      completed_task: 'Completed task',
      deleted_task: 'Removed task',
      saved_reference: 'Saved reference',
      created_note: 'Added note',
      created_document: 'Created document',
    },
    fr: {
      created_project: 'Projet créé',
      updated_project: 'Projet mis à jour',
      duplicated_project: 'Projet dupliqué',
      archived_project: 'Projet archivé',
      deleted_project: 'Projet supprimé',
      created_task: 'Tâche ajoutée',
      updated_task: 'Tâche mise à jour',
      completed_task: 'Tâche terminée',
      deleted_task: 'Tâche supprimée',
      saved_reference: 'Référence enregistrée',
      created_note: 'Note ajoutée',
      created_document: 'Document créé',
    },
    ar: {
      created_project: 'تم إنشاء مشروع',
      updated_project: 'تم تحديث مشروع',
      duplicated_project: 'تم نسخ مشروع',
      archived_project: 'تمت أرشفة مشروع',
      deleted_project: 'تم حذف مشروع',
      created_task: 'تمت إضافة مهمة',
      updated_task: 'تم تحديث مهمة',
      completed_task: 'تم إنجاز مهمة',
      deleted_task: 'تم حذف مهمة',
      saved_reference: 'تم حفظ مرجع',
      created_note: 'تمت إضافة ملاحظة',
      created_document: 'تم إنشاء مستند',
    },
  };
  return map[locale][action] ?? action.replace(/_/g, ' ');
}

export function formatShortDate(raw: string | null | undefined, locale: SupportedLocale): string {
  if (!raw) return '';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  const intlLocale = locale === 'fr' ? 'fr-FR' : locale === 'ar' ? 'ar' : 'en-GB';
  return new Intl.DateTimeFormat(intlLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
