import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpenText,
  Bot,
  ClipboardList,
  FilePenLine,
  Files,
  FlaskConical,
  FolderKanban,
  FolderPlus,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  Quote,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { ProjectFormModal } from '../components/projects/ProjectFormModal.tsx';
import {
  formatActivityAction,
  formatShortDate,
  getAcademicLevelLabel,
  getProjectStatusLabel,
  getStageLabel,
} from '../components/projects/projectLabels.ts';
import type {
  ApiSuccessResponse,
  DashboardSummary,
  ResearchProject,
} from '../types/index.ts';

interface HubModule {
  id: string;
  to: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

interface HubSection {
  key: string;
  title: string;
  modules: HubModule[];
}

export function WorkspaceOverviewPage() {
  const { locale, dir } = useI18n();
  const { profile, firebaseUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadHub = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<DashboardSummary>>('/dashboard');
      setSummary(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your workspace overview.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      loadHub();
    } else {
      setSummary(null);
      setLoading(false);
    }
  }, [firebaseUser, loadHub]);

  const handleCreateProject = async (payload: Record<string, unknown>) => {
    setCreating(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject>>('/projects', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setShowCreateModal(false);
      showToast(copy.projectCreated, 'success');
      navigate(`/projects/${res.data.id}`);
    } finally {
      setCreating(false);
    }
  };

  const copy = {
    en: {
      eyebrow: 'GNEXIA Research Hub',
      welcomePrefix: 'Welcome',
      subtitle:
        'Launch your projects, scholarly discovery, systematic reviews, writing studio, and publication tools from one connected workspace.',
      newProject: 'New Project',
      openDashboard: 'Detailed Dashboard',
      allProjects: 'All Projects',
      statProjects: 'Research Projects',
      statReferences: 'References Saved',
      statDocuments: 'Documents Created',
      statReviews: 'Active Reviews',
      modulesHeading: 'Research Modules',
      modulesSubtitle: 'All connected workflows backed by your personal PostgreSQL library.',
      openModule: 'Open',
      recentProjectsHeading: 'Recent Projects',
      recentActivityHeading: 'Recent Activity',
      viewAll: 'View all',
      noProjectsTitle: 'No research projects yet',
      noProjectsBody:
        'Create your first research project to organize questions, literature, documents, and milestones.',
      noActivityTitle: 'No activity recorded yet',
      noActivityBody:
        'Your updates across projects, tasks, references, and manuscripts will appear here.',
      progressLabel: 'Progress',
      projectCreated: 'Research project created.',
      futureNote: 'Planned future feature',
      supervisionTitle: 'Institutional Supervision',
      supervisionDesc:
        'Advisor-student cohort tracking and milestone approvals are reserved for a future release.',
      viewScope: 'View planned scope',
      adminTitle: 'Administration Console',
      adminDesc: 'Platform metrics, user governance, content management, and audit logs.',
      groups: {
        core: 'Core Workspace',
        research: 'Discovery & Research Design',
        writing: 'Writing & Academic Language',
        publication: 'Publication & Account',
      },
      modules: {
        projects: {
          title: 'Projects',
          desc: 'Manage research projects with 11-tab workspaces, tasks, notes, and documents.',
        },
        dashboard: {
          title: 'Dashboard',
          desc: 'Track completion progress, upcoming deadlines, and saved references.',
        },
        aiAssistant: {
          title: 'AI Research Assistant',
          desc: 'Context-aware Gemini research chat grounded in your projects and references.',
        },
        notifications: {
          title: 'Notifications',
          desc: 'Review project, task, document, and system updates in one feed.',
        },
        literature: {
          title: 'Literature Discovery',
          desc: 'Search Crossref, OpenAlex, and Semantic Scholar, or resolve DOIs directly.',
        },
        references: {
          title: 'References',
          desc: 'Collections, tags, duplicate detection, 6 citation styles, and BibTeX/RIS/CSV export.',
        },
        literatureReview: {
          title: 'Systematic Review & PRISMA',
          desc: 'Boolean search logs, 7-stage screening, data extraction, synthesis, and PRISMA flow.',
        },
        researchGap: {
          title: 'Research Gap Analysis',
          desc: 'Identify candidate gaps grounded in your topic and saved scholarly evidence.',
        },
        methodology: {
          title: 'Methodology Assistant',
          desc: 'Build designs, philosophy, sampling, rigor, and ethics protocols with AI guidance.',
        },
        writingStudio: {
          title: 'Academic Writing Studio',
          desc: 'Rich editor with autosave, version history, 14 AI tools, citations, and DOCX/PDF export.',
        },
        documents: {
          title: 'Documents & Exports',
          desc: 'Unified library for Writing Studio manuscripts and project documents with DOCX, PDF, and MD exports.',
        },
        writingAssistant: {
          title: 'Scientific Writing Assistant',
          desc: '19 academic English editing actions, multilingual phrase bank, and saved revisions.',
        },
        manuscriptChecker: {
          title: 'Manuscript Checker',
          desc: '17-category readiness review for structure, citations, and journal compliance.',
        },
        journalFinder: {
          title: 'Journal Finder',
          desc: 'Live OpenAlex journal discovery, scope matching, and guideline verification.',
        },
        profile: {
          title: 'Profile',
          desc: 'Update your academic identity, discipline, affiliation, and research bio.',
        },
        settings: {
          title: 'Settings',
          desc: 'Manage language (EN/FR/AR), citation defaults, privacy, and ORCID linkage.',
        },
      },
    },
    fr: {
      eyebrow: 'Hub de Recherche GNEXIA',
      welcomePrefix: 'Bienvenue',
      subtitle:
        'Accédez à vos projets, à la découverte scientifique, aux revues systématiques, au studio de rédaction et aux outils de publication.',
      newProject: 'Nouveau projet',
      openDashboard: 'Tableau de bord détaillé',
      allProjects: 'Tous les projets',
      statProjects: 'Projets de recherche',
      statReferences: 'Références enregistrées',
      statDocuments: 'Documents créés',
      statReviews: 'Revues actives',
      modulesHeading: 'Modules de recherche',
      modulesSubtitle: 'Tous vos workflows connectés à votre espace PostgreSQL personnel.',
      openModule: 'Ouvrir',
      recentProjectsHeading: 'Projets récents',
      recentActivityHeading: 'Activité récente',
      viewAll: 'Voir tout',
      noProjectsTitle: 'Aucun projet pour le moment',
      noProjectsBody:
        'Créez votre premier projet pour organiser vos questions, références, documents et jalons.',
      noActivityTitle: 'Aucune activité récente',
      noActivityBody:
        'Vos actions sur les projets, tâches, références et manuscrits apparaîtront ici.',
      progressLabel: 'Progression',
      projectCreated: 'Projet de recherche créé.',
      futureNote: 'Fonctionnalité future prévue',
      supervisionTitle: 'Encadrement institutionnel',
      supervisionDesc:
        'Le suivi de cohortes encadrants-étudiants et la validation de jalons sont prévus pour une future version.',
      viewScope: 'Voir le périmètre',
      adminTitle: 'Console d’administration',
      adminDesc: 'Métriques, gouvernance des utilisateurs, contenus et journaux d’audit.',
      groups: {
        core: 'Espace principal',
        research: 'Découverte et méthodologie',
        writing: 'Rédaction et langue académique',
        publication: 'Publication et compte',
      },
      modules: {
        projects: {
          title: 'Projets',
          desc: 'Gérez vos projets dans un espace dédié à 11 onglets avec tâches, notes et documents.',
        },
        dashboard: {
          title: 'Tableau de bord',
          desc: 'Suivez la progression, les échéances à venir et vos références récentes.',
        },
        aiAssistant: {
          title: 'Assistant IA de recherche',
          desc: 'Discussion académique Gemini ancrée dans vos projets et vos références.',
        },
        notifications: {
          title: 'Notifications',
          desc: 'Consultez les mises à jour de projets, tâches, documents et système.',
        },
        literature: {
          title: 'Découverte documentaire',
          desc: 'Recherchez via Crossref, OpenAlex et Semantic Scholar, ou résolvez un DOI.',
        },
        references: {
          title: 'Références',
          desc: 'Collections, étiquettes, doublons, 6 styles de citation et exports BibTeX/RIS/CSV.',
        },
        literatureReview: {
          title: 'Revue systématique & PRISMA',
          desc: 'Requêtes booléennes, sélection en 7 étapes, extraction, synthèse et diagramme PRISMA.',
        },
        researchGap: {
          title: 'Analyse des lacunes',
          desc: 'Identifiez des lacunes de recherche potentielles à partir de vos sources réelles.',
        },
        methodology: {
          title: 'Assistant méthodologique',
          desc: 'Structurez le design, la philosophie, l’échantillonnage, la rigueur et l’éthique.',
        },
        writingStudio: {
          title: 'Studio de rédaction',
          desc: 'Éditeur riche, sauvegarde auto, versions, 14 outils IA, citations et export DOCX/PDF.',
        },
        documents: {
          title: 'Documents et exports',
          desc: 'Bibliothèque unifiée regroupant les manuscrits du Studio et les documents de projet avec export DOCX, PDF et MD.',
        },
        writingAssistant: {
          title: 'Assistant d’écriture scientifique',
          desc: '19 actions linguistiques, banque de tournures multilingue et historique des révisions.',
        },
        manuscriptChecker: {
          title: 'Vérificateur de manuscrit',
          desc: '17 catégories de conformité couvrant structure, citations et déclarations.',
        },
        journalFinder: {
          title: 'Recherche de revues',
          desc: 'Découverte OpenAlex en direct, adéquation IA et suivi des consignes éditoriales.',
        },
        profile: {
          title: 'Profil',
          desc: 'Mettez à jour votre identité académique, discipline, institution et biographie.',
        },
        settings: {
          title: 'Paramètres',
          desc: 'Langue (EN/FR/AR), style de citation par défaut, confidentialité et liaison ORCID.',
        },
      },
    },
    ar: {
      eyebrow: 'مركز أبحاث GNEXIA',
      welcomePrefix: 'مرحباً',
      subtitle:
        'أدر مشاريعك والبحث العلمي والمراجعات المنهجية واستوديو الكتابة وأدوات النشر من مساحة عمل موحدة.',
      newProject: 'مشروع جديد',
      openDashboard: 'لوحة التحكم التفصيلية',
      allProjects: 'جميع المشاريع',
      statProjects: 'المشاريع البحثية',
      statReferences: 'المراجع المحفوظة',
      statDocuments: 'المستندات المنشأة',
      statReviews: 'المراجعات النشطة',
      modulesHeading: 'وحدات البحث',
      modulesSubtitle: 'جميع المسارات العلمية متصلة بقاعدة بيانات PostgreSQL الخاصة بك.',
      openModule: 'فتح',
      recentProjectsHeading: 'المشاريع الأخيرة',
      recentActivityHeading: 'النشاط الأخير',
      viewAll: 'عرض الكل',
      noProjectsTitle: 'لا توجد مشاريع بحثية بعد',
      noProjectsBody:
        'أنشئ مشروعك البحثي الأول لتنظيم الأسئلة والمراجع والمستندات والمهام.',
      noActivityTitle: 'لا يوجد نشاط مسجّل بعد',
      noActivityBody:
        'ستظهر تحديثاتك عبر المشاريع والمهام والمراجع والمخطوطات هنا.',
      progressLabel: 'التقدم',
      projectCreated: 'تم إنشاء المشروع البحثي.',
      futureNote: 'ميزة مستقبلية مخططة',
      supervisionTitle: 'الإشراف المؤسسي',
      supervisionDesc:
        'متابعة مجموعات المشرفين والطلبة واعتماد المراحل محجوزة لإصدار مستقبلي.',
      viewScope: 'عرض النطاق المخطط',
      adminTitle: 'لوحة الإدارة',
      adminDesc: 'إحصاءات المنصة وإدارة المستخدمين والمحتوى وسجلات التدقيق.',
      groups: {
        core: 'مساحة العمل الأساسية',
        research: 'الاستكشاف وتصميم البحث',
        writing: 'الكتابة واللغة الأكاديمية',
        publication: 'النشر والحساب',
      },
      modules: {
        projects: {
          title: 'المشاريع',
          desc: 'إدارة المشاريع البحثية عبر مساحات عمل من 11 تبويباً للمهام والملاحظات والمستندات.',
        },
        dashboard: {
          title: 'لوحة التحكم',
          desc: 'متابعة نسب الإنجاز والمهام القادمة وأحدث المراجع المحفوظة.',
        },
        aiAssistant: {
          title: 'المساعد البحثي الذكي',
          desc: 'محادثة بحثية مدعومة بـ Gemini ومرتبطة بسياق مشاريعك ومراجعك.',
        },
        notifications: {
          title: 'الإشعارات',
          desc: 'عرض تحديثات المشاريع والمهام والمستندات والنظام في مكان واحد.',
        },
        literature: {
          title: 'استكشاف الأدبيات',
          desc: 'البحث في Crossref وOpenAlex وSemantic Scholar أو حل معرفات DOI مباشرة.',
        },
        references: {
          title: 'المراجع',
          desc: 'مجموعات ووسوم وكشف التكرار و6 أنماط توثيق وتصدير BibTeX/RIS/CSV.',
        },
        literatureReview: {
          title: 'المراجعة المنهجية وPRISMA',
          desc: 'استعلامات بوليانية وفرز من 7 مراحل واستخلاص البيانات ومخطط PRISMA.',
        },
        researchGap: {
          title: 'تحليل الفجوات البحثية',
          desc: 'استكشاف الفجوات العلمية المحتملة بالاستناد إلى موضوعك ومراجعك المحفوظة.',
        },
        methodology: {
          title: 'مساعد المنهجية',
          desc: 'بناء التصميم والفلسفة والعينات والضبط المنهجي والأخلاقيات بإرشاد ذكي.',
        },
        writingStudio: {
          title: 'استوديو الكتابة الأكاديمية',
          desc: 'محرر متقدم مع الحفظ التلقائي والإصدارات و14 أداة ذكاء اصطناعي وتصدير DOCX وPDF.',
        },
        documents: {
          title: 'المستندات والتصدير',
          desc: 'مكتبة موحدة تجمع مخطوطات الاستوديو ومستندات المشاريع مع التصدير بصيغ DOCX وPDF وMD.',
        },
        writingAssistant: {
          title: 'مساعد الكتابة العلمية',
          desc: '19 إجراءً لتحرير اللغة الأكاديمية وبنك عبارات متعدد اللغات وسجل مراجعات محفوظ.',
        },
        manuscriptChecker: {
          title: 'مدقق المخطوطة',
          desc: '17 معياراً صريحاً لفحص البنية والاستشهادات والتوافق مع المجلات.',
        },
        journalFinder: {
          title: 'باحث المجلات العلمية',
          desc: 'اكتشاف المجلات عبر OpenAlex ومطابقة النطاق ومتابعة الإرشادات الموثقة.',
        },
        profile: {
          title: 'الملف الشخصي',
          desc: 'تحديث الهوية الأكاديمية والتخصص والانتماء المؤسسي والنبذة البحثية.',
        },
        settings: {
          title: 'الإعدادات',
          desc: 'إدارة اللغة (EN/FR/AR) ونمط التوثيق الافتراضي والخصوصية وربط ORCID.',
        },
      },
    },
  }[locale];

  const sections: HubSection[] = [
    {
      key: 'core',
      title: copy.groups.core,
      modules: [
        {
          id: 'projects',
          to: '/projects',
          icon: FolderKanban,
          title: copy.modules.projects.title,
          description: copy.modules.projects.desc,
        },
        {
          id: 'dashboard',
          to: '/dashboard',
          icon: LayoutDashboard,
          title: copy.modules.dashboard.title,
          description: copy.modules.dashboard.desc,
        },
        {
          id: 'ai-assistant',
          to: '/ai-assistant',
          icon: Bot,
          title: copy.modules.aiAssistant.title,
          description: copy.modules.aiAssistant.desc,
        },
        {
          id: 'notifications',
          to: '/notifications',
          icon: Bell,
          title: copy.modules.notifications.title,
          description: copy.modules.notifications.desc,
        },
      ],
    },
    {
      key: 'research',
      title: copy.groups.research,
      modules: [
        {
          id: 'literature',
          to: '/literature',
          icon: BookOpenText,
          title: copy.modules.literature.title,
          description: copy.modules.literature.desc,
        },
        {
          id: 'references',
          to: '/references',
          icon: Quote,
          title: copy.modules.references.title,
          description: copy.modules.references.desc,
        },
        {
          id: 'literature-review',
          to: '/literature-review',
          icon: ClipboardList,
          title: copy.modules.literatureReview.title,
          description: copy.modules.literatureReview.desc,
        },
        {
          id: 'research-gap',
          to: '/research-gap',
          icon: Lightbulb,
          title: copy.modules.researchGap.title,
          description: copy.modules.researchGap.desc,
        },
        {
          id: 'methodology',
          to: '/methodology',
          icon: FlaskConical,
          title: copy.modules.methodology.title,
          description: copy.modules.methodology.desc,
        },
      ],
    },
    {
      key: 'writing',
      title: copy.groups.writing,
      modules: [
        {
          id: 'writing-studio',
          to: '/writing-studio',
          icon: FilePenLine,
          title: copy.modules.writingStudio.title,
          description: copy.modules.writingStudio.desc,
        },
        {
          id: 'documents',
          to: '/documents',
          icon: Files,
          title: copy.modules.documents.title,
          description: copy.modules.documents.desc,
        },
        {
          id: 'writing-assistant',
          to: '/writing-assistant',
          icon: GraduationCap,
          title: copy.modules.writingAssistant.title,
          description: copy.modules.writingAssistant.desc,
        },
      ],
    },
    {
      key: 'publication',
      title: copy.groups.publication,
      modules: [
        {
          id: 'manuscript-checker',
          to: '/manuscript-checker',
          icon: ShieldCheck,
          title: copy.modules.manuscriptChecker.title,
          description: copy.modules.manuscriptChecker.desc,
        },
        {
          id: 'journal-finder',
          to: '/journal-finder',
          icon: Send,
          title: copy.modules.journalFinder.title,
          description: copy.modules.journalFinder.desc,
        },
        {
          id: 'profile',
          to: '/profile',
          icon: User,
          title: copy.modules.profile.title,
          description: copy.modules.profile.desc,
        },
        {
          id: 'settings',
          to: '/settings',
          icon: Settings,
          title: copy.modules.settings.title,
          description: copy.modules.settings.desc,
        },
      ],
    },
  ];

  const displayName = profile?.displayName ?? firebaseUser?.displayName ?? 'Researcher';
  const arrowClass = `w-3.5 h-3.5 transition-transform ${
    dir === 'rtl' ? 'rotate-180 group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'
  }`;

  const kpis = [
    {
      key: 'projects',
      label: copy.statProjects,
      value: summary?.stats.totalProjects ?? 0,
      to: '/projects',
    },
    {
      key: 'references',
      label: copy.statReferences,
      value: summary?.stats.referencesSaved ?? 0,
      to: '/references',
    },
    {
      key: 'documents',
      label: copy.statDocuments,
      value: summary?.stats.documentsCreated ?? 0,
      to: '/documents',
    },
    {
      key: 'reviews',
      label: copy.statReviews,
      value: summary?.stats.activeLiteratureReviews ?? 0,
      to: '/literature-review',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Header & Quick Actions */}
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between border-b border-[#DCE3EC] pb-6">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-semibold tracking-wide text-[#18A6A6] uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F] tracking-[-0.02em]">
            {copy.welcomePrefix}, {displayName}
          </h1>
          <p className="text-sm text-[#4B5B70] max-w-2xl leading-relaxed">
            {profile ? (
              <>
                <span className="font-medium text-[#10253F]">
                  {getAcademicLevelLabel(locale, profile.academicRole)}
                </span>
                {profile.researchDiscipline ? (
                  <>
                    <span className="mx-2 text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                    <span>{profile.researchDiscipline}</span>
                  </>
                ) : null}
                {profile.institutionName ? (
                  <>
                    <span className="mx-2 text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                    <span>{profile.institutionName}</span>
                  </>
                ) : null}
              </>
            ) : (
              copy.subtitle
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            {copy.newProject}
          </Button>
          <Link to="/dashboard">
            <Button variant="secondary" size="sm">
              <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
              {copy.openDashboard}
            </Button>
          </Link>
          <Link to="/projects">
            <Button variant="secondary" size="sm">
              <FolderKanban className="w-4 h-4" aria-hidden="true" />
              {copy.allProjects}
            </Button>
          </Link>
        </div>
      </header>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* Real User-Specific PostgreSQL Statistics */}
      <section aria-label="Workspace metrics">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((item) => (
              <Skeleton key={item.key} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x rtl:lg:divide-x-reverse divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white overflow-hidden">
            {kpis.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                className="group p-5 hover:bg-[#F8FAFC] transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-xs font-medium text-[#64748B] group-hover:text-[#10253F] transition-colors">
                  {item.label}
                </span>
                <span className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#10253F]">
                  {item.value}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent Projects & Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card padding="none" surface="white" className="lg:col-span-3 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#DCE3EC] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#10253F]">
              {copy.recentProjectsHeading}
            </h2>
            <Link
              to="/projects"
              className="text-xs font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
            >
              {copy.viewAll}
            </Link>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          ) : !summary || summary.recentProjects.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<FolderKanban className="w-5 h-5" aria-hidden="true" />}
                title={copy.noProjectsTitle}
                description={copy.noProjectsBody}
                action={
                  <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
                    <FolderPlus className="w-4 h-4" aria-hidden="true" />
                    {copy.newProject}
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-[#E8EDF3]">
              {summary.recentProjects.map((project) => (
                <li key={project.id}>
                  <Link
                    to={`/projects/${project.id}`}
                    className="group flex flex-col gap-2 px-5 py-4 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[#10253F] group-hover:text-[#244C75] truncate">
                          {project.title}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          <span>{project.discipline}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{getStageLabel(locale, project.stage)}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{getProjectStatusLabel(locale, project.status)}</span>
                        </p>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[#64748B] shrink-0">
                        {formatShortDate(project.updatedAt, locale)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        className="h-1.5 flex-1 rounded-full bg-[#E8EDF3] overflow-hidden"
                        aria-label={`${copy.progressLabel}: ${project.progressPercent}%`}
                      >
                        <div
                          className="h-full rounded-full bg-[#18A6A6]"
                          style={{ width: `${Math.min(100, Math.max(0, project.progressPercent))}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[#4B5B70] shrink-0 w-9 text-end">
                        {project.progressPercent}%
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card padding="none" surface="white" className="lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#DCE3EC] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#10253F]">
              {copy.recentActivityHeading}
            </h2>
            <Link
              to="/notifications"
              className="text-xs font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
            >
              {copy.modules.notifications.title}
            </Link>
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              <Skeleton className="h-11 w-full rounded-md" />
              <Skeleton className="h-11 w-full rounded-md" />
              <Skeleton className="h-11 w-full rounded-md" />
            </div>
          ) : !summary || summary.recentActivity.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Bell className="w-5 h-5" aria-hidden="true" />}
                title={copy.noActivityTitle}
                description={copy.noActivityBody}
              />
            </div>
          ) : (
            <ul className="divide-y divide-[#E8EDF3]">
              {summary.recentActivity.slice(0, 6).map((item) => (
                <li key={item.id} className="px-5 py-3.5 space-y-0.5">
                  <p className="text-xs font-medium text-[#10253F] line-clamp-1">
                    {formatActivityAction(locale, item.action)}
                  </p>
                  <p className="text-xs text-[#4B5B70] truncate">{item.entityTitle}</p>
                  <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {formatShortDate(item.createdAt, locale)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {/* Complete Research Modules Directory */}
      <section aria-labelledby="hub-modules-heading" className="space-y-6">
        <div className="border-b border-[#DCE3EC] pb-3">
          <h2
            id="hub-modules-heading"
            className="font-display text-xl sm:text-2xl font-semibold text-[#10253F]"
          >
            {copy.modulesHeading}
          </h2>
          <p className="mt-1 text-sm text-[#4B5B70]">{copy.modulesSubtitle}</p>
        </div>

        <div className="space-y-8">
          {sections.map((section) => (
            <div key={section.key} className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
                {section.title}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {section.modules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <Link
                      key={mod.id}
                      to={mod.to}
                      className="group flex flex-col justify-between gap-4 rounded-lg border border-[#DCE3EC] bg-white p-5 hover:border-[#244C75] hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EDF1F6] text-[#10253F] group-hover:bg-[#10253F] group-hover:text-white transition-colors">
                            <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                          </span>
                          <h4 className="text-sm font-semibold text-[#10253F]">{mod.title}</h4>
                        </div>
                        <p className="text-xs text-[#4B5B70] leading-relaxed">{mod.description}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#244C75] group-hover:text-[#10253F]">
                        {copy.openModule}
                        <ArrowRight className={arrowClass} aria-hidden="true" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Administrator entry (role-restricted visibility) */}
        {profile?.role === 'administrator' ? (
          <Link
            to="/admin"
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-[#244C75]/35 bg-[#F8FAFC] p-5 hover:border-[#10253F] transition-colors"
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#10253F] text-[#5ED4D4]">
                <ShieldAlert className="w-[18px] h-[18px]" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <h4 className="text-sm font-semibold text-[#10253F]">{copy.adminTitle}</h4>
                <p className="text-xs text-[#4B5B70]">{copy.adminDesc}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10253F] shrink-0">
              {copy.openModule}
              <ArrowRight className={arrowClass} aria-hidden="true" />
            </span>
          </Link>
        ) : null}

        {/* Planned Future Feature Notice (no invented functionality) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-dashed border-[#CBD5E1] bg-white px-5 py-4">
          <div className="flex items-start gap-3">
            <Users className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-[#64748B]">{copy.futureNote}</p>
              <p className="text-sm font-medium text-[#10253F]">{copy.supervisionTitle}</p>
              <p className="text-xs text-[#4B5B70]">{copy.supervisionDesc}</p>
            </div>
          </div>
          <Link
            to="/workspace/supervision"
            className="text-xs font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2 shrink-0"
          >
            {copy.viewScope}
          </Link>
        </div>
      </section>

      <ProjectFormModal
        open={showCreateModal}
        mode="create"
        submitting={creating}
        defaultInstitution={profile?.institutionName}
        defaultDiscipline={profile?.researchDiscipline}
        defaultAcademicLevel={profile?.academicRole}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateProject}
      />
    </div>
  );
}
