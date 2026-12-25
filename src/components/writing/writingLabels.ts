import type {
  AcademicDocumentType,
  CitationStyle,
  SupportedLocale,
  WritingAiAction,
  WritingDocumentStatus,
} from '../../types/index.ts';

export const ACADEMIC_DOCUMENT_TYPES: AcademicDocumentType[] = [
  'research_proposal',
  'thesis',
  'dissertation',
  'research_article',
  'literature_review',
  'systematic_review',
  'scoping_review',
  'research_report',
  'conference_paper',
  'abstract',
  'introduction',
  'methodology',
  'results',
  'discussion',
  'conclusion',
];

export const WRITING_STATUS_VALUES: WritingDocumentStatus[] = [
  'draft',
  'in_review',
  'final',
  'archived',
];

export const CITATION_STYLE_OPTIONS: Array<{ value: CitationStyle; label: string }> = [
  { value: 'apa', label: 'APA 7th edition' },
  { value: 'mla', label: 'MLA' },
  { value: 'chicago', label: 'Chicago' },
  { value: 'harvard', label: 'Harvard' },
  { value: 'ieee', label: 'IEEE' },
  { value: 'vancouver', label: 'Vancouver' },
];

export const DOC_TYPE_LABELS: Record<AcademicDocumentType, Record<SupportedLocale, string>> = {
  research_proposal: { en: 'Research proposal', fr: 'Proposition de recherche', ar: 'مقترح بحثي' },
  thesis: { en: 'Thesis', fr: 'Mémoire / Thèse', ar: 'أطروحة' },
  dissertation: { en: 'Dissertation', fr: 'Dissertation doctorale', ar: 'رسالة علمية' },
  research_article: { en: 'Research article', fr: 'Article scientifique', ar: 'مقال بحثي' },
  literature_review: { en: 'Literature review', fr: 'Revue de littérature', ar: 'مراجعة أدبيات' },
  systematic_review: { en: 'Systematic review', fr: 'Revue systématique', ar: 'مراجعة منهجية' },
  scoping_review: { en: 'Scoping review', fr: 'Revue de portée', ar: 'مراجعة استطلاعية' },
  research_report: { en: 'Research report', fr: 'Rapport de recherche', ar: 'تقرير بحثي' },
  conference_paper: { en: 'Conference paper', fr: 'Communication de conférence', ar: 'ورقة مؤتمر' },
  abstract: { en: 'Abstract', fr: 'Résumé', ar: 'ملخص' },
  introduction: { en: 'Introduction', fr: 'Introduction', ar: 'مقدمة' },
  methodology: { en: 'Methodology', fr: 'Méthodologie', ar: 'المنهجية' },
  results: { en: 'Results', fr: 'Résultats', ar: 'النتائج' },
  discussion: { en: 'Discussion', fr: 'Discussion', ar: 'المناقشة' },
  conclusion: { en: 'Conclusion', fr: 'Conclusion', ar: 'الخاتمة' },
};

export const STATUS_LABELS: Record<WritingDocumentStatus, Record<SupportedLocale, string>> = {
  draft: { en: 'Draft', fr: 'Brouillon', ar: 'مسودة' },
  in_review: { en: 'In review', fr: 'En révision', ar: 'قيد المراجعة' },
  final: { en: 'Final', fr: 'Final', ar: 'نهائي' },
  archived: { en: 'Archived', fr: 'Archivé', ar: 'مؤرشف' },
};

export const AI_ACTION_GROUPS: Array<{
  groupLabel: string;
  actions: Array<{ value: WritingAiAction; label: string; hint: string }>;
}> = [
  {
    groupLabel: 'Style & Precision',
    actions: [
      { value: 'improve_style', label: 'Improve academic style', hint: 'Formal, publication-grade tone' },
      { value: 'rewrite', label: 'Rewrite paragraph', hint: 'Fresh phrasing, same meaning' },
      { value: 'simplify', label: 'Simplify language', hint: 'Clearer, more accessible prose' },
      { value: 'improve_clarity', label: 'Improve clarity', hint: 'Remove ambiguity and clutter' },
      { value: 'correct_grammar', label: 'Correct grammar', hint: 'Fix grammar and punctuation' },
    ],
  },
  {
    groupLabel: 'Length & Flow',
    actions: [
      { value: 'expand', label: 'Expand explanation', hint: 'Elaborate concepts carefully' },
      { value: 'shorten', label: 'Shorten text', hint: 'Tighten wording concisely' },
      { value: 'improve_coherence', label: 'Improve coherence', hint: 'Stronger argument order' },
      { value: 'improve_cohesion', label: 'Improve cohesion', hint: 'Smoother transitions' },
      { value: 'identify_repetition', label: 'Identify repetition', hint: 'Flag repeated terms or points' },
    ],
  },
  {
    groupLabel: 'Structure & Language',
    actions: [
      { value: 'generate_outline', label: 'Generate outline', hint: 'Section-by-section blueprint' },
      { value: 'suggest_headings', label: 'Suggest headings', hint: 'Structured academic headings' },
      { value: 'summarize', label: 'Summarize section', hint: 'Concise factual recap' },
      { value: 'translate', label: 'Translate (EN / FR / AR)', hint: 'Academic translation' },
    ],
  },
];

export const ALL_AI_ACTIONS = AI_ACTION_GROUPS.flatMap((g) => g.actions);

export function getStarterTemplateHtml(docType: AcademicDocumentType): string {
  switch (docType) {
    case 'research_proposal':
      return '<h2>1. Background and Problem Statement</h2><p></p><h2>2. Research Objectives and Questions</h2><p></p><h2>3. Literature Overview</h2><p></p><h2>4. Proposed Methodology</h2><p></p><h2>5. Ethical Considerations and Timeline</h2><p></p>';
    case 'thesis':
    case 'dissertation':
      return '<h1>Abstract</h1><p></p><h1>Chapter 1: Introduction</h1><p></p><h1>Chapter 2: Literature Review</h1><p></p><h1>Chapter 3: Methodology</h1><p></p><h1>Chapter 4: Results</h1><p></p><h1>Chapter 5: Discussion and Conclusion</h1><p></p>';
    case 'systematic_review':
      return '<h2>Abstract</h2><p></p><h2>1. Rationale and Review Question</h2><p></p><h2>2. Search Strategy and Eligibility Criteria</h2><p></p><h2>3. Study Selection (PRISMA)</h2><p></p><h2>4. Data Extraction and Synthesis</h2><p></p><h2>5. Discussion and Limitations</h2><p></p><h2>6. Conclusion</h2><p></p>';
    case 'scoping_review':
      return '<h2>Abstract</h2><p></p><h2>1. Introduction and Objectives</h2><p></p><h2>2. Protocol and Search Scope</h2><p></p><h2>3. Charting the Evidence</h2><p></p><h2>4. Summary of Mapped Concepts</h2><p></p><h2>5. Knowledge Gaps and Conclusion</h2><p></p>';
    case 'literature_review':
      return '<h2>1. Introduction and Scope</h2><p></p><h2>2. Thematic Synthesis</h2><p></p><h2>3. Key Debates and Methodological Trends</h2><p></p><h2>4. Identified Limitations and Gaps</h2><p></p><h2>5. Summary</h2><p></p>';
    case 'research_article':
    case 'conference_paper':
      return '<h2>Abstract</h2><p></p><h2>1. Introduction</h2><p></p><h2>2. Methods</h2><p></p><h2>3. Results</h2><p></p><h2>4. Discussion</h2><p></p><h2>5. Conclusion</h2><p></p>';
    case 'research_report':
      return '<h2>Executive Summary</h2><p></p><h2>1. Purpose and Context</h2><p></p><h2>2. Methodology</h2><p></p><h2>3. Key Findings</h2><p></p><h2>4. Recommendations</h2><p></p>';
    case 'abstract':
      return '<h3>Background</h3><p></p><h3>Objective</h3><p></p><h3>Methods</h3><p></p><h3>Results</h3><p></p><h3>Conclusion</h3><p></p>';
    case 'introduction':
      return '<h2>Context and Significance</h2><p></p><h2>Current Knowledge and Gap</h2><p></p><h2>Study Aim and Questions</h2><p></p>';
    case 'methodology':
      return '<h2>Research Design and Approach</h2><p></p><h2>Population and Sampling</h2><p></p><h2>Data Collection Instruments</h2><p></p><h2>Data Analysis Plan</h2><p></p><h2>Validity, Reliability, and Ethics</h2><p></p>';
    case 'results':
      return '<h2>Sample Characteristics</h2><p></p><h2>Primary Findings</h2><p></p><h2>Secondary Analyses</h2><p></p>';
    case 'discussion':
      return '<h2>Summary of Key Findings</h2><p></p><h2>Comparison with Prior Scholarship</h2><p></p><h2>Implications</h2><p></p><h2>Limitations</h2><p></p>';
    case 'conclusion':
      return '<h2>Synthesis of Contributions</h2><p></p><h2>Practical Recommendations</h2><p></p><h2>Directions for Future Research</h2><p></p>';
  }
}
