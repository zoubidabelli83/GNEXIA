import type {
  DataAnalysisMethod,
  DataCollectionMethod,
  EvidenceStrength,
  GapCategory,
  MethodologyPlan,
  ProposedGapDraft,
  ResearchApproach,
  ResearchDesign,
  ResearchGapItem,
  ResearchPhilosophy,
  SupportedLocale,
} from '../../types/index.ts';

export const GAP_CATEGORY_VALUES: GapCategory[] = [
  'underexplored',
  'contradictory',
  'methodological',
  'geographic',
  'population',
  'theoretical',
  'emerging',
];

export const EVIDENCE_STRENGTH_VALUES: EvidenceStrength[] = [
  'limited',
  'emerging',
  'moderate',
  'strong',
];

export const RESEARCH_DESIGN_VALUES: ResearchDesign[] = [
  'quantitative',
  'qualitative',
  'mixed_methods',
  'experimental',
  'descriptive',
  'correlational',
  'case_study',
];

export const RESEARCH_PHILOSOPHY_VALUES: ResearchPhilosophy[] = [
  'positivism',
  'interpretivism',
  'pragmatism',
];

export const RESEARCH_APPROACH_VALUES: ResearchApproach[] = [
  'deductive',
  'inductive',
  'abductive',
];

export const DATA_COLLECTION_VALUES: DataCollectionMethod[] = [
  'questionnaire',
  'interview',
  'observation',
  'experiment',
  'document_analysis',
];

export const DATA_ANALYSIS_VALUES: DataAnalysisMethod[] = [
  'statistical',
  'thematic',
  'content',
  'comparative',
  'mixed',
];

export const GAP_CATEGORY_LABELS: Record<GapCategory, Record<SupportedLocale, string>> = {
  underexplored: { en: 'Underexplored topic', fr: 'Sujet peu exploré', ar: 'موضوع قليل الاستكشاف' },
  contradictory: { en: 'Contradictory findings', fr: 'Résultats contradictoires', ar: 'نتائج متعارضة' },
  methodological: { en: 'Methodological gap', fr: 'Lacune méthodologique', ar: 'فجوة منهجية' },
  geographic: { en: 'Geographic gap', fr: 'Lacune géographique', ar: 'فجوة جغرافية' },
  population: { en: 'Population gap', fr: 'Lacune de population', ar: 'فجوة في مجتمع الدراسة' },
  theoretical: { en: 'Theoretical gap', fr: 'Lacune théorique', ar: 'فجوة نظرية' },
  emerging: { en: 'Emerging direction', fr: 'Piste émergente', ar: 'اتجاه بحثي ناشئ' },
};

export const EVIDENCE_STRENGTH_LABELS: Record<EvidenceStrength, Record<SupportedLocale, string>> = {
  limited: {
    en: 'Limited (exploratory)',
    fr: 'Limitée (exploratoire)',
    ar: 'محدودة (استكشافية)',
  },
  emerging: { en: 'Emerging', fr: 'Émergente', ar: 'ناشئة' },
  moderate: { en: 'Moderate', fr: 'Modérée', ar: 'متوسطة' },
  strong: { en: 'Strong (check sources)', fr: 'Forte (à vérifier)', ar: 'قوية (تُراجع المصادر)' },
};

export const DESIGN_META: Record<
  ResearchDesign,
  { label: Record<SupportedLocale, string>; brief: Record<SupportedLocale, string> }
> = {
  quantitative: {
    label: { en: 'Quantitative', fr: 'Quantitative', ar: 'كمّي' },
    brief: {
      en: 'Tests relationships or hypotheses using structured numeric measurements.',
      fr: 'Teste des relations ou hypothèses via des mesures numériques structurées.',
      ar: 'يختبر العلاقات أو الفرضيات عبر قياسات رقمية منظمة.',
    },
  },
  qualitative: {
    label: { en: 'Qualitative', fr: 'Qualitative', ar: 'نوعي' },
    brief: {
      en: 'Explores meanings, experiences, and context through rich non-numeric data.',
      fr: 'Explore les significations, expériences et contextes par des données non numériques.',
      ar: 'يستكشف المعاني والتجارب والسياق من خلال بيانات غير رقمية.',
    },
  },
  mixed_methods: {
    label: { en: 'Mixed methods', fr: 'Méthodes mixtes', ar: 'مناهج مختلطة' },
    brief: {
      en: 'Integrates quantitative and qualitative evidence within one study design.',
      fr: 'Intègre preuves quantitatives et qualitatives dans un même plan d’étude.',
      ar: 'يدمج الأدلة الكمية والنوعية ضمن تصميم بحثي واحد.',
    },
  },
  experimental: {
    label: { en: 'Experimental', fr: 'Expérimentale', ar: 'تجريبي' },
    brief: {
      en: 'Examines causal effects through controlled manipulation or intervention.',
      fr: 'Examine des effets causaux via une manipulation ou intervention contrôlée.',
      ar: 'يفحص العلاقات السببية عبر التحكم في المتغيرات أو التدخل.',
    },
  },
  descriptive: {
    label: { en: 'Descriptive', fr: 'Descriptive', ar: 'وصفي' },
    brief: {
      en: 'Systematically characterizes traits, prevalence, or distributions.',
      fr: 'Caractérise systématiquement des traits, prévalences ou distributions.',
      ar: 'يصف الخصائص أو معدلات الانتشار أو التوزيعات بدقة.',
    },
  },
  correlational: {
    label: { en: 'Correlational', fr: 'Corrélationnelle', ar: 'ارتباطي' },
    brief: {
      en: 'Assesses statistical associations among naturally occurring variables.',
      fr: 'Évalue les associations statistiques entre variables observées.',
      ar: 'يقيّم الارتباطات الإحصائية بين المتغيرات دون تدخل تجريبي.',
    },
  },
  case_study: {
    label: { en: 'Case study', fr: 'Étude de cas', ar: 'دراسة حالة' },
    brief: {
      en: 'Investigates a bounded phenomenon in depth within its real-world context.',
      fr: 'Étudie un phénomène délimité en profondeur dans son contexte réel.',
      ar: 'يتعمق في ظاهرة محددة ضمن سياقها الواقعي.',
    },
  },
};

export const PHILOSOPHY_META: Record<
  ResearchPhilosophy,
  { label: Record<SupportedLocale, string>; brief: Record<SupportedLocale, string> }
> = {
  positivism: {
    label: { en: 'Positivism', fr: 'Positivisme', ar: 'الوضعية' },
    brief: {
      en: 'Emphasizes objective observation, measurement, and testable generalizable claims.',
      fr: 'Privilégie l’observation objective, la mesure et des hypothèses testables.',
      ar: 'تركز على الملاحظة الموضوعية والقياس والفرضيات القابلة للاختبار.',
    },
  },
  interpretivism: {
    label: { en: 'Interpretivism', fr: 'Interprétativisme', ar: 'التفسيرية' },
    brief: {
      en: 'Centers subjective meanings and socially constructed realities in context.',
      fr: 'Place les significations subjectives et contextuelles au cœur de l’analyse.',
      ar: 'تركز على المعاني الذاتية وفهم الواقع كما يبنيه المشاركون في سياقهم.',
    },
  },
  pragmatism: {
    label: { en: 'Pragmatism', fr: 'Pragmatisme', ar: 'البراغماتية' },
    brief: {
      en: 'Selects methods based on practical fit to the research question and problem.',
      fr: 'Choisit les méthodes selon leur pertinence pratique face à la question posée.',
      ar: 'تختار الأساليب البحثية وفق ملاءمتها العملية لسؤال البحث ومشكلته.',
    },
  },
};

export const APPROACH_META: Record<
  ResearchApproach,
  { label: Record<SupportedLocale, string>; brief: Record<SupportedLocale, string> }
> = {
  deductive: {
    label: { en: 'Deductive', fr: 'Déductive', ar: 'استنباطي' },
    brief: {
      en: 'Starts from existing theory or hypotheses and tests them against data.',
      fr: 'Part d’une théorie existante ou d’hypothèses pour les tester avec des données.',
      ar: 'ينطلق من نظرية أو فرضيات قائمة لاختبارها عبر البيانات.',
    },
  },
  inductive: {
    label: { en: 'Inductive', fr: 'Inductive', ar: 'استقرائي' },
    brief: {
      en: 'Builds patterns, concepts, or theory upward from empirical observations.',
      fr: 'Construit des motifs, concepts ou théories à partir des observations.',
      ar: 'يبني الأنماط والمفاهيم أو النظرية انطلاقاً من الملاحظات الميدانية.',
    },
  },
  abductive: {
    label: { en: 'Abductive', fr: 'Abductive', ar: 'تداخلي (اختزالي)' },
    brief: {
      en: 'Moves iteratively between theory and evidence to refine the best explanation.',
      fr: 'Aller-retour itératif entre théorie et données pour affiner l’explication.',
      ar: 'ينتقل بشكل تفاعلي بين النظرية والبيانات للوصول إلى التفسير الأنسب.',
    },
  },
};

export const DATA_COLLECTION_LABELS: Record<DataCollectionMethod, Record<SupportedLocale, string>> = {
  questionnaire: { en: 'Questionnaire / Survey', fr: 'Questionnaire', ar: 'استبانة' },
  interview: { en: 'Interview', fr: 'Entretien', ar: 'مقابلة' },
  observation: { en: 'Observation', fr: 'Observation', ar: 'ملاحظة' },
  experiment: { en: 'Experiment', fr: 'Expérimentation', ar: 'تجربة' },
  document_analysis: { en: 'Document analysis', fr: 'Analyse documentaire', ar: 'تحليل وثائقي' },
};

export const DATA_ANALYSIS_LABELS: Record<DataAnalysisMethod, Record<SupportedLocale, string>> = {
  statistical: { en: 'Statistical analysis', fr: 'Analyse statistique', ar: 'تحليل إحصائي' },
  thematic: { en: 'Thematic analysis', fr: 'Analyse thématique', ar: 'تحليل موضوعي' },
  content: { en: 'Content analysis', fr: 'Analyse de contenu', ar: 'تحليل محتوى' },
  comparative: { en: 'Comparative analysis', fr: 'Analyse comparative', ar: 'تحليل مقارن' },
  mixed: { en: 'Mixed analysis', fr: 'Analyse mixte', ar: 'تحليل مختلط' },
};

export function evidenceStrengthTone(strength: EvidenceStrength): string {
  switch (strength) {
    case 'strong':
      return 'text-[#0E7474] font-semibold';
    case 'moderate':
      return 'text-[#244C75] font-semibold';
    case 'emerging':
      return 'text-[#B45309] font-semibold';
    case 'limited':
    default:
      return 'text-[#64748B] font-semibold';
  }
}

export function formatResearchGapReport(
  gaps: Array<ResearchGapItem | (ProposedGapDraft & { isAiGenerated?: boolean; generatedQuestions?: string[]; projectTitle?: string | null })>,
  heading: string,
  epistemicNote?: string | null,
): string {
  const lines: string[] = [
    `# ${heading}`,
    `Generated: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## Epistemic Notice',
    epistemicNote?.trim() ||
      'Proposed research gaps are exploratory hypotheses and suggestions—not proven findings. Verify each candidate gap through systematic searching in peer-reviewed scholarly databases.',
    '',
  ];

  gaps.forEach((g, idx) => {
    lines.push(`## ${idx + 1}. ${g.title}`);
    lines.push(`- **Category:** ${GAP_CATEGORY_LABELS[g.category].en}`);
    lines.push(`- **Evidence strength:** ${EVIDENCE_STRENGTH_LABELS[g.evidenceStrength].en}`);
    if (g.evidenceBasis) lines.push(`- **Basis:** ${g.evidenceBasis}`);
    if ('isAiGenerated' in g) {
      lines.push(`- **Origin:** ${g.isAiGenerated ? 'AI-assisted suggestion (verify externally)' : 'Researcher-authored'}`);
    }
    if ('projectTitle' in g && g.projectTitle) {
      lines.push(`- **Linked project:** ${g.projectTitle}`);
    }
    lines.push('');
    lines.push(`**Explanation:** ${g.explanation}`);
    if (g.supportingEvidence) lines.push(`\n**Supporting evidence:** ${g.supportingEvidence}`);
    if (g.relevantReferences) lines.push(`\n**Relevant references:** ${g.relevantReferences}`);
    if (g.researchOpportunity) lines.push(`\n**Research opportunity:** ${g.researchOpportunity}`);
    if (g.possibleResearchQuestion) {
      lines.push(`\n**Possible research question:** ${g.possibleResearchQuestion}`);
    }
    if (g.suggestedDirection) lines.push(`\n**Suggested research direction:** ${g.suggestedDirection}`);
    if ('generatedQuestions' in g && Array.isArray(g.generatedQuestions) && g.generatedQuestions.length > 0) {
      lines.push('\n**Additional candidate research questions:**');
      g.generatedQuestions.forEach((q) => lines.push(`- ${q}`));
    }
    lines.push('\n---\n');
  });

  return lines.join('\n');
}

export function formatMethodologyReport(plan: MethodologyPlan): string {
  const lines: string[] = [
    `# Methodology Plan: ${plan.title}`,
    `Updated: ${plan.updatedAt.slice(0, 10)}`,
    plan.discipline ? `Discipline: ${plan.discipline}` : '',
    plan.projectTitle ? `Linked project: ${plan.projectTitle}` : '',
    '',
    '## Core Research Questions',
    plan.researchQuestions || '_Not specified yet._',
    '',
    '## Core Design Decisions',
    `- **Research design:** ${DESIGN_META[plan.researchDesign].label.en}`,
    `- **Research philosophy:** ${PHILOSOPHY_META[plan.researchPhilosophy].label.en}`,
    `- **Research approach:** ${APPROACH_META[plan.researchApproach].label.en}`,
    '',
    '## Sampling Strategy',
    `- **Target population:** ${plan.targetPopulation || 'Not specified'}`,
    `- **Sample size:** ${plan.sampleSize || 'Not specified'}`,
    `- **Sampling method:** ${plan.samplingMethod || 'Not specified'}`,
    `- **Inclusion criteria:** ${plan.inclusionCriteria || 'Not specified'}`,
    `- **Exclusion criteria:** ${plan.exclusionCriteria || 'Not specified'}`,
    '',
    '## Data Collection & Analysis',
    `- **Collection methods:** ${plan.dataCollectionMethods.length ? plan.dataCollectionMethods.map((m) => DATA_COLLECTION_LABELS[m].en).join(', ') : 'None selected'}`,
    `- **Analysis methods:** ${plan.dataAnalysisMethods.length ? plan.dataAnalysisMethods.map((m) => DATA_ANALYSIS_LABELS[m].en).join(', ') : 'None selected'}`,
    '',
    '## Variables, Instruments, Rigor & Ethics',
    `- **Variables / constructs:** ${plan.variables || 'Not specified'}`,
    `- **Instruments:** ${plan.instruments || 'Not specified'}`,
    `- **Validity:** ${plan.validity || 'Not specified'}`,
    `- **Reliability / Trustworthiness:** ${plan.reliability || 'Not specified'}`,
    `- **Ethics:** ${plan.ethics || 'Not specified'}`,
    `- **Limitations:** ${plan.limitations || 'Not specified'}`,
  ].filter((l) => l !== '');

  if (plan.aiRationale) {
    lines.push('', '## AI-Assisted Methodological Review (Verify Before Citing)', plan.aiRationale);
  }
  if (plan.aiSuggestions?.verificationCaveats?.length) {
    lines.push('', '### Items Requiring Empirical or Literature Verification');
    plan.aiSuggestions.verificationCaveats.forEach((c) => lines.push(`- ${c}`));
  }

  return lines.join('\n') + '\n';
}
