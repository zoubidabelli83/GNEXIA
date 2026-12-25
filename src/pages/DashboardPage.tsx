import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  FileText,
  FolderOpen,
  FolderPlus,
  Layers,
  Settings,
  User,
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
  getResearchTypeLabel,
  getStageLabel,
  getTaskPriorityLabel,
} from '../components/projects/projectLabels.ts';
import type {
  ApiSuccessResponse,
  DashboardSummary,
  ResearchProject,
} from '../types/index.ts';

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function DashboardPage() {
  const { locale } = useI18n();
  const { profile, firebaseUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<number | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<DashboardSummary>>('/dashboard');
      setSummary(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      loadDashboard();
    }
  }, [firebaseUser, loadDashboard]);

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

  const handleCompleteTask = async (projectId: number, taskId: number) => {
    setCompletingTaskId(taskId);
    try {
      await authenticatedRequest(`/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      });
      showToast(copy.taskCompleted, 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update task.', 'error');
    } finally {
      setCompletingTaskId(null);
    }
  };

  const copy = {
    en: {
      welcomePrefix: 'Welcome back',
      subtitle: 'Your live research overview backed by PostgreSQL.',
      newProject: 'New Project',
      viewProjects: 'All Projects',
      editProfile: 'Profile',
      accountSettings: 'Settings',
      statProjects: 'Research Projects',
      statReferences: 'References Saved',
      statDocuments: 'Documents Created',
      statReviews: 'Active Literature Reviews',
      onboardingTitle: 'Getting started with GNEXIA',
      onboardingBody:
        'Your research workspace is ready. Follow these steps to establish your first project record.',
      step1: 'Complete your academic profile, discipline, and default citation style.',
      step2: 'Create your first research project with problem statement and objectives.',
      step3: 'Search Semantic Scholar inside your project workspace and save references.',
      step4: 'Add research tasks and milestones to track real completion progress.',
      recentProjects: 'Recently Edited Projects',
      seeAll: 'View all',
      noProjectsTitle: 'No research projects yet',
      noProjectsBody: 'Create your first research project to begin tracking questions, literature, documents, and tasks.',
      upcomingTasks: 'Upcoming Tasks',
      noTasks: 'No pending tasks. Add tasks inside a project workspace to track deadlines.',
      markComplete: 'Mark task complete',
      recentReferences: 'Recently Saved References',
      noReferences: 'No saved references yet. Use the Literature tab inside a project to save real papers.',
      recentActivity: 'Recent Activity',
      noActivity: 'Actions across your projects will appear here.',
      progressLabel: 'Progress',
      dueLabel: 'Due',
      projectCreated: 'Research project created.',
      taskCompleted: 'Task marked complete and project progress updated.',
    },
    fr: {
      welcomePrefix: 'Bon retour',
      subtitle: 'Votre synthèse de recherche en direct connectée à PostgreSQL.',
      newProject: 'Nouveau projet',
      viewProjects: 'Tous les projets',
      editProfile: 'Profil',
      accountSettings: 'Paramètres',
      statProjects: 'Projets de recherche',
      statReferences: 'Références enregistrées',
      statDocuments: 'Documents créés',
      statReviews: 'Revues de littérature actives',
      onboardingTitle: 'Premiers pas avec GNEXIA',
      onboardingBody:
        'Votre espace de recherche est prêt. Suivez ces étapes pour structurer votre premier projet.',
      step1: 'Complétez votre profil académique, votre discipline et votre style de citation.',
      step2: 'Créez votre premier projet avec problématique et objectifs.',
      step3: 'Recherchez sur Semantic Scholar dans le projet pour enregistrer des références.',
      step4: 'Ajoutez des tâches et échéances pour suivre votre progression réelle.',
      recentProjects: 'Projets récemment modifiés',
      seeAll: 'Voir tout',
      noProjectsTitle: 'Aucun projet pour le moment',
      noProjectsBody: 'Créez votre premier projet pour suivre vos questions, lectures, documents et tâches.',
      upcomingTasks: 'Tâches à venir',
      noTasks: 'Aucune tâche en attente. Ajoutez des tâches dans un projet.',
      markComplete: 'Marquer comme terminée',
      recentReferences: 'Références récemment enregistrées',
      noReferences: 'Aucune référence enregistrée pour l’instant.',
      recentActivity: 'Activité récente',
      noActivity: 'Vos actions sur vos projets apparaîtront ici.',
      progressLabel: 'Progression',
      dueLabel: 'Échéance',
      projectCreated: 'Projet de recherche créé.',
      taskCompleted: 'Tâche terminée et progression mise à jour.',
    },
    ar: {
      welcomePrefix: 'مرحباً بعودتك',
      subtitle: 'نظرة عامة حية على أبحاثك متصلة مباشرة بقاعدة بيانات PostgreSQL.',
      newProject: 'مشروع جديد',
      viewProjects: 'جميع المشاريع',
      editProfile: 'الملف الشخصي',
      accountSettings: 'الإعدادات',
      statProjects: 'المشاريع البحثية',
      statReferences: 'المراجع المحفوظة',
      statDocuments: 'المستندات المنشأة',
      statReviews: 'مراجعات الأدبيات النشطة',
      onboardingTitle: 'البدء مع GNEXIA',
      onboardingBody:
        'مساحة العمل البحثية جاهزة. اتبع الخطوات التالية لإعداد مشروعك الأول.',
      step1: 'أكمل ملفك الأكاديمي وتخصصك ونمط التوثيق الافتراضي.',
      step2: 'أنشئ مشروعك البحثي الأول مع الإشكالية والأهداف.',
      step3: 'ابحث في Semantic Scholar داخل مساحة المشروع واحفظ المراجع.',
      step4: 'أضف المهام والمواعيد النهائية لمتابعة نسبة الإنجاز الفعلية.',
      recentProjects: 'المشاريع المعدّلة مؤخراً',
      seeAll: 'عرض الكل',
      noProjectsTitle: 'لا توجد مشاريع بحثية بعد',
      noProjectsBody: 'أنشئ مشروعك الأول للبدء في تنظيم الأسئلة والمراجع والمستندات والمهام.',
      upcomingTasks: 'المهام القادمة',
      noTasks: 'لا توجد مهام معلقة حالياً.',
      markComplete: 'تحديد كمكتملة',
      recentReferences: 'أحدث المراجع المحفوظة',
      noReferences: 'لم يتم حفظ أي مراجع بعد.',
      recentActivity: 'النشاط الأخير',
      noActivity: 'ستظهر أنشطتك عبر المشاريع هنا.',
      progressLabel: 'التقدم',
      dueLabel: 'الاستحقاق',
      projectCreated: 'تم إنشاء المشروع البحثي.',
      taskCompleted: 'تم إنجاز المهمة وتحديث نسبة تقدم المشروع.',
    },
  }[locale];

  const displayName = profile?.displayName ?? firebaseUser?.displayName ?? 'Researcher';
  const isNewUser = summary !== null && summary.stats.totalProjects === 0;

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between border-b border-[#DCE3EC] pb-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
            {copy.welcomePrefix}, {displayName}
          </h1>
          <p className="text-sm text-[#4B5B70]">
            {profile ? (
              <>
                <span>{getAcademicLevelLabel(locale, profile.academicRole)}</span>
                {profile.researchDiscipline ? (
                  <>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{profile.researchDiscipline}</span>
                  </>
                ) : null}
                {profile.institutionName ? (
                  <>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{profile.institutionName}</span>
                  </>
                ) : null}
              </>
            ) : (
              copy.subtitle
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            {copy.newProject}
          </Button>
          <Link to="/projects">
            <Button variant="secondary" size="sm">
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
              {copy.viewProjects}
            </Button>
          </Link>
          <Link to="/profile">
            <Button variant="ghost" size="sm">
              <User className="w-4 h-4" aria-hidden="true" />
              {copy.editProfile}
            </Button>
          </Link>
          <Link to="/settings">
            <Button variant="ghost" size="sm">
              <Settings className="w-4 h-4" aria-hidden="true" />
              {copy.accountSettings}
            </Button>
          </Link>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* Real Database Metrics Strip */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : summary ? (
        <section
          aria-label="Workspace statistics"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium">{copy.statProjects}</span>
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#10253F]">
              {summary.stats.totalProjects}
            </p>
          </div>
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium">{copy.statReferences}</span>
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#10253F]">
              {summary.stats.referencesSaved}
            </p>
          </div>
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium">{copy.statDocuments}</span>
              <FileText className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#10253F]">
              {summary.stats.documentsCreated}
            </p>
          </div>
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium">{copy.statReviews}</span>
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#10253F]">
              {summary.stats.activeLiteratureReviews}
            </p>
          </div>
        </section>
      ) : null}

      {/* Onboarding for new users */}
      {isNewUser ? (
        <Card padding="lg" surface="white" className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#10253F]">{copy.onboardingTitle}</h2>
            <p className="text-sm text-[#4B5B70]">{copy.onboardingBody}</p>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#202B3C] list-decimal list-inside">
            <li className="rounded-md bg-[#F5F7FA] px-4 py-3">{copy.step1}</li>
            <li className="rounded-md bg-[#F5F7FA] px-4 py-3">{copy.step2}</li>
            <li className="rounded-md bg-[#F5F7FA] px-4 py-3">{copy.step3}</li>
            <li className="rounded-md bg-[#F5F7FA] px-4 py-3">{copy.step4}</li>
          </ol>
          <div className="pt-1">
            <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              {copy.newProject}
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Main Two-Column Content */}
      {loading ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <Skeleton className="h-72 xl:col-span-2 rounded-lg" />
          <Skeleton className="h-72 rounded-lg" />
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Left column: Recent projects & saved references */}
          <div className="xl:col-span-2 space-y-6">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#10253F]">{copy.recentProjects}</h2>
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
                >
                  {copy.seeAll}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {summary.recentProjects.length === 0 ? (
                <EmptyState
                  icon={<Layers className="w-5 h-5" aria-hidden="true" />}
                  title={copy.noProjectsTitle}
                  description={copy.noProjectsBody}
                  action={
                    <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>
                      <FolderPlus className="w-4 h-4" aria-hidden="true" />
                      {copy.newProject}
                    </Button>
                  }
                />
              ) : (
                <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                  {summary.recentProjects.map((project) => (
                    <Link
                      key={project.id}
                      to={`/projects/${project.id}`}
                      className="block p-5 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <h3 className="text-sm font-semibold text-[#10253F] truncate">
                            {project.title}
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            <span>{project.discipline}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{getResearchTypeLabel(locale, project.researchType)}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{getStageLabel(locale, project.stage)}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{getProjectStatusLabel(locale, project.status)}</span>
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#64748B] shrink-0">
                          {formatShortDate(project.updatedAt, locale)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-[#EDF1F6] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#18A6A6] transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, project.progressPercent))}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#202B3C] shrink-0">
                          {project.progressPercent}%
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Recently Saved References */}
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[#10253F]">{copy.recentReferences}</h2>
              <div className="rounded-lg border border-[#DCE3EC] bg-white">
                {summary.recentReferences.length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">{copy.noReferences}</p>
                ) : (
                  <ul className="divide-y divide-[#EDF1F6]">
                    {summary.recentReferences.map((ref) => {
                      const safeUrl = isSafeHttpUrl(ref.url) ? ref.url : null;
                      return (
                        <li key={ref.id} className="p-4 space-y-1">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-medium text-[#10253F] leading-snug">
                              {safeUrl ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hover:underline underline-offset-2"
                                >
                                  {ref.title}
                                </a>
                              ) : (
                                ref.title
                              )}
                            </p>
                            {ref.year ? (
                              <span className="font-mono text-xs tabular-nums text-[#64748B] shrink-0">
                                {ref.year}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-[#64748B]">
                            {ref.authors ? <span>{ref.authors}</span> : null}
                            {ref.authors && ref.projectTitle ? (
                              <span className="mx-1.5" aria-hidden="true">·</span>
                            ) : null}
                            {ref.projectTitle ? (
                              <Link
                                to={`/projects/${ref.projectId}`}
                                className="text-[#244C75] hover:underline"
                              >
                                {ref.projectTitle}
                              </Link>
                            ) : null}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          </div>

          {/* Right column: Upcoming tasks & recent activity */}
          <div className="space-y-6">
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[#10253F]">{copy.upcomingTasks}</h2>
              <div className="rounded-lg border border-[#DCE3EC] bg-white">
                {summary.upcomingTasks.length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">{copy.noTasks}</p>
                ) : (
                  <ul className="divide-y divide-[#EDF1F6]">
                    {summary.upcomingTasks.map((task) => (
                      <li key={task.id} className="flex items-start gap-3 p-4">
                        <button
                          type="button"
                          onClick={() => handleCompleteTask(task.projectId, task.id)}
                          disabled={completingTaskId === task.id}
                          aria-label={copy.markComplete}
                          className="mt-0.5 text-[#64748B] hover:text-[#18A6A6] transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                        >
                          <Circle className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-sm font-medium text-[#10253F] leading-snug">
                            {task.title}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {task.projectTitle ? (
                              <Link
                                to={`/projects/${task.projectId}`}
                                className="text-[#244C75] hover:underline"
                              >
                                {task.projectTitle}
                              </Link>
                            ) : null}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{getTaskPriorityLabel(locale, task.priority)}</span>
                            {task.dueDate ? (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {copy.dueLabel} {task.dueDate}
                                </span>
                              </>
                            ) : null}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-[#10253F]">{copy.recentActivity}</h2>
              <div className="rounded-lg border border-[#DCE3EC] bg-white">
                {summary.recentActivity.length === 0 ? (
                  <p className="p-5 text-sm text-[#64748B]">{copy.noActivity}</p>
                ) : (
                  <ul className="divide-y divide-[#EDF1F6]">
                    {summary.recentActivity.map((item) => (
                      <li key={item.id} className="p-3.5 space-y-0.5">
                        <p className="text-xs text-[#202B3C] leading-snug">
                          <span className="font-medium text-[#10253F]">
                            {formatActivityAction(locale, item.action)}
                          </span>{' '}
                          {item.projectId ? (
                            <Link
                              to={`/projects/${item.projectId}`}
                              className="text-[#244C75] hover:underline"
                            >
                              {item.entityTitle}
                            </Link>
                          ) : (
                            <span className="text-[#4B5B70]">{item.entityTitle}</span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                          {formatShortDate(item.createdAt, locale)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : null}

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
