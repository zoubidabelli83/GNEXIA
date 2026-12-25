import type {
  LiteratureReview,
  LiteratureReviewType,
  ReviewExtraction,
  ReviewRecord,
  ReviewStatus,
  ReviewSynthesisItem,
  ScreeningDecision,
  ScreeningStage,
  SupportedLocale,
  SynthesisCategory,
} from '../../types/index.ts';
import { computePrismaStats } from '../../utils/prismaCalculator.ts';

export const REVIEW_TYPE_VALUES: LiteratureReviewType[] = ['narrative', 'systematic', 'scoping'];
export const REVIEW_STATUS_VALUES: ReviewStatus[] = [
  'planning',
  'searching',
  'screening',
  'extracting',
  'synthesizing',
  'completed',
];
export const SCREENING_STAGE_VALUES: ScreeningStage[] = [
  'retrieved',
  'duplicate',
  'title',
  'abstract',
  'full_text',
  'included',
  'excluded',
];
export const SYNTHESIS_CATEGORY_VALUES: SynthesisCategory[] = [
  'theme',
  'subtheme',
  'similarity',
  'difference',
  'contradiction',
  'limitation',
  'trend',
];

export const REVIEW_TYPE_LABELS: Record<LiteratureReviewType, Record<SupportedLocale, string>> = {
  narrative: { en: 'Narrative review', fr: 'Revue narrative', ar: 'مراجعة سردية' },
  systematic: { en: 'Systematic review', fr: 'Revue systématique', ar: 'مراجعة منهجية' },
  scoping: { en: 'Scoping review', fr: 'Revue de la portée', ar: 'مراجعة استطلاعية' },
};

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, Record<SupportedLocale, string>> = {
  planning: { en: 'Planning', fr: 'Planification', ar: 'تخطيط' },
  searching: { en: 'Searching', fr: 'Recherche', ar: 'بحث' },
  screening: { en: 'Screening', fr: 'Sélection', ar: 'فرز' },
  extracting: { en: 'Extracting', fr: 'Extraction', ar: 'استخلاص' },
  synthesizing: { en: 'Synthesizing', fr: 'Synthèse', ar: 'تركيب' },
  completed: { en: 'Completed', fr: 'Terminée', ar: 'مكتملة' },
};

export const SCREENING_STAGE_LABELS: Record<ScreeningStage, Record<SupportedLocale, string>> = {
  retrieved: { en: 'Retrieved', fr: 'Identifiés', ar: 'السجلات المسترجعة' },
  duplicate: { en: 'Duplicates', fr: 'Doublons', ar: 'السجلات المكررة' },
  title: { en: 'Title screening', fr: 'Tri des titres', ar: 'فرز العناوين' },
  abstract: { en: 'Abstract screening', fr: 'Tri des résumés', ar: 'فرز الملخصات' },
  full_text: { en: 'Full-text eligibility', fr: 'Texte intégral', ar: 'أهلية النص الكامل' },
  included: { en: 'Included studies', fr: 'Études incluses', ar: 'الدراسات المقبولة' },
  excluded: { en: 'Excluded studies', fr: 'Études exclues', ar: 'الدراسات المستبعدة' },
};

export const DECISION_LABELS: Record<ScreeningDecision, Record<SupportedLocale, string>> = {
  pending: { en: 'Pending', fr: 'En attente', ar: 'قيد الانتظار' },
  include: { en: 'Include', fr: 'Inclure', ar: 'قبول' },
  exclude: { en: 'Exclude', fr: 'Exclure', ar: 'استبعاد' },
  maybe: { en: 'Maybe', fr: 'Incertain', ar: 'محتمل' },
};

export const SYNTHESIS_CATEGORY_LABELS: Record<SynthesisCategory, Record<SupportedLocale, string>> = {
  theme: { en: 'Theme', fr: 'Thème', ar: 'محور رئيسي' },
  subtheme: { en: 'Subtheme', fr: 'Sous-thème', ar: 'محور فرعي' },
  similarity: { en: 'Similarity', fr: 'Similarité', ar: 'أوجه التشابه' },
  difference: { en: 'Difference', fr: 'Différence', ar: 'أوجه الاختلاف' },
  contradiction: { en: 'Contradiction', fr: 'Contradiction', ar: 'التناقضات' },
  limitation: { en: 'Limitation', fr: 'Limite', ar: 'القيود' },
  trend: { en: 'Research trend', fr: 'Tendance', ar: 'الاتجاهات البحثية' },
};

export const DEFAULT_EXTRACTION_FIELDS: Array<{
  key: keyof Omit<ReviewExtraction, 'id' | 'reviewId' | 'recordId' | 'userId' | 'customFields' | 'updatedAt'>;
  label: string;
  multiline?: boolean;
}> = [
  { key: 'author', label: 'Author(s)' },
  { key: 'year', label: 'Year' },
  { key: 'country', label: 'Country' },
  { key: 'studyDesign', label: 'Study design' },
  { key: 'objectives', label: 'Objectives', multiline: true },
  { key: 'sample', label: 'Sample' },
  { key: 'population', label: 'Population' },
  { key: 'methods', label: 'Methods', multiline: true },
  { key: 'variables', label: 'Variables', multiline: true },
  { key: 'findings', label: 'Findings', multiline: true },
  { key: 'limitations', label: 'Limitations', multiline: true },
  { key: 'conclusions', label: 'Conclusions', multiline: true },
];

function csvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  let s = String(val);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportReviewRecordsCsv(
  review: LiteratureReview,
  records: ReviewRecord[],
  extractions: ReviewExtraction[],
): string {
  const extMap = new Map(extractions.map((e) => [e.recordId, e]));
  const customKeys = review.customExtractionFields;

  const headers = [
    'ID',
    'Title',
    'Authors',
    'Year',
    'Journal',
    'DOI',
    'Database',
    'Duplicate',
    'Stage',
    'Title Decision',
    'Abstract Decision',
    'Full-Text Decision',
    'Full-Text Reason',
    'Final Decision',
    'AI Advisory Suggestion',
    'Country',
    'Study Design',
    'Objectives',
    'Sample',
    'Population',
    'Methods',
    'Variables',
    'Findings',
    'Limitations',
    'Conclusions',
    ...customKeys.map((c) => c.label),
  ];

  const rows = records.map((r) => {
    const ext = extMap.get(r.id);
    return [
      csvCell(r.id),
      csvCell(r.title),
      csvCell(r.authors),
      csvCell(r.year),
      csvCell(r.journal),
      csvCell(r.doi),
      csvCell(r.sourceDatabase),
      csvCell(r.isDuplicate ? 'Yes' : 'No'),
      csvCell(r.currentStage),
      csvCell(r.titleDecision),
      csvCell(r.abstractDecision),
      csvCell(r.fullTextDecision),
      csvCell(r.fullTextReason),
      csvCell(r.finalDecision),
      csvCell(r.aiSuggestedDecision ?? ''),
      csvCell(ext?.country),
      csvCell(ext?.studyDesign),
      csvCell(ext?.objectives),
      csvCell(ext?.sample),
      csvCell(ext?.population),
      csvCell(ext?.methods),
      csvCell(ext?.variables),
      csvCell(ext?.findings),
      csvCell(ext?.limitations),
      csvCell(ext?.conclusions),
      ...customKeys.map((c) => csvCell(ext?.customFields?.[c.key] ?? '')),
    ].join(',');
  });

  return [headers.map(csvCell).join(','), ...rows].join('\n') + '\n';
}

export function buildReviewReportingMarkdown(
  review: LiteratureReview,
  records: ReviewRecord[],
  extractions: ReviewExtraction[],
  synthesis: ReviewSynthesisItem[],
): string {
  const stats = computePrismaStats(records);
  const included = records.filter((r) => !r.isDuplicate && r.currentStage === 'included');
  const extMap = new Map(extractions.map((e) => [e.recordId, e]));

  const lines: string[] = [
    `# ${review.title}`,
    `Review type: ${REVIEW_TYPE_LABELS[review.reviewType].en} | Status: ${REVIEW_STATUS_LABELS[review.status].en}`,
    `Discipline: ${review.discipline}`,
    review.projectTitle ? `Linked project: ${review.projectTitle}` : '',
    `Exported: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## Research Question',
    review.researchQuestion,
    '',
    '## Protocol & Eligibility Criteria',
    review.scope ? `- **Scope:** ${review.scope}` : '',
    review.dateRangeStart || review.dateRangeEnd
      ? `- **Date range:** ${review.dateRangeStart || 'Any'} to ${review.dateRangeEnd || 'Any'}`
      : '',
    review.databases.length ? `- **Databases:** ${review.databases.join(', ')}` : '',
    review.keywords ? `- **Keywords:** ${review.keywords}` : '',
    review.searchStrategy ? `- **Primary search strategy:** \`${review.searchStrategy}\`` : '',
    `- **Inclusion criteria:** ${review.inclusionCriteria || 'Not recorded'}`,
    `- **Exclusion criteria:** ${review.exclusionCriteria || 'Not recorded'}`,
    '',
    '## PRISMA Flow Counts (Computed Directly From Recorded Screening Data)',
    `- Records identified: **${stats.identifiedTotal}**`,
    `- Duplicate records removed: **${stats.duplicatesRemoved}**`,
    `- Records screened: **${stats.recordsScreened}**`,
    `- Excluded at title screening: **${stats.titleExcluded}**`,
    `- Records entering abstract screening: **${stats.abstractScreened}**`,
    `- Excluded at abstract screening: **${stats.abstractExcluded}**`,
    `- Full-text reports assessed: **${stats.fullTextAssessed}**`,
    `- Excluded at full-text eligibility: **${stats.fullTextExcluded}**`,
    `- Studies included in review: **${stats.studiesIncluded}**`,
    `- Records awaiting final decision: **${stats.awaitingDecision}**`,
    '',
  ].filter((l) => l !== '');

  const reasonEntries = Object.entries(stats.fullTextExclusionReasons);
  if (reasonEntries.length > 0) {
    lines.push('### Full-Text Exclusion Reasons');
    for (const [reason, count] of reasonEntries) {
      lines.push(`- ${reason}: ${count}`);
    }
    lines.push('');
  }

  lines.push('## Included Studies & Key Extractions');
  if (included.length === 0) {
    lines.push('_No studies marked as included yet._', '');
  } else {
    included.forEach((rec, idx) => {
      const ext = extMap.get(rec.id);
      lines.push(
        `### ${idx + 1}. ${rec.title}${rec.year ? ` (${rec.year})` : ''}`,
        `${rec.authors || 'Authors not listed'}${rec.doi ? ` · DOI: ${rec.doi}` : ''}`,
      );
      if (ext?.country) lines.push(`- **Country:** ${ext.country}`);
      if (ext?.studyDesign) lines.push(`- **Study design:** ${ext.studyDesign}`);
      if (ext?.sample) lines.push(`- **Sample:** ${ext.sample}`);
      if (ext?.findings) lines.push(`- **Findings:** ${ext.findings}`);
      if (ext?.limitations) lines.push(`- **Limitations:** ${ext.limitations}`);
      if (ext?.conclusions) lines.push(`- **Conclusions:** ${ext.conclusions}`);
      lines.push('');
    });
  }

  lines.push('## Evidence Synthesis');
  if (synthesis.length === 0) {
    lines.push('_No synthesis themes or findings recorded yet._');
  } else {
    for (const item of synthesis) {
      lines.push(
        `- **[${SYNTHESIS_CATEGORY_LABELS[item.category].en}] ${item.title}**${item.description ? `: ${item.description}` : ''}`,
      );
    }
  }

  return lines.join('\n') + '\n';
}
