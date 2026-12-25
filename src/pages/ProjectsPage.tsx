import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Copy,
  FolderOpen,
  FolderPlus,
  Layers,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { ProjectFormModal } from '../components/projects/ProjectFormModal.tsx';
import {
  formatShortDate,
  getProjectStatusLabel,
  getResearchTypeLabel,
  getStageLabel,
  PROJECT_STATUS_VALUES,
  RESEARCH_TYPE_VALUES,
  STAGE_VALUES,
} from '../components/projects/projectLabels.ts';
import type {
  ApiSuccessResponse,
  ProjectStatus,
  ResearchLifecycleStage,
  ResearchProject,
  ResearchType,
} from '../types/index.ts';

type ConfirmAction =
  | { type: 'delete'; project: ResearchProject }
  | { type: 'archive'; project: ResearchProject };

export function ProjectsPage() {
  const { locale } = useI18n();
  const { profile, firebaseUser } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<ResearchType | 'all'>('all');
  const [stageFilter, setStageFilter] = useState<ResearchLifecycleStage | 'all'>('all');
  const [sortBy, setSortBy] = useState('updated_desc');

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingProject, setEditingProject] = useState<ResearchProject | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadProjects = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (typeFilter !== 'all') params.set('researchType', typeFilter);
      if (stageFilter !== 'all') params.set('stage', stageFilter);
      if (sortBy) params.set('sort', sortBy);

      const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>(
        `/projects?${params.toString()}`,
      );
      setProjects(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load research projects.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, debouncedSearch, statusFilter, typeFilter, stageFilter, sortBy]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const openCreateModal = () => {
    setEditingProject(null);
    setFormMode('create');
    setFormOpen(true);
  };

  const openEditModal = (project: ResearchProject) => {
    setEditingProject(project);
    setFormMode('edit');
    setFormOpen(true);
  };

  const handleSaveProject = async (payload: Record<string, unknown>) => {
    setSubmitting(true);
    try {
      if (formMode === 'create') {
        await authenticatedRequest<ApiSuccessResponse<ResearchProject>>('/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(copy.toastCreated, 'success');
      } else if (editingProject) {
        await authenticatedRequest<ApiSuccessResponse<ResearchProject>>(
          `/projects/${editingProject.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        );
        showToast(copy.toastUpdated, 'success');
      }
      setFormOpen(false);
      await loadProjects();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicate = async (project: ResearchProject) => {
    try {
      await authenticatedRequest<ApiSuccessResponse<ResearchProject>>(
        `/projects/${project.id}/duplicate`,
        { method: 'POST' },
      );
      showToast(copy.toastDuplicated, 'success');
      await loadProjects();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to duplicate project.', 'error');
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      if (confirmAction.type === 'archive') {
        await authenticatedRequest(`/projects/${confirmAction.project.id}/archive`, {
          method: 'POST',
        });
        showToast(copy.toastArchived, 'success');
      } else {
        await authenticatedRequest(`/projects/${confirmAction.project.id}`, {
          method: 'DELETE',
        });
        showToast(copy.toastDeleted, 'success');
      }
      setConfirmAction(null);
      await loadProjects();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const copy = {
    en: {
      title: 'Research Projects',
      subtitle: 'Create, organize, search, duplicate, archive, and open your research workspaces.',
      newProject: 'New Project',
      searchPlaceholder: 'Search by title, discipline, topic, or keywords...',
      allStatuses: 'All statuses',
      allTypes: 'All research types',
      allStages: 'All stages',
      sortUpdated: 'Recently updated',
      sortCreated: 'Newest created',
      sortTitle: 'Title (A–Z)',
      sortTarget: 'Target date',
      sortProgress: 'Highest progress',
      clearFilters: 'Clear filters',
      emptyTitle: 'No matching projects',
      emptyBody: 'Create a new research project or adjust your search and filter criteria.',
      open: 'Open',
      edit: 'Edit',
      duplicate: 'Duplicate',
      archive: 'Archive',
      delete: 'Delete',
      targetPrefix: 'Target',
      confirmArchiveTitle: 'Archive project?',
      confirmArchiveDesc: 'This project will be moved to Archived status. You can reactivate it anytime by editing its status.',
      confirmDeleteTitle: 'Delete project permanently?',
      confirmDeleteDesc: 'This will permanently delete the project along with its tasks, references, notes, and documents.',
      toastCreated: 'Project created.',
      toastUpdated: 'Project updated.',
      toastDuplicated: 'Project duplicated as a draft.',
      toastArchived: 'Project archived.',
      toastDeleted: 'Project deleted.',
      cancel: 'Cancel',
    },
    fr: {
      title: 'Projets de recherche',
      subtitle: 'Créez, organisez, recherchez, dupliquez, archivez et ouvrez vos espaces de recherche.',
      newProject: 'Nouveau projet',
      searchPlaceholder: 'Rechercher par titre, discipline, sujet ou mots-clés...',
      allStatuses: 'Tous les statuts',
      allTypes: 'Tous les types',
      allStages: 'Toutes les étapes',
      sortUpdated: 'Mis à jour récemment',
      sortCreated: 'Plus récents',
      sortTitle: 'Titre (A–Z)',
      sortTarget: 'Date cible',
      sortProgress: 'Progression décroissante',
      clearFilters: 'Réinitialiser',
      emptyTitle: 'Aucun projet correspondant',
      emptyBody: 'Créez un nouveau projet ou modifiez vos critères de recherche et filtres.',
      open: 'Ouvrir',
      edit: 'Modifier',
      duplicate: 'Dupliquer',
      archive: 'Archiver',
      delete: 'Supprimer',
      targetPrefix: 'Échéance',
      confirmArchiveTitle: 'Archiver le projet ?',
      confirmArchiveDesc: 'Ce projet passera au statut Archivé. Vous pourrez le réactiver à tout moment.',
      confirmDeleteTitle: 'Supprimer définitivement le projet ?',
      confirmDeleteDesc: 'Cette action supprimera le projet ainsi que ses tâches, références, notes et documents.',
      toastCreated: 'Projet créé.',
      toastUpdated: 'Projet mis à jour.',
      toastDuplicated: 'Projet dupliqué en brouillon.',
      toastArchived: 'Projet archivé.',
      toastDeleted: 'Projet supprimé.',
      cancel: 'Annuler',
    },
    ar: {
      title: 'المشاريع البحثية',
      subtitle: 'أنشئ مشاريعك البحثية ونظّمها وابحث فيها وانسخها وأرشفها وافتح مساحات عملها.',
      newProject: 'مشروع جديد',
      searchPlaceholder: 'ابحث بالعنوان أو التخصص أو الموضوع أو الكلمات المفتاحية...',
      allStatuses: 'جميع الحالات',
      allTypes: 'جميع أنواع البحث',
      allStages: 'جميع المراحل',
      sortUpdated: 'الأحدث تعديلاً',
      sortCreated: 'الأحدث إنشاءً',
      sortTitle: 'العنوان (أ–ي)',
      sortTarget: 'تاريخ الإنجاز',
      sortProgress: 'الأعلى تقدماً',
      clearFilters: 'مسح الفلاتر',
      emptyTitle: 'لا توجد مشاريع مطابقة',
      emptyBody: 'أنشئ مشروعاً جديداً أو عدّل معايير البحث والتصفية.',
      open: 'فتح',
      edit: 'تعديل',
      duplicate: 'نسخ',
      archive: 'أرشفة',
      delete: 'حذف',
      targetPrefix: 'الموعد المستهدف',
      confirmArchiveTitle: 'أرشفة المشروع؟',
      confirmArchiveDesc: 'سيتم نقل المشروع إلى حالة مؤرشف، ويمكنك إعادة تفعيله لاحقاً.',
      confirmDeleteTitle: 'حذف المشروع نهائياً؟',
      confirmDeleteDesc: 'سيتم حذف المشروع وجميع مهامه ومراجعه وملاحظاته ومستنداته نهائياً.',
      toastCreated: 'تم إنشاء المشروع.',
      toastUpdated: 'تم تحديث المشروع.',
      toastDuplicated: 'تم إنشاء نسخة مسودة من المشروع.',
      toastArchived: 'تمت أرشفة المشروع.',
      toastDeleted: 'تم حذف المشروع.',
      cancel: 'إلغاء',
    },
  }[locale];

  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    statusFilter !== 'all' ||
    typeFilter !== 'all' ||
    stageFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#DCE3EC] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
            {copy.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5B70] max-w-2xl">{copy.subtitle}</p>
        </div>
        <Button variant="primary" size="sm" onClick={openCreateModal}>
          <FolderPlus className="w-4 h-4" aria-hidden="true" />
          {copy.newProject}
        </Button>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* Search & Filter Toolbar */}
      <div className="rounded-lg border border-[#DCE3EC] bg-white p-4 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full min-h-[40px] rounded-md border border-[#DCE3EC] bg-white ps-10 pe-3.5 py-2 text-sm text-[#202B3C] placeholder:text-[#64748B]/75 focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35 focus:border-[#18A6A6]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'all')}
            className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
          >
            <option value="all">{copy.allStatuses}</option>
            {PROJECT_STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {getProjectStatusLabel(locale, s)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by research type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ResearchType | 'all')}
            className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
          >
            <option value="all">{copy.allTypes}</option>
            {RESEARCH_TYPE_VALUES.map((t) => (
              <option key={t} value={t}>
                {getResearchTypeLabel(locale, t)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as ResearchLifecycleStage | 'all')}
            className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
          >
            <option value="all">{copy.allStages}</option>
            {STAGE_VALUES.map((st) => (
              <option key={st} value={st}>
                {getStageLabel(locale, st)}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
          >
            <option value="updated_desc">{copy.sortUpdated}</option>
            <option value="created_desc">{copy.sortCreated}</option>
            <option value="title_asc">{copy.sortTitle}</option>
            <option value="target_date_asc">{copy.sortTarget}</option>
            <option value="progress_desc">{copy.sortProgress}</option>
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span className="font-mono tabular-nums">{projects.length}</span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setTypeFilter('all');
                setStageFilter('all');
              }}
              className="text-[#244C75] hover:underline cursor-pointer"
            >
              {copy.clearFilters}
            </button>
          ) : null}
        </div>
      </div>

      {/* Projects List */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-5 h-5" aria-hidden="true" />}
          title={copy.emptyTitle}
          description={copy.emptyBody}
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
              {copy.newProject}
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
          {projects.map((project) => (
            <article key={project.id} className="p-5 space-y-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-1.5 flex-1">
                  <Link
                    to={`/projects/${project.id}`}
                    className="text-base font-semibold text-[#10253F] hover:text-[#244C75] hover:underline underline-offset-2"
                  >
                    {project.title}
                  </Link>
                  <p className="text-xs text-[#64748B]">
                    <span>{project.discipline}</span>
                    {project.specialization ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{project.specialization}</span>
                      </>
                    ) : null}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{getResearchTypeLabel(locale, project.researchType)}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{getStageLabel(locale, project.stage)}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-medium text-[#202B3C]">
                      {getProjectStatusLabel(locale, project.status)}
                    </span>
                    {project.targetCompletionDate ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {copy.targetPrefix}: {project.targetCompletionDate}
                        </span>
                      </>
                    ) : null}
                  </p>
                  {project.description || project.researchQuestion ? (
                    <p className="text-sm text-[#4B5B70] leading-relaxed line-clamp-2 max-w-3xl">
                      {project.description || project.researchQuestion}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Link to={`/projects/${project.id}`}>
                    <Button variant="secondary" size="sm">
                      <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      {copy.open}
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={() => openEditModal(project)}>
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.edit}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDuplicate(project)}>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.duplicate}
                  </Button>
                  {project.status !== 'archived' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmAction({ type: 'archive', project })}
                    >
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      {copy.archive}
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmAction({ type: 'delete', project })}
                    className="text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.delete}
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <div className="flex-1 max-w-md h-1.5 rounded-full bg-[#EDF1F6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#18A6A6]"
                    style={{ width: `${Math.min(100, Math.max(0, project.progressPercent))}%` }}
                  />
                </div>
                <span className="font-mono text-xs tabular-nums text-[#202B3C]">
                  {project.progressPercent}%
                </span>
                <span className="font-mono text-xs tabular-nums text-[#64748B] ms-auto">
                  {formatShortDate(project.updatedAt, locale)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        mode={formMode}
        initialProject={editingProject}
        submitting={submitting}
        defaultInstitution={profile?.institutionName}
        defaultDiscipline={profile?.researchDiscipline}
        defaultAcademicLevel={profile?.academicRole}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveProject}
      />

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction?.type === 'archive'
            ? copy.confirmArchiveTitle
            : copy.confirmDeleteTitle
        }
        description={
          confirmAction?.type === 'archive'
            ? copy.confirmArchiveDesc
            : copy.confirmDeleteDesc
        }
        confirmLabel={confirmAction?.type === 'archive' ? copy.archive : copy.delete}
        cancelLabel={copy.cancel}
        variant={confirmAction?.type === 'archive' ? 'primary' : 'danger'}
        loading={confirmBusy}
        onConfirm={handleConfirm}
        onCancel={() => {
          if (!confirmBusy) setConfirmAction(null);
        }}
      />
    </div>
  );
}
