import type { TranslationDictionary } from '../i18n/translations.ts';

export type NavIconKey =
  | 'layout-dashboard'
  | 'folder-kanban'
  | 'compass'
  | 'book-open-text'
  | 'library'
  | 'file-pen-line'
  | 'quote'
  | 'graduation-cap'
  | 'shield-check'
  | 'send'
  | 'users'
  | 'settings'
  | 'lightbulb'
  | 'flask-conical'
  | 'clipboard-list'
  | 'bot'
  | 'bell'
  | 'shield-alert';

export type NavGroupKey = keyof TranslationDictionary['nav']['groups'];
export type NavItemLabelKey = keyof TranslationDictionary['nav']['items'];

export interface NavItemConfig {
  id: string;
  path: string;
  labelKey: NavItemLabelKey;
  icon: NavIconKey;
  implemented: boolean;
  plannedPrompt?: string;
  description: Record<'en' | 'fr' | 'ar', string>;
  capabilities: Record<'en' | 'fr' | 'ar', string[]>;
}

export interface NavGroupConfig {
  key: NavGroupKey;
  items: NavItemConfig[];
}

export interface PublicNavLink {
  id: string;
  labelKey: 'about' | 'features' | 'pricing' | 'contact' | 'workspace';
  href: string;
  isRoute?: boolean;
}

/**
 * Central public header navigation (strictly 5 concise links per top bar contract).
 */
export const PUBLIC_NAV_LINKS: PublicNavLink[] = [
  { id: 'about', labelKey: 'about', href: '/about', isRoute: true },
  { id: 'features', labelKey: 'features', href: '/features', isRoute: true },
  { id: 'pricing', labelKey: 'pricing', href: '/pricing', isRoute: true },
  { id: 'contact', labelKey: 'contact', href: '/contact', isRoute: true },
  { id: 'workspace', labelKey: 'workspace', href: '/workspace', isRoute: true },
];

/**
 * Central extensible workspace sidebar configuration.
 * Subsequent GNEXIA development prompts register or flip `implemented: true`
 * here without restructuring the layout shell or router.
 */
export const WORKSPACE_NAVIGATION: NavGroupConfig[] = [
  {
    key: 'overview',
    items: [
      {
        id: 'dashboard',
        path: '/dashboard',
        labelKey: 'dashboard',
        icon: 'layout-dashboard',
        implemented: true,
        description: {
          en: 'Live research overview with real PostgreSQL counts, progress tracking, tasks, and activity.',
          fr: 'Vue d’ensemble en direct avec compteurs PostgreSQL, progression, tâches et activité.',
          ar: 'نظرة عامة حية بإحصاءات PostgreSQL وتتبع التقدم والمهام والنشاط.',
        },
        capabilities: {
          en: ['Real PostgreSQL metrics', 'Upcoming task completion', 'Onboarding & recent activity'],
          fr: ['Statistiques PostgreSQL réelles', 'Validation des tâches', 'Intégration et activité récente'],
          ar: ['إحصاءات PostgreSQL حقيقية', 'إنجاز المهام القادمة', 'دليل البدء والنشاط الأخير'],
        },
      },
      {
        id: 'projects',
        path: '/projects',
        labelKey: 'projects',
        icon: 'folder-kanban',
        implemented: true,
        description: {
          en: 'Full research project registry with 17-field creation, search, filters, duplication, and dedicated workspaces.',
          fr: 'Registre complet des projets avec création détaillée, recherche, filtres, duplication et espaces dédiés.',
          ar: 'سجل المشاريع البحثية الكامل مع الإنشاء التفصيلي والبحث والتصفية والنسخ ومساحات العمل المخصصة.',
        },
        capabilities: {
          en: ['17-field project setup', '11-tab project workspace', 'Tasks, notes, references & docs'],
          fr: ['Création sur 17 champs', 'Espace projet à 11 onglets', 'Tâches, notes, références et documents'],
          ar: ['نموذج إنشاء بـ 17 حقلاً', 'مساحة مشروع بـ 11 تبويباً', 'المهام والملاحظات والمراجع والمستندات'],
        },
      },
      {
        id: 'ai-assistant',
        path: '/ai-assistant',
        labelKey: 'aiAssistant',
        icon: 'bot',
        implemented: true,
        description: {
          en: 'Gemini-powered academic research assistant with project context, multilingual EN/FR/AR support, and strict anti-fabrication rules.',
          fr: 'Assistant de recherche IA relié au contexte projet, multilingue EN/FR/AR et strictement encadré contre l’invention de sources.',
          ar: 'مساعد بحثي أكاديمي بالذكاء الاصطناعي مرتبط بسياق المشاريع ويدعم EN/FR/AR مع ضوابط صارمة ضد اختلاق المراجع.',
        },
        capabilities: {
          en: ['Saved conversation history & export', 'Project context & saved references', 'Send responses directly to Writing Studio'],
          fr: ['Historique sauvegardé & export Markdown', 'Contexte projet et références réelles', 'Insertion directe dans le Studio'],
          ar: ['سجل محادثات محفوظ وتصدير Markdown', 'سياق المشروع والمراجع الحقيقية', 'إرسال الردود مباشرة إلى استوديو الكتابة'],
        },
      },
      {
        id: 'notifications',
        path: '/notifications',
        labelKey: 'notifications',
        icon: 'bell',
        implemented: true,
        description: {
          en: 'System, project, task, document, template, and account notifications persisted in PostgreSQL.',
          fr: 'Notifications système, projets, tâches, documents, modèles et compte persistées dans PostgreSQL.',
          ar: 'إشعارات النظام والمشاريع والمهام والمستندات والقوالب والحساب المحفوظة في PostgreSQL.',
        },
        capabilities: {
          en: ['Filter by type & unread status', 'Mark read/unread or mark all read', 'Direct deep links to projects & docs'],
          fr: ['Filtres par type et non lus', 'Marquer lu/non lu ou tout lire', 'Liens directs vers projets et documents'],
          ar: ['تصفية حسب النوع وغير المقروءة', 'تحديد كمقروء/غير مقروء أو الكل', 'روابط مباشرة للمشاريع والمستندات'],
        },
      },
    ],
  },
  {
    key: 'research',
    items: [
      {
        id: 'discover',
        path: '/workspace/discover',
        labelKey: 'topicDiscovery',
        icon: 'compass',
        implemented: false,
        plannedPrompt: 'Future Module',
        description: {
          en: 'Structured research question refinement, scope definition, and novelty mapping.',
          fr: 'Affinement structuré de la question de recherche, cadrage et cartographie du domaine.',
          ar: 'صياغة الأسئلة البحثية وتحديد النطاق ورسم خرائط الفجوات العلمية.',
        },
        capabilities: {
          en: [
            'Research question formulation workflows',
            'Controlled keyword and MeSH taxonomy expansion',
            'PostgreSQL-backed research brief templates',
          ],
          fr: [
            'Flux de formulation des questions de recherche',
            'Expansion de mots-clés contrôlés',
            'Modèles de notes de cadrage persistés en base',
          ],
          ar: [
            'مسارات صياغة الأسئلة البحثية',
            'توسيع الكلمات المفتاحية العلمية',
            'قوالب ملخصات بحثية محفوظة في قاعدة البيانات',
          ],
        },
      },
      {
        id: 'research-gap',
        path: '/research-gap',
        labelKey: 'researchGap',
        icon: 'lightbulb',
        implemented: true,
        description: {
          en: 'AI-assisted candidate research gap analysis grounded in your projects and saved references.',
          fr: 'Analyse assistée de lacunes de recherche potentielles ancrée dans vos projets et références.',
          ar: 'تحليل استكشافي للفجوات البحثية المحتملة مرتبط بمشاريعك ومراجعك المحفوظة.',
        },
        capabilities: {
          en: ['7 gap categories & epistemic safeguards', 'Question generation & project sync', 'Exportable Markdown reports'],
          fr: ['7 catégories & garde-fous épistémiques', 'Génération de questions & lien projet', 'Rapports Markdown exportables'],
          ar: ['7 فئات وضوابط نزاهة علمية', 'توليد الأسئلة وربط المشاريع', 'تصدير التقارير بصيغة Markdown'],
        },
      },
      {
        id: 'methodology',
        path: '/methodology',
        labelKey: 'methodology',
        icon: 'flask-conical',
        implemented: true,
        description: {
          en: 'Guided methodology builder with design, philosophy, approach, sampling, rigor, ethics, and AI review.',
          fr: 'Constructeur méthodologique guidé couvrant plan, philosophie, échantillonnage, rigueur et éthique.',
          ar: 'منشئ منهجية إرشادي يغطي التصميم والفلسفة والعينات والضبط والأخلاقيات ومراجعة الذكاء الاصطناعي.',
        },
        capabilities: {
          en: ['7 designs, 3 philosophies, 3 approaches', 'Sampling, collection & analysis builder', 'Sync to project & Markdown export'],
          fr: ['7 plans, 3 philosophies, 3 approches', 'Échantillonnage, collecte et analyse', 'Synchronisation projet & export Markdown'],
          ar: ['7 تصاميم و3 فلسفات و3 مناهج', 'تحديد العينات وجمع البيانات وتحليلها', 'المزامنة مع المشروع والتصدير'],
        },
      },
      {
        id: 'literature',
        path: '/literature',
        labelKey: 'literatureReview',
        icon: 'book-open-text',
        implemented: true,
        description: {
          en: 'Live Crossref and OpenAlex scholarly search, DOI resolution, citation export, and project library sync.',
          fr: 'Recherche Crossref et OpenAlex en direct, résolution DOI, export de citations et synchronisation projet.',
          ar: 'بحث مباشر في Crossref وOpenAlex وحل معرفات DOI وتصدير الاستشهادات وربط المشاريع.',
        },
        capabilities: {
          en: [
            'External bibliographic API search adapters',
            'Structured inclusion/exclusion screening logs',
            'Comparative evidence synthesis tables',
          ],
          fr: [
            'Adaptateurs d’API bibliographiques externes',
            'Journaux de sélection inclusion/exclusion',
            'Tableaux comparatifs de synthèse des preuves',
          ],
          ar: [
            'موائمات البحث في قواعد البيانات الببليوغرافية',
            'سجلات معايير القبول والاستبعاد',
            'جداول مقارنة وتحليل الأدلة العلمية',
          ],
        },
      },
      {
        id: 'literature-review',
        path: '/literature-review',
        labelKey: 'literatureReviewWorkspace',
        icon: 'clipboard-list',
        implemented: true,
        description: {
          en: 'Dedicated workspace for narrative, systematic, and scoping reviews with Boolean search history, screening, data extraction, synthesis, and PRISMA reporting.',
          fr: 'Espace dédié aux revues narratives, systématiques et de portée avec recherche booléenne, sélection, extraction, synthèse et PRISMA.',
          ar: 'مساحة عمل مخصصة للمراجعات السردية والمنهجية والاستطلاعية مع البحث البولياني والفرز والاستخلاص والتركيب ومخطط PRISMA.',
        },
        capabilities: {
          en: [
            'Boolean search strategy builder & history log',
            '7-stage screening with authoritative user decisions',
            'Data extraction, synthesis matrix & live PRISMA counts',
          ],
          fr: [
            'Constructeur de requêtes booléennes & historique',
            'Sélection en 7 étapes avec décision utilisateur prioritaire',
            'Extraction de données, synthèse et compteurs PRISMA réels',
          ],
          ar: [
            'منشئ استراتيجيات البحث البوليانية وسجلها',
            'فرز من 7 مراحل مع اعتماد القرار النهائي للباحث',
            'استخلاص البيانات والتركيب وحسابات PRISMA الفعلية',
          ],
        },
      },
      {
        id: 'library',
        path: '/workspace/library',
        labelKey: 'readingLibrary',
        icon: 'library',
        implemented: false,
        plannedPrompt: 'Future Module',
        description: {
          en: 'Organized paper collections, reading notes, and structured metadata tagging.',
          fr: 'Collections d’articles, notes de lecture et métadonnées structurées.',
          ar: 'مجموعات الأوراق البحثية وملاحظات القراءة وتصنيف البيانات الوصفية.',
        },
        capabilities: {
          en: [
            'Persistent DOI and metadata catalog',
            'Cross-linked reading annotations',
            'Exportable BibTeX and RIS bibliographies',
          ],
          fr: [
            'Catalogue persistant DOI et métadonnées',
            'Annotations de lecture interconnectées',
            'Export bibliographique BibTeX et RIS',
          ],
          ar: [
            'فهرس دائم لمعرفات DOI والبيانات الوصفية',
            'ملاحظات قراءة مترابطة',
            'تصدير المراجع بصيغ BibTeX وRIS',
          ],
        },
      },
    ],
  },
  {
    key: 'writing',
    items: [
      {
        id: 'manuscript',
        path: '/writing-studio',
        labelKey: 'manuscriptEditor',
        icon: 'file-pen-line',
        implemented: true,
        description: {
          en: 'Rich academic writing studio with 15 document types, autosave, version history, 14 AI writing tools, saved citations, and DOCX/PDF export.',
          fr: 'Studio de rédaction académique complet avec 15 types, sauvegarde automatique, versions, 14 outils IA, citations et export DOCX/PDF.',
          ar: 'استوديو كتابة أكاديمية متكامل يدعم 15 نوعاً من المستندات والحفظ التلقائي والإصدارات و14 أداة ذكاء اصطناعي وتوثيق المراجع وتصدير DOCX وPDF.',
        },
        capabilities: {
          en: [
            'Headings, lists, tables & live word count',
            '14 Gemini writing tools with confirmation preview',
            'Saved library citations & DOCX/PDF exports',
          ],
          fr: [
            'Titres, listes, tableaux & compteur de mots',
            '14 outils IA avec aperçu éditable avant insertion',
            'Citations vérifiées & exports DOCX/PDF',
          ],
          ar: [
            'العناوين والقوائم والجداول وعداد الكلمات',
            '14 أداة كتابة مع معاينة قابلة للتعديل قبل الاستبدال',
            'استشهادات موثقة من المكتبة وتصدير DOCX وPDF',
          ],
        },
      },
      {
        id: 'citations',
        path: '/references',
        labelKey: 'citations',
        icon: 'quote',
        implemented: true,
        description: {
          en: 'Full reference manager with collections, tags, duplicate detection, 6 citation styles, and BibTeX/RIS/CSV exports.',
          fr: 'Gestionnaire de références complet avec collections, étiquettes, doublons, 6 styles et exports BibTeX/RIS/CSV.',
          ar: 'مدير مراجع متكامل بالمجموعات والوسوم وكشف التكرار و6 أنماط توثيق وتصدير BibTeX/RIS/CSV.',
        },
        capabilities: {
          en: [
            'Automated in-text to bibliography reconciliation',
            'Multiple journal citation style templates',
            'Missing metadata validation warnings',
          ],
          fr: [
            'Réconciliation automatique texte / bibliographie',
            'Modèles de styles bibliographiques multiples',
            'Alertes de métadonnées incomplètes',
          ],
          ar: [
            'مطابقة تلقائية بين الاستشهاد النصي وقائمة المراجع',
            'قوالب متعددة لأنماط التوثيق العلمي',
            'تنبيهات عند نقص البيانات الوصفية',
          ],
        },
      },
      {
        id: 'mentor',
        path: '/writing-assistant',
        labelKey: 'academicMentor',
        icon: 'graduation-cap',
        implemented: true,
        description: {
          en: 'Academic English & scientific communication assistant with 19 language actions, an original 12-category multilingual phrase bank, favorites, and direct Writing Studio sync.',
          fr: 'Assistant de rédaction scientifique avec 19 actions linguistiques, une banque de tournures multilingue originale en 12 catégories, favoris et lien direct au Studio.',
          ar: 'مساعد الكتابة العلمية والأكاديمية بـ19 إجراءً لغوياً وبنك عبارات أصلي متعدد اللغات في 12 فئة مع المفضلة والربط المباشر بالاستوديو.',
        },
        capabilities: {
          en: [
            '19 academic language & section improvement actions',
            '12-category EN/FR/AR phrase bank with favorites',
            'Direct revision handoff to Writing Studio',
          ],
          fr: [
            '19 actions d’amélioration académique et structurelle',
            'Banque de tournures EN/FR/AR en 12 catégories',
            'Transfert direct des révisions vers le Studio',
          ],
          ar: [
            '19 إجراءً لتحسين اللغة والأقسام العلمية',
            'بنك عبارات EN/FR/AR في 12 فئة مع المفضلة',
            'إرسال مباشر للمراجعات إلى استوديو الكتابة',
          ],
        },
      },
    ],
  },
  {
    key: 'publication',
    items: [
      {
        id: 'review',
        path: '/manuscript-checker',
        labelKey: 'peerReview',
        icon: 'shield-check',
        implemented: true,
        description: {
          en: 'Explicit 17-category manuscript readiness checker linked with Writing Studio, My Documents, and Reference Manager.',
          fr: 'Vérificateur de manuscrit en 17 catégories relié au Studio, à Mes documents et au gestionnaire de références.',
          ar: 'مدقق جاهزية المخطوطة عبر 17 معياراً صريحاً مرتبط باستوديو الكتابة ومستنداتي ومدير المراجع.',
        },
        capabilities: {
          en: [
            '17 explicit structure, citation & declaration checks',
            'Rule-based score with honesty disclaimer',
            'Markdown & JSON report export',
          ],
          fr: [
            '17 vérifications explicites de structure et citations',
            'Score transparent fondé sur des règles',
            'Export de rapport Markdown et JSON',
          ],
          ar: [
            '17 فحصاً صريحاً للبنية والاستشهادات والتصريحات',
            'تقييم واضح قائم على القواعد',
            'تصدير التقارير بصيغتي Markdown وJSON',
          ],
        },
      },
      {
        id: 'publish',
        path: '/journal-finder',
        labelKey: 'journalPrep',
        icon: 'send',
        implemented: true,
        description: {
          en: 'Live OpenAlex journal discovery, Gemini matching over real retrieved journals, and saved guideline verification.',
          fr: 'Recherche de revues via OpenAlex, correspondance IA sur des revues réelles et suivi des consignes vérifiées.',
          ar: 'اكتشاف المجلات العلمية الحقيقية عبر OpenAlex ومطابقة الذكاء الاصطناعي ومتابعة الإرشادات الموثقة.',
        },
        capabilities: {
          en: [
            'OpenAlex live filters (OA, DOAJ, country, publisher)',
            'Gemini scope matching with no fabricated metadata',
            'Saved shortlist with verification tracking',
          ],
          fr: [
            'Filtres OpenAlex en direct (OA, DOAJ, pays, éditeur)',
            'Correspondance IA sans métadonnées inventées',
            'Liste courte avec suivi de vérification',
          ],
          ar: [
            'فلاتر OpenAlex المباشرة (الوصول المفتوح وDOAJ والبلد)',
            'مطابقة ذكية دون اختلاق بيانات أو رسوم',
            'قائمة مفضلة لتتبع التوثيق والإرشادات',
          ],
        },
      },
    ],
  },
  {
    key: 'institution',
    items: [
      {
        id: 'supervision',
        path: '/workspace/supervision',
        labelKey: 'supervision',
        icon: 'users',
        implemented: false,
        plannedPrompt: 'Future Module',
        description: {
          en: 'Advisor-student cohort tracking, milestone approvals, and institutional governance.',
          fr: 'Suivi de cohortes encadrants-étudiants, validation de jalons et gouvernance.',
          ar: 'متابعة مجموعات الإشراف واعتماد المراحل والحوكمة المؤسسية.',
        },
        capabilities: {
          en: [
            'Role-scoped advisor and advisee assignments',
            'Milestone submission and feedback timestamps',
            'Departmental research activity summaries',
          ],
          fr: [
            'Affectations encadrant/étudiant par rôle',
            'Validation horodatée des jalons',
            'Synthèses d’activité départementales',
          ],
          ar: [
            'إدارة علاقات المشرفين والطلبة حسب الأدوار',
            'توثيق اعتماد المراحل والملاحظات',
            'ملخصات الأنشطة البحثية للأقسام',
          ],
        },
      },
      {
        id: 'admin',
        path: '/admin',
        labelKey: 'admin',
        icon: 'shield-alert',
        implemented: true,
        description: {
          en: 'Role-restricted platform administration console for metrics, users, content management, API health, and audit logs.',
          fr: 'Console d’administration réservée au rôle administrateur : métriques, utilisateurs, contenus, santé API et journaux d’audit.',
          ar: 'لوحة إدارة محصورة بدور المسؤول: الإحصاءات والمستخدمون والمحتوى وحالة الخدمات وسجلات التدقيق.',
        },
        capabilities: {
          en: ['PostgreSQL metrics & user governance', 'Templates, FAQs, announcements & journals', 'AI usage, error & audit logs'],
          fr: ['Métriques PostgreSQL & gouvernance', 'Modèles, FAQ, annonces et revues', 'Journaux IA, erreurs et audit'],
          ar: ['إحصاءات PostgreSQL وإدارة المستخدمين', 'القوالب والأسئلة الشائعة والإعلانات والمجلات', 'سجلات استخدام الذكاء والأخطاء والتدقيق'],
        },
      },
      {
        id: 'settings',
        path: '/settings',
        labelKey: 'settings',
        icon: 'settings',
        implemented: true,
        description: {
          en: 'Profile preferences, academic role settings, institution link, and language defaults.',
          fr: 'Préférences de profil, rôle académique, affiliation et langue par défaut.',
          ar: 'إعدادات الملف الشخصي والدور الأكاديمي والمؤسسة واللغة الافتراضية.',
        },
        capabilities: {
          en: [
            'Academic profile and institutional affiliation',
            'Default English, French, or Arabic RTL preference',
            'Optional ORCID identity linkage',
          ],
          fr: [
            'Profil académique et affiliation institutionnelle',
            'Langue par défaut (EN, FR, AR RTL)',
            'Liaison optionnelle de l’identifiant ORCID',
          ],
          ar: [
            'الملف الأكاديمي والانتماء المؤسسي',
            'تحديد اللغة الافتراضية (الإنجليزية أو الفرنسية أو العربية)',
            'ربط اختياري لهوية ORCID',
          ],
        },
      },
    ],
  },
];

export const ALL_WORKSPACE_ITEMS: NavItemConfig[] = WORKSPACE_NAVIGATION.flatMap(
  (group) => group.items,
);

export function findNavItemByPath(pathname: string): NavItemConfig | undefined {
  return ALL_WORKSPACE_ITEMS.find((item) => item.path === pathname);
}
