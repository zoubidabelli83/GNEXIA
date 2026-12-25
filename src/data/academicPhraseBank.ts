import type { SupportedLocale } from '../types/index.ts';

export type PhraseCategory =
  | 'introducing_topic'
  | 'establishing_context'
  | 'identifying_problem'
  | 'identifying_gap'
  | 'stating_objectives'
  | 'describing_methodology'
  | 'reporting_results'
  | 'comparing_findings'
  | 'discussing_findings'
  | 'expressing_limitations'
  | 'drawing_conclusions'
  | 'suggesting_future_research';

export interface AcademicPhraseEntry {
  key: string;
  category: PhraseCategory;
  phrase: Record<SupportedLocale, string>;
  example: Record<SupportedLocale, string>;
  usageNote: Record<SupportedLocale, string>;
}

export const PHRASE_CATEGORIES: PhraseCategory[] = [
  'introducing_topic',
  'establishing_context',
  'identifying_problem',
  'identifying_gap',
  'stating_objectives',
  'describing_methodology',
  'reporting_results',
  'comparing_findings',
  'discussing_findings',
  'expressing_limitations',
  'drawing_conclusions',
  'suggesting_future_research',
];

export const PHRASE_CATEGORY_LABELS: Record<PhraseCategory, Record<SupportedLocale, string>> = {
  introducing_topic: {
    en: 'Introducing a topic',
    fr: 'Introduire un sujet',
    ar: 'تقديم الموضوع',
  },
  establishing_context: {
    en: 'Establishing research context',
    fr: 'Établir le contexte',
    ar: 'تأسيس السياق البحثي',
  },
  identifying_problem: {
    en: 'Identifying a problem',
    fr: 'Identifier un problème',
    ar: 'تحديد الإشكالية',
  },
  identifying_gap: {
    en: 'Identifying a research gap',
    fr: 'Identifier une lacune',
    ar: 'تحديد الفجوة البحثية',
  },
  stating_objectives: {
    en: 'Stating objectives',
    fr: 'Énoncer les objectifs',
    ar: 'صياغة الأهداف',
  },
  describing_methodology: {
    en: 'Describing methodology',
    fr: 'Décrire la méthodologie',
    ar: 'وصف المنهجية',
  },
  reporting_results: {
    en: 'Reporting results',
    fr: 'Présenter les résultats',
    ar: 'عرض النتائج',
  },
  comparing_findings: {
    en: 'Comparing findings',
    fr: 'Comparer les résultats',
    ar: 'مقارنة النتائج',
  },
  discussing_findings: {
    en: 'Discussing findings',
    fr: 'Discuter les résultats',
    ar: 'مناقشة النتائج',
  },
  expressing_limitations: {
    en: 'Expressing limitations',
    fr: 'Exprimer les limites',
    ar: 'بيان القيود',
  },
  drawing_conclusions: {
    en: 'Drawing conclusions',
    fr: 'Tirer des conclusions',
    ar: 'استخلاص الخواتيم',
  },
  suggesting_future_research: {
    en: 'Suggesting future research',
    fr: 'Suggérer des pistes futures',
    ar: 'اقتراح أبحاث مستقبلية',
  },
};

/**
 * Original GNEXIA-authored academic expression templates.
 * None are copied from third-party licensed phrasebanks.
 * Suitability always depends on discipline, journal conventions, and actual evidence.
 */
export const ACADEMIC_PHRASE_BANK: AcademicPhraseEntry[] = [
  // 1. Introducing a topic
  {
    key: 'intro-01',
    category: 'introducing_topic',
    phrase: {
      en: '[Topic] has attracted growing scholarly attention in recent years.',
      fr: '[Le sujet] suscite un intérêt scientifique croissant ces dernières années.',
      ar: 'حظي [الموضوع] باهتمام علمي متزايد خلال السنوات الأخيرة.',
    },
    example: {
      en: 'Retrieval-based learning has attracted growing scholarly attention in recent years across higher education settings.',
      fr: 'L’apprentissage fondé sur la récupération active suscite un intérêt scientifique croissant ces dernières années dans l’enseignement supérieur.',
      ar: 'حظي التعلّم القائم على الاسترجاع النشط باهتمام علمي متزايد خلال السنوات الأخيرة في مؤسسات التعليم العالي.',
    },
    usageNote: {
      en: 'Support this claim with verified references showing publication growth or active debate.',
      fr: 'Appuyez cette affirmation par des références vérifiées illustrant l’évolution du domaine.',
      ar: 'ادعم هذه العبارة بمراجع موثقة تُظهر فعلياً تطور الاهتمام بهذا الموضوع.',
    },
  },
  {
    key: 'intro-02',
    category: 'introducing_topic',
    phrase: {
      en: 'A central concern in contemporary [discipline] is [issue].',
      fr: 'Une préoccupation centrale en [discipline] contemporaine concerne [la question].',
      ar: 'تتمثل إحدى القضايا المحورية في [التخصص] المعاصر في [المسألة].',
    },
    example: {
      en: 'A central concern in contemporary public health is equitable access to preventive screening.',
      fr: 'Une préoccupation centrale en santé publique contemporaine concerne l’accès équitable au dépistage préventif.',
      ar: 'تتمثل إحدى القضايا المحورية في الصحة العامة المعاصرة في عدالة الوصول إلى الفحص الوقائي.',
    },
    usageNote: {
      en: 'Avoid overstating centrality unless widely documented in your field.',
      fr: 'Évitez d’exagérer l’importance centrale sans appui documenté dans votre discipline.',
      ar: 'تجنب المبالغة في محورية القضية ما لم تكن موثقة على نطاق واسع في تخصصك.',
    },
  },
  {
    key: 'intro-03',
    category: 'introducing_topic',
    phrase: {
      en: 'Understanding [phenomenon] is relevant to both theoretical inquiry and applied practice.',
      fr: 'Comprendre [le phénomène] intéresse à la fois la réflexion théorique et la pratique appliquée.',
      ar: 'يكتسي فهم [الظاهرة] أهميةً لكلٍّ من البحث النظري والممارسة التطبيقية.',
    },
    example: {
      en: 'Understanding urban heat island dynamics is relevant to both theoretical inquiry and applied planning practice.',
      fr: 'Comprendre les dynamiques d’îlots de chaleur urbains intéresse à la fois la théorie et l’aménagement urbain.',
      ar: 'يكتسي فهم ديناميات الجزر الحرارية الحضرية أهميةً لكلٍّ من التنظير العلمي والتخطيط التطبيقي.',
    },
    usageNote: {
      en: 'Specify who benefits in practice rather than leaving "applied practice" abstract.',
      fr: 'Précisez quels acteurs bénéficient concrètement de cette compréhension.',
      ar: 'حدّد الجهات المستفيدة عملياً بدلاً من الإبقاء على عبارة عامة.',
    },
  },
  // 2. Establishing research context
  {
    key: 'ctx-01',
    category: 'establishing_context',
    phrase: {
      en: 'Prior scholarship has largely examined [concept] through the lens of [framework].',
      fr: 'Les travaux antérieurs ont principalement étudié [le concept] sous l’angle de [cadre].',
      ar: 'تناولت الدراسات السابقة [المفهوم] في معظمها من منظور [الإطار النظري].',
    },
    example: {
      en: 'Prior scholarship has largely examined technology adoption through the lens of behavioral intention models.',
      fr: 'Les travaux antérieurs ont principalement étudié l’adoption technologique sous l’angle des modèles d’intention comportementale.',
      ar: 'تناولت الدراسات السابقة تبنّي التكنولوجيا في معظمها من منظور نماذج النية السلوكية.',
    },
    usageNote: {
      en: 'Use only after citing representative studies matching that framework.',
      fr: 'À utiliser uniquement après avoir cité les études représentatives de ce cadre.',
      ar: 'تُستخدم فقط بعد الاستشهاد بدراسات ممثِّلة لهذا الإطار.',
    },
  },
  {
    key: 'ctx-02',
    category: 'establishing_context',
    phrase: {
      en: 'Within [context/setting], [factor] plays an important role in shaping [outcome].',
      fr: 'Dans [ce contexte], [le facteur] joue un rôle notable dans l’évolution de [résultat].',
      ar: 'ضمن [السياق المحدد]، يؤدي [العامل] دوراً مهماً في تشكيل [النتيجة].',
    },
    example: {
      en: 'Within rural primary clinics, reliable connectivity plays an important role in shaping telehealth continuity.',
      fr: 'Dans les cliniques rurales, la fiabilité de la connexion joue un rôle notable dans la continuité de la télésanté.',
      ar: 'ضمن العيادات الريفية، يؤدي استقرار الاتصال دوراً مهماً في استمرارية خدمات الصحة عن بُعد.',
    },
    usageNote: {
      en: 'Hedge ("may shape" or "appears to play") if causal links remain unsettled.',
      fr: 'Privilégiez une formule prudente si la causalité reste discutée.',
      ar: 'استخدم صياغة تحفظية إذا لم تكن العلاقة السببية محسومة.',
    },
  },
  {
    key: 'ctx-03',
    category: 'establishing_context',
    phrase: {
      en: 'Over the past decade, empirical research has increasingly focused on [area].',
      fr: 'Au cours de la dernière décennie, la recherche empirique s’est davantage orientée vers [ce domaine].',
      ar: 'خلال العقد الماضي، اتجهت البحوث التطبيقية بصورة متزايدة نحو [المجال].',
    },
    example: {
      en: 'Over the past decade, empirical research has increasingly focused on low-cost water quality sensors.',
      fr: 'Au cours de la dernière décennie, la recherche empirique s’est orientée vers les capteurs économiques de qualité de l’eau.',
      ar: 'خلال العقد الماضي، اتجهت البحوث التطبيقية بصورة متزايدة نحو مستشعرات جودة المياه منخفضة التكلفة.',
    },
    usageNote: {
      en: 'Verify the timeframe accurately against your search dates.',
      fr: 'Vérifiez que la période indiquée correspond à vos recherches réelles.',
      ar: 'تحقق من توافق الإطار الزمني مع تواريخ بحثك الفعلية.',
    },
  },
  // 3. Identifying a problem
  {
    key: 'prob-01',
    category: 'identifying_problem',
    phrase: {
      en: 'Despite progress in [area], [problem] remains a persistent challenge.',
      fr: 'Malgré les avancées dans [le domaine], [le problème] demeure un défi persistant.',
      ar: 'على الرغم من التقدم في [المجال]، لا تزال [المشكلة] تمثل تحدياً مستمراً.',
    },
    example: {
      en: 'Despite progress in diagnostic imaging, observer variability remains a persistent challenge.',
      fr: 'Malgré les avancées en imagerie diagnostique, la variabilité entre observateurs demeure un défi persistant.',
      ar: 'على الرغم من التقدم في التصوير التشخيصي، لا يزال التباين بين المقيّمين يمثل تحدياً مستمراً.',
    },
    usageNote: {
      en: 'Immediately follow with concrete evidence or practical consequences of the problem.',
      fr: 'Enchaînez avec des éléments concrets illustrant l’ampleur ou les conséquences du problème.',
      ar: 'أتبع العبارة مباشرةً بأدلة ملموسة أو بآثار المشكلة العملية.',
    },
  },
  {
    key: 'prob-02',
    category: 'identifying_problem',
    phrase: {
      en: 'Existing approaches often struggle to address [constraint/condition].',
      fr: 'Les approches existantes peinent souvent à répondre à [cette contrainte].',
      ar: 'غالباً ما تواجه المقاربات الحالية صعوبةً في معالجة [هذا القيد].',
    },
    example: {
      en: 'Existing scheduling approaches often struggle to address sudden demand spikes in small clinics.',
      fr: 'Les approches existantes de planification peinent souvent à absorber les pics soudains de demande.',
      ar: 'غالباً ما تواجه مقاربات الجدولة الحالية صعوبةً في التعامل مع الارتفاعات المفاجئة في الطلب.',
    },
    usageNote: {
      en: 'Clarify which specific approaches were evaluated so the critique stays fair.',
      fr: 'Précisez quelles approches sont visées afin de maintenir une critique mesurée.',
      ar: 'وضّح المقاربات المقصودة تحديداً للحفاظ على موضوعية النقد.',
    },
  },
  {
    key: 'prob-03',
    category: 'identifying_problem',
    phrase: {
      en: 'Without systematic assessment of [factor], [risk/limitation] may persist.',
      fr: 'Sans évaluation systématique de [ce facteur], [ce risque] risque de persister.',
      ar: 'من دون تقييم منهجي لـ[العامل]، قد يستمر [هذا الخطر أو القصور].',
    },
    example: {
      en: 'Without systematic assessment of data completeness, reporting bias may persist across multi-site registries.',
      fr: 'Sans évaluation systématique de l’exhaustivité des données, un biais de déclaration peut persister.',
      ar: 'من دون تقييم منهجي لاكتمال البيانات، قد يستمر تحيز التبليغ في السجلات متعددة المواقع.',
    },
    usageNote: {
      en: 'Use conditional language ("may") rather than claiming certainty.',
      fr: 'Employez le conditionnel ou le modal (« peut ») plutôt qu’une affirmation absolue.',
      ar: 'استخدم صياغة شرطية أو احتمالية بدلاً من الجزم المطلق.',
    },
  },
  // 4. Identifying a research gap
  {
    key: 'gap-01',
    category: 'identifying_gap',
    phrase: {
      en: 'Comparatively little attention has been paid to [understudied aspect] within [context].',
      fr: 'Relativement peu d’attention a été accordée à [l’aspect peu étudié] dans [ce contexte].',
      ar: 'لم يحظَ [الجانب قليل الدراسة] باهتمام كافٍ نسبياً ضمن [هذا السياق].',
    },
    example: {
      en: 'Comparatively little attention has been paid to long-term maintenance costs within community solar initiatives.',
      fr: 'Relativement peu d’attention a été accordée aux coûts de maintenance à long terme dans les projets solaires communautaires.',
      ar: 'لم تحظَ تكاليف الصيانة طويلة الأمد باهتمام كافٍ نسبياً ضمن مبادرات الطاقة الشمسية المجتمعية.',
    },
    usageNote: {
      en: 'State the scope of the literature you reviewed; avoid claiming nobody ever studied it.',
      fr: 'Circonscrivez le périmètre de votre revue ; évitez d’affirmer qu’aucune étude n’existe.',
      ar: 'حدّد نطاق المراجعة التي أجريتها وتجنّب الادعاء المطلق بعدم وجود أي دراسة.',
    },
  },
  {
    key: 'gap-02',
    category: 'identifying_gap',
    phrase: {
      en: 'Findings regarding [relationship] remain inconclusive across [populations/regions].',
      fr: 'Les résultats concernant [cette relation] demeurent peu concluants selon [les populations/régions].',
      ar: 'لا تزال النتائج المتعلقة بـ[هذه العلاقة] غير حاسمة عبر [الفئات أو المناطق المختلفة].',
    },
    example: {
      en: 'Findings regarding flexible grading remain inconclusive across introductory STEM cohorts.',
      fr: 'Les résultats concernant l’évaluation flexible demeurent peu concluants dans les cours introductifs en sciences.',
      ar: 'لا تزال النتائج المتعلقة بالتقييم المرن غير حاسمة عبر مساقات العلوم التمهيدية.',
    },
    usageNote: {
      en: 'Cite contrasting studies to substantiate why findings are inconclusive.',
      fr: 'Citez des études divergentes pour justifier le caractère non concluant.',
      ar: 'اذكر دراسات متباينة لإثبات عدم حسم النتائج.',
    },
  },
  {
    key: 'gap-03',
    category: 'identifying_gap',
    phrase: {
      en: 'To date, limited evidence appears to address [specific gap] using [method].',
      fr: 'À ce jour, les données semblent limitées concernant [cette lacune] au moyen de [cette méthode].',
      ar: 'حتى الآن، تبدو الأدلة المتاحة محدودة بشأن [هذه الفجوة] باستخدام [المنهجية المحددة].',
    },
    example: {
      en: 'To date, limited evidence appears to address bilingual feedback practices using longitudinal classroom designs.',
      fr: 'À ce jour, les données semblent limitées concernant la rétroaction bilingue dans des suivis longitudinaux.',
      ar: 'حتى الآن، تبدو الأدلة المتاحة محدودة بشأن ممارسات التغذية الراجعة ثنائية اللغة عبر تصاميم طولية.',
    },
    usageNote: {
      en: 'Reflects the boundary of your literature search rather than a universal claim.',
      fr: 'Exprime la portée de votre corpus sans prétendre à l’exhaustivité absolue.',
      ar: 'يعبّر عن حدود بحثك في الأدبيات وليس عن حقيقة مطلقة.',
    },
  },
  // 5. Stating objectives
  {
    key: 'obj-01',
    category: 'stating_objectives',
    phrase: {
      en: 'The primary objective of this study is to examine [phenomenon] among [population].',
      fr: 'L’objectif principal de cette étude est d’examiner [le phénomène] auprès de [la population].',
      ar: 'يتمثل الهدف الرئيس لهذه الدراسة في فحص [الظاهرة] لدى [مجتمع الدراسة].',
    },
    example: {
      en: 'The primary objective of this study is to examine citation management habits among doctoral candidates.',
      fr: 'L’objectif principal de cette étude est d’examiner les pratiques bibliographiques chez les doctorants.',
      ar: 'يتمثل الهدف الرئيس لهذه الدراسة في فحص ممارسات إدارة المراجع لدى طلبة الدكتوراه.',
    },
    usageNote: {
      en: 'Keep verbs aligned with your design (e.g., "explore" for qualitative, "estimate" for quantitative).',
      fr: 'Choisissez un verbe cohérent avec votre protocole (explorer, évaluer, estimer).',
      ar: 'اختر فعلاً يتسق مع تصميم دراستك (استكشاف، تقدير، مقارنة).',
    },
  },
  {
    key: 'obj-02',
    category: 'stating_objectives',
    phrase: {
      en: 'Specifically, this paper seeks to address the following research questions:',
      fr: 'Plus précisément, cet article vise à répondre aux questions de recherche suivantes :',
      ar: 'وعلى وجه التحديد، تسعى هذه الورقة إلى الإجابة عن الأسئلة البحثية الآتية:',
    },
    example: {
      en: 'Specifically, this paper seeks to address two research questions concerning adoption barriers and perceived workload.',
      fr: 'Plus précisément, cet article répond à deux questions portant sur les freins d’adoption et la charge perçue.',
      ar: 'وعلى وجه التحديد، تسعى هذه الورقة إلى الإجابة عن سؤالين حول معوقات التبني وعبء العمل المدرك.',
    },
    usageNote: {
      en: 'Ensure every question listed is directly answered in your Results and Discussion.',
      fr: 'Vérifiez que chaque question reçoit une réponse explicite dans les résultats et la discussion.',
      ar: 'تأكد من الإجابة عن كل سؤال بصورة مباشرة في قسمَي النتائج والمناقشة.',
    },
  },
  {
    key: 'obj-03',
    category: 'stating_objectives',
    phrase: {
      en: 'By investigating [topic], this study aims to contribute evidence on [focus].',
      fr: 'En étudiant [ce sujet], cette recherche vise à apporter des éléments sur [l’objet d’étude].',
      ar: 'من خلال دراسة [الموضوع]، تهدف هذه الدراسة إلى تقديم أدلة حول [المحور].',
    },
    example: {
      en: 'By investigating peer-review checklists, this study aims to contribute evidence on reporting completeness.',
      fr: 'En étudiant les grilles de relecture, cette recherche vise à apporter des éléments sur la complétude des rapports.',
      ar: 'من خلال دراسة قوائم التحقق، تهدف هذه الدراسة إلى تقديم أدلة حول اكتمال التقارير العلمية.',
    },
    usageNote: {
      en: 'Avoid claiming your contribution "proves" or "solves" broad issues.',
      fr: 'Évitez de promettre que votre contribution « résout » définitivement un problème large.',
      ar: 'تجنب الادعاء بأن الدراسة «تثبت نهائياً» أو «تحل كلياً» إشكالية واسعة.',
    },
  },
  // 6. Describing methodology
  {
    key: 'meth-01',
    category: 'describing_methodology',
    phrase: {
      en: 'A [study design] approach was adopted to examine [research focus].',
      fr: 'Une approche de type [plan d’étude] a été adoptée afin d’examiner [l’objet de recherche].',
      ar: 'اعتُمد تصميم [نوع التصميم البحثي] لفحص [محور البحث].',
    },
    example: {
      en: 'A convergent mixed-methods approach was adopted to examine instructor and student perceptions of structured rubrics.',
      fr: 'Une approche mixte convergente a été adoptée pour examiner la perception des grilles d’évaluation.',
      ar: 'اعتُمد تصميم مختلط متقارب لفحص تصورات الأساتذة والطلبة حول سلالم التقييم المنظمة.',
    },
    usageNote: {
      en: 'Follow immediately with why this design fits your research question.',
      fr: 'Justifiez immédiatement la pertinence de ce choix par rapport à votre question.',
      ar: 'أتبع العبارة بتبرير ملاءمة هذا التصميم لسؤال البحث.',
    },
  },
  {
    key: 'meth-02',
    category: 'describing_methodology',
    phrase: {
      en: 'Participants were recruited using [sampling method] based on predefined eligibility criteria.',
      fr: 'Les participants ont été recrutés selon [la méthode d’échantillonnage] et des critères d’éligibilité prédéfinis.',
      ar: 'تم اختيار المشاركين باستخدام [طريقة أخذ العينات] وفق معايير أهلية محددة مسبقاً.',
    },
    example: {
      en: 'Participants were recruited using purposive sampling based on predefined institutional eligibility criteria.',
      fr: 'Les participants ont été recrutés par échantillonnage raisonné selon des critères d’éligibilité prédéfinis.',
      ar: 'تم اختيار المشاركين باستخدام العينة القصدية وفق معايير أهلية مؤسسية محددة مسبقاً.',
    },
    usageNote: {
      en: 'Document actual sample size, dates, and exclusion criteria in the same section.',
      fr: 'Précisez la taille réelle de l’échantillon, la période et les critères d’exclusion.',
      ar: 'وثّق حجم العينة الفعلي والتواريخ ومعايير الاستبعاد في القسم نفسه.',
    },
  },
  {
    key: 'meth-03',
    category: 'describing_methodology',
    phrase: {
      en: 'Data were analyzed using [analytical procedure] in accordance with [reporting guideline].',
      fr: 'Les données ont été analysées selon [la procédure] conformément à [la recommandation méthodologique].',
      ar: 'جرى تحليل البيانات باستخدام [إجراء التحليل] بما يتوافق مع [المعيار المنهجي].',
    },
    example: {
      en: 'Interview transcripts were analyzed using reflexive thematic analysis with two independent coders.',
      fr: 'Les entretiens ont été analysés par analyse thématique réflexive avec deux codeurs indépendants.',
      ar: 'جرى تحليل نصوص المقابلات باستخدام التحليل الموضوعي الانعكاسي بمشاركة مرمّزَين مستقلَّين.',
    },
    usageNote: {
      en: 'Only reference reporting guidelines or software you genuinely used.',
      fr: 'Ne mentionnez que les grilles ou logiciels effectivement utilisés.',
      ar: 'اذكر فقط المعايير أو البرامج التي استخدمتها فعلياً.',
    },
  },
  // 7. Reporting results
  {
    key: 'res-01',
    category: 'reporting_results',
    phrase: {
      en: 'As summarized in Table [X], [observed pattern] was noted across [group/condition].',
      fr: 'Comme le résume le tableau [X], [tendance observée] a été relevée dans [groupe/condition].',
      ar: 'كما يوضّح الجدول [X]، لوحظ [النمط المرصود] عبر [المجموعة أو الحالة].',
    },
    example: {
      en: 'As summarized in Table 2, higher completion rates were noted across cohorts receiving milestone reminders.',
      fr: 'Comme le résume le tableau 2, des taux d’achèvement plus élevés ont été relevés dans les cohortes accompagnées.',
      ar: 'كما يوضّح الجدول 2، لوحظت معدلات إنجاز أعلى في المجموعات التي تلقت تذكيرات مرحلية.',
    },
    usageNote: {
      en: 'Keep reporting purely factual here; reserve interpretation for the Discussion section.',
      fr: 'Restez factuel dans cette section ; réservez l’interprétation à la Discussion.',
      ar: 'حافظ على الطرح الوصفي الدقيق هنا واترك التفسير لقسم المناقشة.',
    },
  },
  {
    key: 'res-02',
    category: 'reporting_results',
    phrase: {
      en: 'The analysis indicated an association between [variable A] and [variable B] (insert verified statistic).',
      fr: 'L’analyse indique une association entre [variable A] et [variable B] (insérer statistique vérifiée).',
      ar: 'أشار التحليل إلى وجود ارتباط بين [المتغير أ] و[المتغير ب] (أدرج الإحصاءة الموثّقة).',
    },
    example: {
      en: 'The analysis indicated a positive association between structured note-taking and final recall scores (insert exact test output).',
      fr: 'L’analyse indique une association positive entre la prise de notes structurée et la mémorisation finale (insérer vos résultats).',
      ar: 'أشار التحليل إلى ارتباط إيجابي بين تدوين الملاحظات المنظم ودرجات الاسترجاع النهائية (أدرج القيمة الفعلية).',
    },
    usageNote: {
      en: 'Replace placeholder with exact computed statistics from your real dataset.',
      fr: 'Remplacez l’emplacement réservé par vos valeurs statistiques réelles.',
      ar: 'استبدل الملاحظة بالقيم الإحصائية الدقيقة المستخرجة من بياناتك الفعلية.',
    },
  },
  {
    key: 'res-03',
    category: 'reporting_results',
    phrase: {
      en: 'No notable difference was observed between [group A] and [group B] on [measure].',
      fr: 'Aucune différence notable n’a été observée entre [groupe A] et [groupe B] sur [la mesure].',
      ar: 'لم يُلاحظ فرق جوهري بين [المجموعة أ] و[المجموعة ب] في [المقياس].',
    },
    example: {
      en: 'No notable difference was observed between morning and afternoon cohorts on baseline comprehension.',
      fr: 'Aucune différence notable n’a été observée entre les groupes du matin et de l’après-midi.',
      ar: 'لم يُلاحظ فرق جوهري بين المجموعتين الصباحية والمسائية في مستوى الفهم المبدئي.',
    },
    usageNote: {
      en: 'Distinguish absence of statistical difference from proof of equivalence.',
      fr: 'Distinguez l’absence de différence significative de la preuve d’équivalence.',
      ar: 'ميّز بين غياب دلالة إحصائية وبين إثبات التكافؤ التام.',
    },
  },
  // 8. Comparing findings
  {
    key: 'cmp-01',
    category: 'comparing_findings',
    phrase: {
      en: 'This observation is broadly consistent with earlier findings reported by [verified citation].',
      fr: 'Cette observation concorde globalement avec les résultats antérieurs de [référence vérifiée].',
      ar: 'تتسق هذه الملاحظة بوجه عام مع نتائج سابقة أوردتها [مرجع موثق].',
    },
    example: {
      en: 'This observation is broadly consistent with earlier findings on structured screening workflows (insert saved reference).',
      fr: 'Cette observation concorde globalement avec des résultats antérieurs sur la sélection structurée (insérer référence).',
      ar: 'تتسق هذه الملاحظة بوجه عام مع نتائج سابقة حول آليات الفرز المنظم (أدرج مرجعك المحفوظ).',
    },
    usageNote: {
      en: 'Only insert citations verified in your reference library.',
      fr: 'N’insérez que des références vérifiées présentes dans votre bibliothèque.',
      ar: 'أدرج فقط المراجع الموثقة المحفوظة في مكتبتك.',
    },
  },
  {
    key: 'cmp-02',
    category: 'comparing_findings',
    phrase: {
      en: 'By contrast, [verified study] reported [divergent pattern], which may reflect [contextual factor].',
      fr: 'À l’inverse, [étude vérifiée] rapporte [résultat divergent], ce qui peut refléter [facteur contextuel].',
      ar: 'وفي المقابل، أشارت [دراسة موثقة] إلى [نمط مختلف]، وقد يُعزى ذلك إلى [عامل سياقي].',
    },
    example: {
      en: 'By contrast, prior work in secondary schools reported lower adherence, which may reflect differences in autonomy.',
      fr: 'À l’inverse, des travaux dans le secondaire rapportent une adhésion plus faible liée au degré d’autonomie.',
      ar: 'وفي المقابل، أشارت دراسة في المرحلة الثانوية إلى التزام أقل، وقد يعكس ذلك اختلاف درجة الاستقلالية.',
    },
    usageNote: {
      en: 'Frame possible reasons for divergence cautiously using hedging.',
      fr: 'Formulez les explications possibles des divergences avec prudence.',
      ar: 'صُغ الأسباب المحتملة للتباين بأسلوب علمي تحفظي.',
    },
  },
  {
    key: 'cmp-03',
    category: 'comparing_findings',
    phrase: {
      en: 'Unlike earlier studies relying on [approach A], the present work examines [approach B].',
      fr: 'Contrairement aux travaux antérieurs fondés sur [approche A], cette étude examine [approche B].',
      ar: 'وعلى خلاف الدراسات السابقة التي اعتمدت على [المقاربة أ]، تفحص الدراسة الحالية [المقاربة ب].',
    },
    example: {
      en: 'Unlike earlier studies relying solely on self-reports, the present work incorporates objective completion logs.',
      fr: 'Contrairement aux études fondées uniquement sur l’auto-évaluation, ce travail intègre des journaux objectifs.',
      ar: 'وعلى خلاف الدراسات السابقة المعتمدة على التقرير الذاتي فقط، تدمج هذه الدراسة سجلات إنجاز موضوعية.',
    },
    usageNote: {
      en: 'Keep comparisons neutral and respectful of previous scholarship.',
      fr: 'Adoptez un ton neutre et respectueux envers les travaux antérieurs.',
      ar: 'حافظ على نبرة مقارنة موضوعية ومهنية تجاه الدراسات السابقة.',
    },
  },
  // 9. Discussing findings
  {
    key: 'disc-01',
    category: 'discussing_findings',
    phrase: {
      en: 'One plausible interpretation of this pattern is that [explanation].',
      fr: 'Une interprétation plausible de cette tendance est que [explication].',
      ar: 'يتمثل أحد التفسيرات المحتملة لهذا النمط في أن [التفسير].',
    },
    example: {
      en: 'One plausible interpretation of this pattern is that shorter intervals reduce cognitive overload during screening.',
      fr: 'Une interprétation plausible est que des séquences courtes réduisent la surcharge cognitive durant le tri.',
      ar: 'يتمثل أحد التفسيرات المحتملة في أن الفترات الأقصر تقلّل العبء المعرفي أثناء الفرز.',
    },
    usageNote: {
      en: 'Consider offering an alternative explanation immediately afterward for balanced rigor.',
      fr: 'Mentionnez également une explication alternative pour renforcer la rigueur critique.',
      ar: 'يُستحسن ذكر تفسير بديل بعدها لتعزيز التوازن النقدي.',
    },
  },
  {
    key: 'disc-02',
    category: 'discussing_findings',
    phrase: {
      en: 'Taken together, these findings suggest that [guarded takeaway].',
      fr: 'Pris dans leur ensemble, ces résultats suggèrent que [conclusion nuancée].',
      ar: 'وبالنظر إلى هذه النتائج مجتمعةً، فإنها توحي بأن [الاستنتاج المتوازن].',
    },
    example: {
      en: 'Taken together, these findings suggest that structured guidance can support early-stage academic writers.',
      fr: 'Pris ensemble, ces résultats suggèrent qu’un guidage structuré soutient les jeunes rédacteurs académiques.',
      ar: 'وبالنظر إلى هذه النتائج مجتمعةً، فإنها توحي بأن التوجيه المنظم يدعم الباحثين الناشئين في الكتابة العلمية.',
    },
    usageNote: {
      en: 'Prefer "suggest" or "indicate" over "prove" for observational or exploratory studies.',
      fr: 'Préférez « suggèrent » ou « indiquent » à « prouvent » pour les études observationnelles.',
      ar: 'فضّل «توحي» أو «تشير» على «تثبت» في الدراسات الوصفية والاستكشافية.',
    },
  },
  {
    key: 'disc-03',
    category: 'discussing_findings',
    phrase: {
      en: 'An alternative explanation that warrants consideration is [confounder/factor].',
      fr: 'Une explication alternative qui mérite attention concerne [facteur confondant].',
      ar: 'يستدعي تفسير بديل جدير بالاعتبار الإشارة إلى [عامل محتمل].',
    },
    example: {
      en: 'An alternative explanation that warrants consideration is prior participant familiarity with digital reference tools.',
      fr: 'Une explication alternative concerne la familiarité préalable des participants avec les outils bibliographiques.',
      ar: 'يستدعي تفسير بديل جدير بالاعتبار الإشارة إلى الخبرة المسبقة للمشاركين بأدوات إدارة المراجع.',
    },
    usageNote: {
      en: 'Explicitly addressing alternative explanations strengthens peer-review defensibility.',
      fr: 'Discuter des explications alternatives renforce la solidité face aux évaluateurs.',
      ar: 'مناقشة التفسيرات البديلة تقوّي متانة الدراسة أمام التحكيم العلمي.',
    },
  },
  // 10. Expressing limitations
  {
    key: 'lim-01',
    category: 'expressing_limitations',
    phrase: {
      en: 'Several limitations should be considered when interpreting these results.',
      fr: 'Plusieurs limites doivent être prises en compte lors de l’interprétation de ces résultats.',
      ar: 'ينبغي مراعاة عدة قيود عند تفسير هذه النتائج.',
    },
    example: {
      en: 'Several limitations should be considered when interpreting these results, notably the modest sample size.',
      fr: 'Plusieurs limites doivent être considérées, notamment la taille modeste de l’échantillon.',
      ar: 'ينبغي مراعاة عدة قيود عند تفسير هذه النتائج، لا سيما محدودية حجم العينة.',
    },
    usageNote: {
      en: 'Follow with concrete methodological limits and explain how each might affect findings.',
      fr: 'Détaillez chaque limite concrète et son impact potentiel sur les conclusions.',
      ar: 'اذكر كل قيد منهجي بصورة محددة وبيّن أثره المحتمل في النتائج.',
    },
  },
  {
    key: 'lim-02',
    category: 'expressing_limitations',
    phrase: {
      en: 'Because data were collected within [single setting], transferability to other contexts may be limited.',
      fr: 'Les données ayant été recueillies dans [un seul contexte], leur transférabilité peut être limitée.',
      ar: 'نظراً لجمع البيانات ضمن [بيئة واحدة]، قد تكون قابلية تعميم النتائج على سياقات أخرى محدودة.',
    },
    example: {
      en: 'Because data were collected within a single university faculty, transferability to other disciplines may be limited.',
      fr: 'Les données provenant d’une seule faculté, la transférabilité vers d’autres disciplines reste limitée.',
      ar: 'نظراً لجمع البيانات في كلية جامعية واحدة، قد تكون قابلية نقل النتائج إلى تخصصات أخرى محدودة.',
    },
    usageNote: {
      en: 'Use "transferability" in qualitative studies and "generalizability" in quantitative designs.',
      fr: 'Employez « transférabilité » (qualitatif) ou « généralisabilité » (quantitatif).',
      ar: 'استخدم «قابلية النقل» في البحوث النوعية و«قابلية التعميم» في البحوث الكمية.',
    },
  },
  {
    key: 'lim-03',
    category: 'expressing_limitations',
    phrase: {
      en: 'The cross-sectional design precludes definitive causal inference regarding [variables].',
      fr: 'Le devis transversal ne permet pas d’établir d’inférence causale définitive concernant [les variables].',
      ar: 'يحول التصميم المقطعي دون استخلاص علاقة سببية قاطعة بين [المتغيرات].',
    },
    example: {
      en: 'The cross-sectional design precludes definitive causal inference regarding mentoring frequency and draft quality.',
      fr: 'Le devis transversal exclut une inférence causale définitive entre la fréquence du tutorat et la qualité du texte.',
      ar: 'يحول التصميم المقطعي دون استخلاص علاقة سببية قاطعة بين وتيرة الإشراف وجودة المسودة.',
    },
    usageNote: {
      en: 'Include only when your study actually uses a cross-sectional design.',
      fr: 'À utiliser uniquement si votre étude repose effectivement sur un devis transversal.',
      ar: 'تُستخدم فقط عندما تعتمد دراستك فعلياً على تصميم مقطعي.',
    },
  },
  // 11. Drawing conclusions
  {
    key: 'conc-01',
    category: 'drawing_conclusions',
    phrase: {
      en: 'In summary, this study contributes evidence regarding [core topic] within [scope].',
      fr: 'En résumé, cette étude apporte des éléments sur [le sujet central] dans [ce périmètre].',
      ar: 'خلاصةً، تسهم هذه الدراسة بأدلة حول [الموضوع الرئيس] ضمن [النطاق المحدد].',
    },
    example: {
      en: 'In summary, this study contributes evidence regarding structured review protocols within postgraduate seminars.',
      fr: 'En résumé, cette étude éclaire les protocoles de revue structurée dans les séminaires de troisième cycle.',
      ar: 'خلاصةً، تسهم هذه الدراسة بأدلة حول بروتوكولات المراجعة المنظمة في حلقات الدراسات العليا.',
    },
    usageNote: {
      en: 'Introduce no new results or unexamined claims in the conclusion.',
      fr: 'N’introduisez aucun nouveau résultat ni affirmation inédite en conclusion.',
      ar: 'تجنب إدخال نتائج جديدة أو ادعاءات غير مفحوصة في الخاتمة.',
    },
  },
  {
    key: 'conc-02',
    category: 'drawing_conclusions',
    phrase: {
      en: 'These findings carry practical relevance for [stakeholders] seeking to [goal].',
      fr: 'Ces constats présentent un intérêt pratique pour [les acteurs] souhaitant [objectif].',
      ar: 'تحمل هذه النتائج دلالة عملية لـ[الفئات المعنية] الساعية إلى [الهدف].',
    },
    example: {
      en: 'These findings carry practical relevance for academic advisors seeking to structure thesis milestones.',
      fr: 'Ces constats présentent un intérêt pratique pour les encadrants souhaitant structurer les jalons de thèse.',
      ar: 'تحمل هذه النتائج دلالة عملية للمشرفين الأكاديميين الساعين إلى تنظيم مراحل الرسائل العلمية.',
    },
    usageNote: {
      en: 'Keep recommendations proportionate to the strength of your evidence.',
      fr: 'Proportionnez les recommandations à la solidité réelle de vos données.',
      ar: 'اجعل التوصيات متناسبةً مع قوة أدلتك الفعلية.',
    },
  },
  {
    key: 'conc-03',
    category: 'drawing_conclusions',
    phrase: {
      en: 'Addressing [problem] will likely require coordinated attention to both [factor A] and [factor B].',
      fr: 'Répondre à [ce problème] nécessitera probablement une attention conjointe à [facteur A] et [facteur B].',
      ar: 'من المرجح أن تتطلب معالجة [المشكلة] اهتماماً متوازناً بكلٍّ من [العامل أ] و[العامل ب].',
    },
    example: {
      en: 'Addressing citation errors will likely require coordinated attention to both reference training and editorial checks.',
      fr: 'Réduire les erreurs de citation nécessitera sans doute à la fois formation méthodologique et vérifications éditoriales.',
      ar: 'من المرجح أن تتطلب معالجة أخطاء التوثيق اهتماماً متوازناً بكلٍّ من التدريب المنهجي والمراجعة التحريرية.',
    },
    usageNote: {
      en: 'Hedge ("likely") to reflect uncertainty beyond your observed sample.',
      fr: 'Conservez une nuance prudente au-delà des limites de votre échantillon.',
      ar: 'استخدم صيغة احتمالية تعبّر عن حدود ما تسمح به عينتك.',
    },
  },
  // 12. Suggesting future research
  {
    key: 'fut-01',
    category: 'suggesting_future_research',
    phrase: {
      en: 'Future longitudinal studies could examine whether [pattern] persists over time.',
      fr: 'Des études longitudinales futures pourraient examiner si [cette tendance] se maintient dans le temps.',
      ar: 'يمكن للدراسات الطولية المستقبلية فحص ما إذا كان [هذا النمط] يستمر عبر الزمن.',
    },
    example: {
      en: 'Future longitudinal studies could examine whether writing gains persist across subsequent publication cycles.',
      fr: 'Des études longitudinales futures pourraient vérifier si ces progrès persistent au fil des publications.',
      ar: 'يمكن للدراسات الطولية المستقبلية فحص ما إذا كانت مكاسب الكتابة تستمر عبر دورات النشر اللاحقة.',
    },
    usageNote: {
      en: 'Tie the suggestion directly to a limitation identified in your study.',
      fr: 'Reliez directement cette perspective à une limite identifiée dans votre étude.',
      ar: 'اربط هذا المقترح مباشرةً بأحد القيود التي ذكرتها في دراستك.',
    },
  },
  {
    key: 'fut-02',
    category: 'suggesting_future_research',
    phrase: {
      en: 'Replication across more diverse [settings/populations] would help clarify boundary conditions.',
      fr: 'Des réplications auprès de [contextes/populations] plus diversifiés aideraient à préciser les conditions limites.',
      ar: 'سيساعد تكرار الدراسة عبر [سياقات أو فئات] أكثر تنوعاً في توضيح شروط انطباق النتائج.',
    },
    example: {
      en: 'Replication across more diverse linguistic and regional settings would help clarify boundary conditions.',
      fr: 'Des réplications dans des contextes linguistiques variés préciseraient les conditions de transférabilité.',
      ar: 'سيساعد تكرار الدراسة عبر بيئات لغوية وإقليمية أكثر تنوعاً في توضيح حدود انطباق النتائج.',
    },
    usageNote: {
      en: 'Specify which contextual dimensions matter most for replication.',
      fr: 'Indiquez quelles dimensions contextuelles sont prioritaires pour la réplication.',
      ar: 'حدّد الأبعاد السياقية الأهم عند اقتراح التكرار البحثي.',
    },
  },
  {
    key: 'fut-03',
    category: 'suggesting_future_research',
    phrase: {
      en: 'Further investigation combining [method A] and [method B] may yield richer insight into [process].',
      fr: 'Des recherches combinant [méthode A] et [méthode B] pourraient éclairer plus finement [ce processus].',
      ar: 'قد يسفر إجراء دراسات تجمع بين [المنهج أ] و[المنهج ب] عن فهم أعمق لـ[العملية].',
    },
    example: {
      en: 'Further investigation combining log analysis and structured interviews may yield richer insight into revision habits.',
      fr: 'Combiner analyse de journaux et entretiens structurés éclairerait plus finement les habitudes de révision.',
      ar: 'قد يسفر الجمع بين تحليل السجلات والمقابلات المنظمة عن فهم أعمق لممارسات المراجعة والتحرير.',
    },
    usageNote: {
      en: 'Explain briefly why combining those two methods adds value.',
      fr: 'Expliquez brièvement la valeur ajoutée de cette combinaison méthodologique.',
      ar: 'وضّح باختصار القيمة المضافة للجمع بين المنهجين.',
    },
  },
];

const PHRASE_BY_KEY = new Map<string, AcademicPhraseEntry>(
  ACADEMIC_PHRASE_BANK.map((entry) => [entry.key, entry]),
);

export function getPhraseByKey(key: string): AcademicPhraseEntry | undefined {
  return PHRASE_BY_KEY.get(key);
}

