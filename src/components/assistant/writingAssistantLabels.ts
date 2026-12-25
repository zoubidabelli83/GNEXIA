import type { ScientificWritingAction, SupportedLocale } from '../../types/index.ts';

export interface WritingActionMeta {
  value: ScientificWritingAction;
  group: 'language' | 'argumentation' | 'sections';
  label: Record<SupportedLocale, string>;
  hint: Record<SupportedLocale, string>;
}

export const WRITING_ACTION_GROUPS: Record<
  'language' | 'argumentation' | 'sections',
  Record<SupportedLocale, string>
> = {
  language: {
    en: 'Language & Style',
    fr: 'Langue et style',
    ar: 'اللغة والأسلوب',
  },
  argumentation: {
    en: 'Structure & Argumentation',
    fr: 'Structure et argumentation',
    ar: 'البناء والحجاج العلمي',
  },
  sections: {
    en: 'Research Sections & Elements',
    fr: 'Sections et éléments scientifiques',
    ar: 'أقسام البحث وعناصره',
  },
};

export const SCIENTIFIC_WRITING_ACTIONS: WritingActionMeta[] = [
  {
    value: 'vocabulary',
    group: 'language',
    label: {
      en: 'Academic vocabulary enhancement',
      fr: 'Enrichir le lexique académique',
      ar: 'تحسين المفردات الأكاديمية',
    },
    hint: {
      en: 'Replace vague words with precise scholarly terms.',
      fr: 'Remplacer les termes vagues par un vocabulaire précis.',
      ar: 'استبدال العبارات العامة بمصطلحات علمية دقيقة.',
    },
  },
  {
    value: 'formal_tone',
    group: 'language',
    label: {
      en: 'Formal academic tone',
      fr: 'Ton académique formel',
      ar: 'الأسلوب الأكاديمي الرسمي',
    },
    hint: {
      en: 'Remove colloquialisms and strengthen objectivity.',
      fr: 'Supprimer les tournures familières et renforcer l’objectivité.',
      ar: 'إزالة التعبيرات العامية وتعزيز الموضوعية.',
    },
  },
  {
    value: 'sentence_structure',
    group: 'language',
    label: {
      en: 'Sentence structure improvement',
      fr: 'Améliorer la syntaxe des phrases',
      ar: 'تحسين بنية الجمل',
    },
    hint: {
      en: 'Balance clause lengths and refine syntactic flow.',
      fr: 'Équilibrer les propositions et fluidifier la syntaxe.',
      ar: 'موازنة طول الجمل وتحسين سلاسة التركيب.',
    },
  },
  {
    value: 'grammar',
    group: 'language',
    label: {
      en: 'Grammar correction',
      fr: 'Correction grammaticale',
      ar: 'التصحيح النحوي والإملائي',
    },
    hint: {
      en: 'Fix agreement, tense, punctuation, and articles.',
      fr: 'Corriger accords, temps, ponctuation et déterminants.',
      ar: 'تصحيح المطابقة والأزمنة وعلامات الترقيم.',
    },
  },
  {
    value: 'paraphrase',
    group: 'language',
    label: {
      en: 'Academic paraphrasing',
      fr: 'Reformulation académique',
      ar: 'إعادة الصياغة الأكاديمية',
    },
    hint: {
      en: 'Restructure phrasing faithfully without shifting meaning.',
      fr: 'Restructurer fidèlement sans altérer le sens initial.',
      ar: 'إعادة صياغة النص بأمانة دون تغيير المعنى.',
    },
  },
  {
    value: 'conciseness',
    group: 'language',
    label: {
      en: 'Conciseness',
      fr: 'Concision',
      ar: 'الإيجاز والتركيز',
    },
    hint: {
      en: 'Cut wordiness and redundancy while keeping substance.',
      fr: 'Réduire les redondances tout en gardant le fond.',
      ar: 'حذف الحشو والتكرار مع حفظ الجوهر.',
    },
  },
  {
    value: 'clarity',
    group: 'language',
    label: {
      en: 'Clarity',
      fr: 'Clarté',
      ar: 'الوضوح والدقة',
    },
    hint: {
      en: 'Disambiguate references and sharpen claims.',
      fr: 'Lever les ambiguïtés et préciser les énoncés.',
      ar: 'إزالة الغموض وتحديد المعاني بدقة.',
    },
  },
  {
    value: 'coherence',
    group: 'argumentation',
    label: {
      en: 'Coherence',
      fr: 'Cohérence',
      ar: 'التماسك المنطقي',
    },
    hint: {
      en: 'Strengthen logical progression across ideas.',
      fr: 'Renforcer la progression logique des idées.',
      ar: 'تعزيز التسلسل المنطقي بين الأفكار.',
    },
  },
  {
    value: 'cohesion',
    group: 'argumentation',
    label: {
      en: 'Cohesion',
      fr: 'Cohésion',
      ar: 'الربط والاتساق النصي',
    },
    hint: {
      en: 'Improve transitions and links between sentences.',
      fr: 'Améliorer transitions et liens entre phrases.',
      ar: 'تحسين أدوات الربط والانتقال بين الجمل.',
    },
  },
  {
    value: 'critical_argumentation',
    group: 'argumentation',
    label: {
      en: 'Critical argumentation',
      fr: 'Argumentation critique',
      ar: 'الحجاج النقدي',
    },
    hint: {
      en: 'Separate evidence from interpretation and note nuance.',
      fr: 'Distinguer faits et interprétation avec nuance.',
      ar: 'التمييز بين الأدلة والتفسير وإبراز التوازن.',
    },
  },
  {
    value: 'hedging',
    group: 'argumentation',
    label: {
      en: 'Hedging',
      fr: 'Nuance et prudence (hedging)',
      ar: 'التحفظ الأكاديمي الموزون',
    },
    hint: {
      en: 'Calibrate certainty with cautious academic phrasing.',
      fr: 'Ajuster le degré de certitude avec prudence.',
      ar: 'ضبط درجة اليقين بصياغات علمية متزنة.',
    },
  },
  {
    value: 'report_findings',
    group: 'sections',
    label: {
      en: 'Reporting research findings',
      fr: 'Présenter des résultats',
      ar: 'عرض النتائج البحثية',
    },
    hint: {
      en: 'Present observations neutrally and clearly.',
      fr: 'Exposer les observations de manière neutre.',
      ar: 'تقديم الملاحظات والبيانات بموضوعية ووضوح.',
    },
  },
  {
    value: 'discuss_results',
    group: 'sections',
    label: {
      en: 'Discussing results',
      fr: 'Discuter les résultats',
      ar: 'مناقشة النتائج',
    },
    hint: {
      en: 'Interpret findings carefully with alternative explanations.',
      fr: 'Interpréter les résultats et les pistes alternatives.',
      ar: 'تفسير النتائج وطرح التفسيرات المحتملة.',
    },
  },
  {
    value: 'compare_studies',
    group: 'sections',
    label: {
      en: 'Comparing previous studies',
      fr: 'Comparer des études antérieures',
      ar: 'مقارنة الدراسات السابقة',
    },
    hint: {
      en: 'Frame convergence and divergence without inventing sources.',
      fr: 'Situer convergences et divergences sans inventer de sources.',
      ar: 'بيان أوجه الاتفاق والاختلاف دون اختلاق مراجع.',
    },
  },
  {
    value: 'express_limitations',
    group: 'sections',
    label: {
      en: 'Expressing limitations',
      fr: 'Exprimer les limites',
      ar: 'التعبير عن قيود الدراسة',
    },
    hint: {
      en: 'State methodological or scope limits constructively.',
      fr: 'Formuler les limites de manière rigoureuse et constructive.',
      ar: 'عرض القيود المنهجية بصياغة علمية بنّاءة.',
    },
  },
  {
    value: 'write_implications',
    group: 'sections',
    label: {
      en: 'Writing implications',
      fr: 'Rédiger les implications',
      ar: 'صياغة الدلالات والتطبيقات',
    },
    hint: {
      en: 'Articulate grounded theoretical or practical takeaways.',
      fr: 'Formuler des retombées théoriques ou pratiques mesurées.',
      ar: 'تحديد الآثار النظرية أو العملية المرتبطة بالنص.',
    },
  },
  {
    value: 'write_abstract',
    group: 'sections',
    label: {
      en: 'Writing abstracts',
      fr: 'Rédiger un résumé (abstract)',
      ar: 'كتابة الملخص العلمي',
    },
    hint: {
      en: 'Distill context, method, findings, and takeaway.',
      fr: 'Condenser contexte, méthode, résultats et apport.',
      ar: 'تكثيف السياق والمنهج والنتائج والخلاصة.',
    },
  },
  {
    value: 'write_title',
    group: 'sections',
    label: {
      en: 'Writing titles',
      fr: 'Rédiger un titre',
      ar: 'صياغة عنوان علمي',
    },
    hint: {
      en: 'Draft accurate, informative academic title options.',
      fr: 'Proposer des titres précis et informatifs.',
      ar: 'اقتراح عناوين أكاديمية دقيقة ومعبرة.',
    },
  },
  {
    value: 'write_keywords',
    group: 'sections',
    label: {
      en: 'Writing keywords',
      fr: 'Choisir des mots-clés',
      ar: 'اختيار الكلمات المفتاحية',
    },
    hint: {
      en: 'Extract discoverable scholarly terms from your text.',
      fr: 'Sélectionner des descripteurs pertinents pour l’indexation.',
      ar: 'استخلاص كلمات مفتاحية دقيقة قابلة للفهرسة.',
    },
  },
];

export function getActionLabel(action: ScientificWritingAction, locale: SupportedLocale): string {
  return SCIENTIFIC_WRITING_ACTIONS.find((a) => a.value === action)?.label[locale] ?? action;
}
