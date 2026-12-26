import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { ProjectFormModal } from '../components/projects/ProjectFormModal.tsx';
import {
  DOCUMENT_TYPE_VALUES,
  formatShortDate,
  getAcademicLevelLabel,
  getDocumentTypeLabel,
  getProjectStatusLabel,
  getResearchTypeLabel,
  getStageLabel,
  getTaskPriorityLabel,
  getTaskStatusLabel,
  STAGE_VALUES,
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
} from '../components/projects/projectLabels.ts';
import type {
  ApiSuccessResponse,
  DocumentType,
  ProjectDocument,
  ProjectNote,
  ProjectReference,
  ProjectTask,
  ProjectWorkspaceDetail,
  ResearchLifecycleStage,
  ResearchProject,
  SemanticScholarPaper,
  SemanticScholarSearchResponse,
  TaskPriority,
  TaskStatus,
} from '../types/index.ts';

type WorkspaceTab =
  | 'overview'
  | 'questions'
  | 'objectives'
  | 'gaps'
  | 'literature'
  | 'references'
  | 'methodology'
  | 'notes'
  | 'documents'
  | 'tasks'
  | 'progress';

const VALID_WORKSPACE_TABS: ReadonlySet<WorkspaceTab> = new Set<WorkspaceTab>([
  'overview',
  'questions',
  'objectives',
  'gaps',
  'literature',
  'references',
  'methodology',
  'notes',
  'documents',
  'tasks',
  'progress',
]);

function resolveWorkspaceTab(raw: string | null): WorkspaceTab {
  if (raw && VALID_WORKSPACE_TABS.has(raw as WorkspaceTab)) {
    return raw as WorkspaceTab;
  }
  return 'overview';
}

type PendingDelete =
  | { kind: 'project' }
  | { kind: 'archive' }
  | { kind: 'task'; id: number; label: string }
  | { kind: 'reference'; id: number; label: string }
  | { kind: 'note'; id: number; label: string }
  | { kind: 'document'; id: number; label: string };

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ProjectWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const { locale } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');

  const [workspace, setWorkspace] = useState<ProjectWorkspaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() =>
    resolveWorkspaceTab(requestedTab),
  );

  useEffect(() => {
    if (requestedTab && VALID_WORKSPACE_TABS.has(requestedTab as WorkspaceTab)) {
      setActiveTab(requestedTab as WorkspaceTab);
    }
  }, [requestedTab]);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Framing section editor state
  const [draftField, setDraftField] = useState('');
  const [savingField, setSavingField] = useState(false);

  // Literature search state
  const [litQuery, setLitQuery] = useState('');
  const [litLoading, setLitLoading] = useState(false);
  const [litError, setLitError] = useState<string | null>(null);
  const [litResults, setLitResults] = useState<SemanticScholarSearchResponse | null>(null);
  const [savingPaperId, setSavingPaperId] = useState<string | null>(null);

  // Manual reference form
  const [refTitle, setRefTitle] = useState('');
  const [refAuthors, setRefAuthors] = useState('');
  const [refYear, setRefYear] = useState('');
  const [refVenue, setRefVenue] = useState('');
  const [refDoi, setRefDoi] = useState('');
  const [refUrl, setRefUrl] = useState('');
  const [refNotes, setRefNotes] = useState('');
  const [savingRef, setSavingRef] = useState(false);

  // Notes form
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Documents form
  const [editingDocId, setEditingDocId] = useState<number | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<DocumentType>('draft');
  const [docContent, setDocContent] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);

  // Tasks form
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('todo');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [savingTask, setSavingTask] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!Number.isInteger(projectId) || projectId <= 0) {
      setError('Invalid project identifier.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ProjectWorkspaceDetail>>(
        `/projects/${projectId}`,
      );
      setWorkspace(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load project workspace.');
      setWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Keep framing textarea synchronized when switching tabs
  useEffect(() => {
    if (!workspace) return;
    if (activeTab === 'questions') setDraftField(workspace.project.researchQuestion ?? '');
    if (activeTab === 'objectives') setDraftField(workspace.project.objectives ?? '');
    if (activeTab === 'gaps') setDraftField(workspace.project.researchGaps ?? '');
    if (activeTab === 'methodology') setDraftField(workspace.project.methodology ?? '');
  }, [activeTab, workspace]);

  const copy = {
    en: {
      back: 'Projects',
      edit: 'Edit',
      duplicate: 'Duplicate',
      archive: 'Archive',
      delete: 'Delete',
      save: 'Save',
      saving: 'Saving...',
      cancel: 'Cancel',
      add: 'Add',
      tabs: {
        overview: 'Overview',
        questions: 'Research Questions',
        objectives: 'Objectives',
        gaps: 'Research Gaps',
        literature: 'Literature',
        references: 'References',
        methodology: 'Methodology',
        notes: 'Notes',
        documents: 'Documents',
        tasks: 'Tasks',
        progress: 'Progress',
      },
      savedMsg: 'Changes saved.',
      taskUpdated: 'Task updated.',
      refSaved: 'Reference saved to project.',
      litSearchBtn: 'Search',
      litPlaceholder: 'Search Semantic Scholar papers...',
      saveToRefs: 'Save to References',
      publicModeNote: 'Using public Semantic Scholar endpoint (no API key required).',
    },
    fr: {
      back: 'Projets',
      edit: 'Modifier',
      duplicate: 'Dupliquer',
      archive: 'Archiver',
      delete: 'Supprimer',
      save: 'Enregistrer',
      saving: 'Enregistrement...',
      cancel: 'Annuler',
      add: 'Ajouter',
      tabs: {
        overview: 'Aperçu',
        questions: 'Questions',
        objectives: 'Objectifs',
        gaps: 'Lacunes',
        literature: 'Littérature',
        references: 'Références',
        methodology: 'Méthodologie',
        notes: 'Notes',
        documents: 'Documents',
        tasks: 'Tâches',
        progress: 'Progression',
      },
      savedMsg: 'Modifications enregistrées.',
      taskUpdated: 'Tâche mise à jour.',
      refSaved: 'Référence enregistrée dans le projet.',
      litSearchBtn: 'Rechercher',
      litPlaceholder: 'Rechercher des articles Semantic Scholar...',
      saveToRefs: 'Enregistrer',
      publicModeNote: 'Point de terminaison public Semantic Scholar (aucune clé API requise).',
    },
    ar: {
      back: 'المشاريع',
      edit: 'تعديل',
      duplicate: 'نسخ',
      archive: 'أرشفة',
      delete: 'حذف',
      save: 'حفظ',
      saving: 'جارٍ الحفظ...',
      cancel: 'إلغاء',
      add: 'إضافة',
      tabs: {
        overview: 'نظرة عامة',
        questions: 'أسئلة البحث',
        objectives: 'الأهداف',
        gaps: 'الفجوات البحثية',
        literature: 'الأدبيات',
        references: 'المراجع',
        methodology: 'المنهجية',
        notes: 'الملاحظات',
        documents: 'المستندات',
        tasks: 'المهام',
        progress: 'التقدم',
      },
      savedMsg: 'تم حفظ التغييرات.',
      taskUpdated: 'تم تحديث المهمة.',
      refSaved: 'تم حفظ المرجع في المشروع.',
      litSearchBtn: 'بحث',
      litPlaceholder: 'ابحث في Semantic Scholar...',
      saveToRefs: 'حفظ في المراجع',
      publicModeNote: 'استخدام الواجهة العامة لـ Semantic Scholar (لا يتطلب مفتاح API).',
    },
  }[locale];

  const handlePatchProject = async (payload: Record<string, unknown>, message = copy.savedMsg) => {
    const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject>>(
      `/projects/${projectId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
    setWorkspace((prev) => (prev ? { ...prev, project: res.data } : prev));
    showToast(message, 'success');
  };

  const handleModalSave = async (payload: Record<string, unknown>) => {
    setSavingProject(true);
    try {
      await handlePatchProject(payload);
      setEditModalOpen(false);
    } finally {
      setSavingProject(false);
    }
  };

  const handleSaveFramingField = async (
    field: 'researchQuestion' | 'objectives' | 'researchGaps' | 'methodology',
  ) => {
    setSavingField(true);
    try {
      await handlePatchProject({ [field]: draftField.trim() || null });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save field.', 'error');
    } finally {
      setSavingField(false);
    }
  };

  const handleDuplicate = async () => {
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject>>(
        `/projects/${projectId}/duplicate`,
        { method: 'POST' },
      );
      showToast('Project duplicated as a draft.', 'success');
      navigate(`/projects/${res.data.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to duplicate project.', 'error');
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingDelete) return;
    setConfirmBusy(true);
    try {
      if (pendingDelete.kind === 'archive') {
        const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject>>(
          `/projects/${projectId}/archive`,
          { method: 'POST' },
        );
        setWorkspace((prev) => (prev ? { ...prev, project: res.data } : prev));
        showToast('Project archived.', 'success');
      } else if (pendingDelete.kind === 'project') {
        await authenticatedRequest(`/projects/${projectId}`, { method: 'DELETE' });
        showToast('Project deleted.', 'success');
        navigate('/projects');
      } else if (pendingDelete.kind === 'task') {
        const res = await authenticatedRequest<
          ApiSuccessResponse<{ id: number; deleted: boolean; progressPercent: number }>
        >(`/projects/${projectId}/tasks/${pendingDelete.id}`, { method: 'DELETE' });
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                project: { ...prev.project, progressPercent: res.data.progressPercent },
                tasks: prev.tasks.filter((t) => t.id !== pendingDelete.id),
              }
            : prev,
        );
        showToast('Task removed.', 'success');
      } else if (pendingDelete.kind === 'reference') {
        await authenticatedRequest(`/projects/${projectId}/references/${pendingDelete.id}`, {
          method: 'DELETE',
        });
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                references: prev.references.filter((r) => r.id !== pendingDelete.id),
              }
            : prev,
        );
        showToast('Reference removed.', 'success');
      } else if (pendingDelete.kind === 'note') {
        await authenticatedRequest(`/projects/${projectId}/notes/${pendingDelete.id}`, {
          method: 'DELETE',
        });
        setWorkspace((prev) =>
          prev ? { ...prev, notes: prev.notes.filter((n) => n.id !== pendingDelete.id) } : prev,
        );
        showToast('Note removed.', 'success');
      } else if (pendingDelete.kind === 'document') {
        await authenticatedRequest(`/projects/${projectId}/documents/${pendingDelete.id}`, {
          method: 'DELETE',
        });
        setWorkspace((prev) =>
          prev
            ? { ...prev, documents: prev.documents.filter((d) => d.id !== pendingDelete.id) }
            : prev,
        );
        showToast('Document removed.', 'success');
      }
      setPendingDelete(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  /* ---- Literature Search ---- */
  const handleLiteratureSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = litQuery.trim();
    if (trimmed.length < 2) {
      setLitError('Enter at least 2 characters to search.');
      return;
    }
    setLitLoading(true);
    setLitError(null);
    try {
      const params = new URLSearchParams({ q: trimmed, limit: '8' });
      const res = await authenticatedRequest<ApiSuccessResponse<SemanticScholarSearchResponse>>(
        `/integrations/semantic-scholar/search?${params.toString()}`,
      );
      setLitResults(res.data);
    } catch (err) {
      setLitError(err instanceof Error ? err.message : 'Unable to search Semantic Scholar.');
    } finally {
      setLitLoading(false);
    }
  };

  const handleSavePaperAsReference = async (paper: SemanticScholarPaper) => {
    setSavingPaperId(paper.paperId);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ProjectReference>>(
        `/projects/${projectId}/references`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: paper.title,
            authors: paper.authors.map((a) => a.name).join(', ') || null,
            year: paper.year,
            venue: paper.venue,
            doi: paper.doi,
            url: paper.url || paper.openAccessPdfUrl || null,
            notes: paper.abstract ? paper.abstract.slice(0, 1000) : null,
          }),
        },
      );
      setWorkspace((prev) =>
        prev ? { ...prev, references: [res.data, ...prev.references] } : prev,
      );
      showToast(copy.refSaved, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save reference.', 'error');
    } finally {
      setSavingPaperId(null);
    }
  };

  /* ---- Manual Reference ---- */
  const handleAddReference = async (e: FormEvent) => {
    e.preventDefault();
    if (!refTitle.trim()) return;
    setSavingRef(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ProjectReference>>(
        `/projects/${projectId}/references`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: refTitle.trim(),
            authors: refAuthors.trim() || null,
            year: refYear ? Number(refYear) : null,
            venue: refVenue.trim() || null,
            doi: refDoi.trim() || null,
            url: refUrl.trim() || null,
            notes: refNotes.trim() || null,
          }),
        },
      );
      setWorkspace((prev) =>
        prev ? { ...prev, references: [res.data, ...prev.references] } : prev,
      );
      setRefTitle('');
      setRefAuthors('');
      setRefYear('');
      setRefVenue('');
      setRefDoi('');
      setRefUrl('');
      setRefNotes('');
      showToast(copy.refSaved, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save reference.', 'error');
    } finally {
      setSavingRef(false);
    }
  };

  /* ---- Notes ---- */
  const resetNoteForm = () => {
    setEditingNoteId(null);
    setNoteTitle('');
    setNoteContent('');
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      if (editingNoteId) {
        const res = await authenticatedRequest<ApiSuccessResponse<ProjectNote>>(
          `/projects/${projectId}/notes/${editingNoteId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ title: noteTitle.trim(), content: noteContent.trim() }),
          },
        );
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                notes: prev.notes.map((n) => (n.id === editingNoteId ? res.data : n)),
              }
            : prev,
        );
        showToast('Note updated.', 'success');
      } else {
        const res = await authenticatedRequest<ApiSuccessResponse<ProjectNote>>(
          `/projects/${projectId}/notes`,
          {
            method: 'POST',
            body: JSON.stringify({ title: noteTitle.trim(), content: noteContent.trim() }),
          },
        );
        setWorkspace((prev) => (prev ? { ...prev, notes: [res.data, ...prev.notes] } : prev));
        showToast('Note added.', 'success');
      }
      resetNoteForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save note.', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  /* ---- Documents ---- */
  const resetDocForm = () => {
    setEditingDocId(null);
    setDocTitle('');
    setDocType('draft');
    setDocContent('');
  };

  const handleSaveDocument = async (e: FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    setSavingDoc(true);
    try {
      if (editingDocId) {
        const res = await authenticatedRequest<ApiSuccessResponse<ProjectDocument>>(
          `/projects/${projectId}/documents/${editingDocId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              title: docTitle.trim(),
              docType,
              content: docContent,
            }),
          },
        );
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                documents: prev.documents.map((d) => (d.id === editingDocId ? res.data : d)),
              }
            : prev,
        );
        showToast('Document updated.', 'success');
      } else {
        const res = await authenticatedRequest<ApiSuccessResponse<ProjectDocument>>(
          `/projects/${projectId}/documents`,
          {
            method: 'POST',
            body: JSON.stringify({
              title: docTitle.trim(),
              docType,
              content: docContent,
            }),
          },
        );
        setWorkspace((prev) =>
          prev ? { ...prev, documents: [res.data, ...prev.documents] } : prev,
        );
        showToast('Document created.', 'success');
      }
      resetDocForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save document.', 'error');
    } finally {
      setSavingDoc(false);
    }
  };

  /* ---- Tasks ---- */
  const resetTaskForm = () => {
    setEditingTaskId(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskPriority('medium');
    setTaskStatus('todo');
    setTaskDueDate('');
  };

  const handleSaveTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSavingTask(true);
    try {
      if (editingTaskId) {
        const res = await authenticatedRequest<
          ApiSuccessResponse<{ task: ProjectTask; progressPercent: number }>
        >(`/projects/${projectId}/tasks/${editingTaskId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: taskTitle.trim(),
            description: taskDescription.trim() || null,
            priority: taskPriority,
            status: taskStatus,
            dueDate: taskDueDate || null,
          }),
        });
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                project: { ...prev.project, progressPercent: res.data.progressPercent },
                tasks: prev.tasks.map((t) => (t.id === editingTaskId ? res.data.task : t)),
              }
            : prev,
        );
        showToast(copy.taskUpdated, 'success');
      } else {
        const res = await authenticatedRequest<
          ApiSuccessResponse<{ task: ProjectTask; progressPercent: number }>
        >(`/projects/${projectId}/tasks`, {
          method: 'POST',
          body: JSON.stringify({
            title: taskTitle.trim(),
            description: taskDescription.trim() || null,
            priority: taskPriority,
            status: taskStatus,
            dueDate: taskDueDate || null,
          }),
        });
        setWorkspace((prev) =>
          prev
            ? {
                ...prev,
                project: { ...prev.project, progressPercent: res.data.progressPercent },
                tasks: [res.data.task, ...prev.tasks],
              }
            : prev,
        );
        showToast('Task added.', 'success');
      }
      resetTaskForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save task.', 'error');
    } finally {
      setSavingTask(false);
    }
  };

  const handleToggleTaskComplete = async (task: ProjectTask) => {
    const nextStatus: TaskStatus = task.status === 'completed' ? 'todo' : 'completed';
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{ task: ProjectTask; progressPercent: number }>
      >(`/projects/${projectId}/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              project: { ...prev.project, progressPercent: res.data.progressPercent },
              tasks: prev.tasks.map((t) => (t.id === task.id ? res.data.task : t)),
            }
          : prev,
      );
      showToast(copy.taskUpdated, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update task.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#244C75] hover:text-[#10253F]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {copy.back}
        </Link>
        <ErrorBanner message={error ?? 'Project not found.'} />
      </div>
    );
  }

  const { project, tasks, references, notes, documents } = workspace;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;

  const tabs: { key: WorkspaceTab; label: string; count?: number }[] = [
    { key: 'overview', label: copy.tabs.overview },
    { key: 'questions', label: copy.tabs.questions },
    { key: 'objectives', label: copy.tabs.objectives },
    { key: 'gaps', label: copy.tabs.gaps },
    { key: 'literature', label: copy.tabs.literature },
    { key: 'references', label: copy.tabs.references, count: references.length },
    { key: 'methodology', label: copy.tabs.methodology },
    { key: 'notes', label: copy.tabs.notes, count: notes.length },
    { key: 'documents', label: copy.tabs.documents, count: documents.length },
    { key: 'tasks', label: copy.tabs.tasks, count: tasks.length },
    { key: 'progress', label: copy.tabs.progress },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="space-y-4 border-b border-[#DCE3EC] pb-5">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#244C75] hover:text-[#10253F]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {copy.back}
        </Link>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F] leading-tight">
              {project.title}
            </h1>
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
              <span className="font-medium text-[#10253F]">
                {getProjectStatusLabel(locale, project.status)}
              </span>
              {project.targetCompletionDate ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{project.targetCompletionDate}</span>
                </>
              ) : null}
            </p>
            <div className="flex items-center gap-3 max-w-md pt-1">
              <div className="flex-1 h-2 rounded-full bg-[#EDF1F6] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#18A6A6] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, project.progressPercent))}%` }}
                />
              </div>
              <span className="font-mono text-xs font-medium tabular-nums text-[#10253F]">
                {project.progressPercent}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setEditModalOpen(true)}>
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.edit}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDuplicate}>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.duplicate}
            </Button>
            {project.status !== 'archived' ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPendingDelete({ kind: 'archive' })}
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                {copy.archive}
              </Button>
            ) : null}
            <Button
              variant="danger"
              size="sm"
              onClick={() => setPendingDelete({ kind: 'project' })}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.delete}
            </Button>
          </div>
        </div>
      </div>

      {/* Horizontal Workspace Tab Navigation */}
      <nav aria-label="Project sections" className="overflow-x-auto border-b border-[#DCE3EC]">
        <div className="flex items-center gap-1 min-w-max pb-px">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#18A6A6] text-[#10253F]'
                    : 'border-transparent text-[#64748B] hover:text-[#10253F]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' ? (
                  <span className="ms-1.5 font-mono text-xs tabular-nums text-[#64748B]">
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Tab Content */}
      {activeTab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card padding="lg" surface="white" className="lg:col-span-2 space-y-5">
            {project.description ? (
              <div className="space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                  Description
                </h2>
                <p className="text-sm text-[#202B3C] leading-relaxed whitespace-pre-wrap">
                  {project.description}
                </p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                Topic
              </h2>
              <p className="text-sm text-[#202B3C]">
                {project.topic || 'Not specified yet.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                Problem Statement
              </h2>
              <p className="text-sm text-[#202B3C] whitespace-pre-wrap leading-relaxed">
                {project.problemStatement || 'Not specified yet.'}
              </p>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                Hypotheses
              </h2>
              <p className="text-sm text-[#202B3C] whitespace-pre-wrap leading-relaxed">
                {project.hypotheses || 'Not specified yet.'}
              </p>
            </div>
            {project.keywords ? (
              <div className="space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                  Keywords
                </h2>
                <p className="text-sm text-[#4B5B70]">{project.keywords}</p>
              </div>
            ) : null}
          </Card>

          <Card padding="lg" surface="white" className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
              Project Details
            </h2>
            <dl className="divide-y divide-[#EDF1F6] text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Academic Level</dt>
                <dd className="text-[#10253F] font-medium text-end">
                  {getAcademicLevelLabel(locale, project.academicLevel)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Research Type</dt>
                <dd className="text-[#10253F] font-medium text-end">
                  {getResearchTypeLabel(locale, project.researchType)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Supervisor</dt>
                <dd className="text-[#10253F] text-end">{project.supervisor || '—'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Institution</dt>
                <dd className="text-[#10253F] text-end">{project.institution || '—'}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Start Date</dt>
                <dd className="font-mono tabular-nums text-[#10253F]">
                  {project.startDate || '—'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">Target Date</dt>
                <dd className="font-mono tabular-nums text-[#10253F]">
                  {project.targetCompletionDate || '—'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#64748B]">References / Notes / Docs</dt>
                <dd className="font-mono tabular-nums text-[#10253F]">
                  {references.length} / {notes.length} / {documents.length}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      ) : null}

      {activeTab === 'questions' ||
      activeTab === 'objectives' ||
      activeTab === 'gaps' ||
      activeTab === 'methodology' ? (
        <Card padding="lg" surface="white" className="space-y-4 max-w-4xl">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#10253F]">{copy.tabs[activeTab]}</h2>
            <p className="text-xs text-[#64748B]">
              {activeTab === 'methodology'
                ? `${getResearchTypeLabel(locale, project.researchType)} · Edit and save your methodology design.`
                : 'Changes are persisted directly to PostgreSQL.'}
            </p>
          </div>
          <Textarea
            label={copy.tabs[activeTab]}
            rows={10}
            value={draftField}
            onChange={(e) => setDraftField(e.target.value)}
            placeholder={`Write your ${copy.tabs[activeTab].toLowerCase()} here...`}
          />
          <div className="flex justify-end">
            <Button
              variant="primary"
              size="sm"
              disabled={savingField}
              onClick={() =>
                handleSaveFramingField(
                  activeTab === 'questions'
                    ? 'researchQuestion'
                    : activeTab === 'objectives'
                      ? 'objectives'
                      : activeTab === 'gaps'
                        ? 'researchGaps'
                        : 'methodology',
                )
              }
            >
              {savingField ? copy.saving : copy.save}
            </Button>
          </div>
        </Card>
      ) : null}

      {activeTab === 'literature' ? (
        <Card padding="lg" surface="white" className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#10253F]">Literature Discovery</h2>
            <p className="text-xs text-[#64748B]">{copy.publicModeNote}</p>
          </div>

          <form onSubmit={handleLiteratureSearch} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1 min-w-0">
              <Input
                label="Search academic papers"
                placeholder={copy.litPlaceholder}
                value={litQuery}
                onChange={(e) => setLitQuery(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" size="md" disabled={litLoading}>
              <Search className="w-4 h-4" aria-hidden="true" />
              {litLoading ? '...' : copy.litSearchBtn}
            </Button>
          </form>

          {litError ? <ErrorBanner message={litError} onDismiss={() => setLitError(null)} /> : null}

          {litLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-md" />
              <Skeleton className="h-20 w-full rounded-md" />
            </div>
          ) : litResults ? (
            litResults.papers.length === 0 ? (
              <p className="text-sm text-[#64748B]">No papers found for this query.</p>
            ) : (
              <div className="divide-y divide-[#DCE3EC] border-t border-[#DCE3EC]">
                {litResults.papers.map((paper) => {
                  const authorsText = paper.authors.slice(0, 4).map((a) => a.name).join(', ');
                  const safeUrl = isSafeHttpUrl(paper.url) ? paper.url : null;
                  const alreadySaved = references.some(
                    (r) => r.title.toLowerCase() === paper.title.toLowerCase(),
                  );
                  return (
                    <article key={paper.paperId} className="py-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1 min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-[#10253F] leading-snug">
                          {paper.title}
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          {authorsText}
                          {authorsText && paper.year ? ' · ' : ''}
                          {paper.year ? <span className="font-mono tabular-nums">{paper.year}</span> : null}
                          {paper.venue ? ` · ${paper.venue}` : ''}
                          {typeof paper.citationCount === 'number'
                            ? ` · ${paper.citationCount} citations`
                            : ''}
                        </p>
                        {paper.abstract ? (
                          <p className="text-xs text-[#4B5B70] line-clamp-2 leading-relaxed">
                            {paper.abstract}
                          </p>
                        ) : null}
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#244C75] hover:underline"
                          >
                            View record
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                      <Button
                        variant={alreadySaved ? 'secondary' : 'accent'}
                        size="sm"
                        disabled={alreadySaved || savingPaperId === paper.paperId}
                        onClick={() => handleSavePaperAsReference(paper)}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        {alreadySaved ? 'Saved' : copy.saveToRefs}
                      </Button>
                    </article>
                  );
                })}
              </div>
            )
          ) : null}
        </Card>
      ) : null}

      {activeTab === 'references' ? (
        <div className="space-y-6">
          <Card padding="lg" surface="white">
            <form onSubmit={handleAddReference} className="space-y-4">
              <h2 className="text-base font-semibold text-[#10253F]">Add Reference</h2>
              <Input
                label="Title *"
                value={refTitle}
                onChange={(e) => setRefTitle(e.target.value)}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Authors"
                  value={refAuthors}
                  onChange={(e) => setRefAuthors(e.target.value)}
                />
                <Input
                  label="Year"
                  type="number"
                  min={1500}
                  max={2100}
                  value={refYear}
                  onChange={(e) => setRefYear(e.target.value)}
                />
                <Input
                  label="Venue / Journal"
                  value={refVenue}
                  onChange={(e) => setRefVenue(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="DOI"
                  value={refDoi}
                  onChange={(e) => setRefDoi(e.target.value)}
                />
                <Input
                  label="URL (https://...)"
                  type="url"
                  value={refUrl}
                  onChange={(e) => setRefUrl(e.target.value)}
                />
              </div>
              <Textarea
                label="Notes"
                rows={2}
                value={refNotes}
                onChange={(e) => setRefNotes(e.target.value)}
              />
              <Button type="submit" variant="primary" size="sm" disabled={savingRef}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                {savingRef ? copy.saving : 'Save Reference'}
              </Button>
            </form>
          </Card>

          <div className="rounded-lg border border-[#DCE3EC] bg-white">
            {references.length === 0 ? (
              <p className="p-6 text-sm text-[#64748B]">
                No references saved yet. Add one above or save papers from the Literature tab.
              </p>
            ) : (
              <ul className="divide-y divide-[#EDF1F6]">
                {references.map((ref) => {
                  const safeUrl = isSafeHttpUrl(ref.url) ? ref.url : null;
                  return (
                    <li key={ref.id} className="p-5 flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-semibold text-[#10253F] leading-snug">
                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline"
                            >
                              {ref.title}
                            </a>
                          ) : (
                            ref.title
                          )}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {ref.authors || 'Unknown authors'}
                          {ref.year ? ` · ${ref.year}` : ''}
                          {ref.venue ? ` · ${ref.venue}` : ''}
                          {ref.doi ? ` · DOI: ${ref.doi}` : ''}
                        </p>
                        {ref.notes ? (
                          <p className="text-xs text-[#4B5B70] leading-relaxed pt-1">{ref.notes}</p>
                        ) : null}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setPendingDelete({ kind: 'reference', id: ref.id, label: ref.title })
                        }
                        className="text-[#B91C1C] hover:bg-[#FEF2F2] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {activeTab === 'notes' ? (
        <div className="space-y-6">
          <Card padding="lg" surface="white">
            <form onSubmit={handleSaveNote} className="space-y-4">
              <h2 className="text-base font-semibold text-[#10253F]">
                {editingNoteId ? 'Edit Note' : 'New Research Note'}
              </h2>
              <Input
                label="Title *"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                required
              />
              <Textarea
                label="Content *"
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                required
              />
              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="sm" disabled={savingNote}>
                  {savingNote ? copy.saving : editingNoteId ? copy.save : 'Add Note'}
                </Button>
                {editingNoteId ? (
                  <Button variant="secondary" size="sm" onClick={resetNoteForm}>
                    {copy.cancel}
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {notes.length === 0 ? (
              <p className="text-sm text-[#64748B] col-span-full">No notes yet.</p>
            ) : (
              notes.map((note) => (
                <Card key={note.id} padding="md" surface="white" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#10253F]">{note.title}</h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(note.id);
                          setNoteTitle(note.title);
                          setNoteContent(note.content);
                        }}
                        aria-label="Edit note"
                        className="p-1 text-[#64748B] hover:text-[#10253F] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ kind: 'note', id: note.id, label: note.title })
                        }
                        aria-label="Delete note"
                        className="p-1 text-[#B91C1C] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#4B5B70] whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {formatShortDate(note.updatedAt, locale)}
                  </p>
                </Card>
              ))
            )}
          </div>
        </div>
      ) : null}

      {activeTab === 'documents' ? (
        <div className="space-y-6">
          <Card padding="lg" surface="white">
            <form onSubmit={handleSaveDocument} className="space-y-4">
              <h2 className="text-base font-semibold text-[#10253F]">
                {editingDocId ? 'Edit Document' : 'New Document'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Input
                    label="Title *"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    required
                  />
                </div>
                <Select
                  label="Document Type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  options={DOCUMENT_TYPE_VALUES.map((dt) => ({
                    value: dt,
                    label: getDocumentTypeLabel(locale, dt),
                  }))}
                />
              </div>
              <Textarea
                label="Content"
                rows={6}
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="sm" disabled={savingDoc}>
                  {savingDoc ? copy.saving : editingDocId ? copy.save : 'Create Document'}
                </Button>
                {editingDocId ? (
                  <Button variant="secondary" size="sm" onClick={resetDocForm}>
                    {copy.cancel}
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>

          <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
            {documents.length === 0 ? (
              <p className="p-6 text-sm text-[#64748B]">No documents created yet.</p>
            ) : (
              documents.map((doc) => (
                <article key={doc.id} className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-sm font-semibold text-[#10253F]">{doc.title}</h3>
                      <p className="text-xs text-[#64748B]">
                        <span>{getDocumentTypeLabel(locale, doc.docType)}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(doc.updatedAt, locale)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingDocId(doc.id);
                          setDocTitle(doc.title);
                          setDocType(doc.docType);
                          setDocContent(doc.content);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setPendingDelete({ kind: 'document', id: doc.id, label: doc.title })
                        }
                        className="text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                  {doc.content ? (
                    <p className="text-sm text-[#4B5B70] whitespace-pre-wrap line-clamp-3 leading-relaxed">
                      {doc.content}
                    </p>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </div>
      ) : null}

      {activeTab === 'tasks' ? (
        <div className="space-y-6">
          <Card padding="lg" surface="white">
            <form onSubmit={handleSaveTask} className="space-y-4">
              <h2 className="text-base font-semibold text-[#10253F]">
                {editingTaskId ? 'Edit Task' : 'New Task'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Task Title *"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
                <Input
                  type="date"
                  label="Deadline"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Priority"
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  options={TASK_PRIORITY_VALUES.map((p) => ({
                    value: p,
                    label: getTaskPriorityLabel(locale, p),
                  }))}
                />
                <Select
                  label="Status"
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                  options={TASK_STATUS_VALUES.map((s) => ({
                    value: s,
                    label: getTaskStatusLabel(locale, s),
                  }))}
                />
              </div>
              <Textarea
                label="Description"
                rows={2}
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" size="sm" disabled={savingTask}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {savingTask ? copy.saving : editingTaskId ? copy.save : 'Add Task'}
                </Button>
                {editingTaskId ? (
                  <Button variant="secondary" size="sm" onClick={resetTaskForm}>
                    {copy.cancel}
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>

          <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
            {tasks.length === 0 ? (
              <p className="p-6 text-sm text-[#64748B]">
                No tasks added yet. Add tasks above to track deadlines and automatically calculate progress.
              </p>
            ) : (
              tasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <div key={task.id} className="p-4 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTaskComplete(task)}
                      aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                      className={`mt-0.5 cursor-pointer shrink-0 ${
                        done ? 'text-[#18A6A6]' : 'text-[#64748B] hover:text-[#18A6A6]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Circle className="w-5 h-5" aria-hidden="true" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`text-sm font-medium ${
                          done ? 'line-through text-[#64748B]' : 'text-[#10253F]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        <span>{getTaskPriorityLabel(locale, task.priority)}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{getTaskStatusLabel(locale, task.status)}</span>
                        {task.dueDate ? (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">Due {task.dueDate}</span>
                          </>
                        ) : null}
                      </p>
                      {task.description ? (
                        <p className="text-xs text-[#4B5B70] leading-relaxed">{task.description}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setTaskTitle(task.title);
                          setTaskDescription(task.description ?? '');
                          setTaskPriority(task.priority);
                          setTaskStatus(task.status);
                          setTaskDueDate(task.dueDate ?? '');
                        }}
                        aria-label="Edit task"
                        className="p-1.5 text-[#64748B] hover:text-[#10253F] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ kind: 'task', id: task.id, label: task.title })
                        }
                        aria-label="Delete task"
                        className="p-1.5 text-[#B91C1C] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      {activeTab === 'progress' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="lg" surface="white" className="space-y-5">
            <h2 className="text-base font-semibold text-[#10253F]">Completion Progress</h2>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#4B5B70]">Overall Task Completion</span>
                <span className="font-mono font-semibold tabular-nums text-[#10253F]">
                  {project.progressPercent}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#EDF1F6] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#18A6A6] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, project.progressPercent))}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="rounded-md bg-[#F5F7FA] p-4 text-center">
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#10253F]">
                  {todoCount}
                </p>
                <p className="text-xs text-[#64748B] mt-1">To Do</p>
              </div>
              <div className="rounded-md bg-[#F5F7FA] p-4 text-center">
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#244C75]">
                  {inProgressCount}
                </p>
                <p className="text-xs text-[#64748B] mt-1">In Progress</p>
              </div>
              <div className="rounded-md bg-[#F5F7FA] p-4 text-center">
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#18A6A6]">
                  {completedCount}
                </p>
                <p className="text-xs text-[#64748B] mt-1">Completed</p>
              </div>
            </div>
          </Card>

          <Card padding="lg" surface="white" className="space-y-5">
            <h2 className="text-base font-semibold text-[#10253F]">Lifecycle Stage</h2>
            <p className="text-sm text-[#4B5B70]">
              Advance your project across GNEXIA’s four research stages.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {STAGE_VALUES.map((st: ResearchLifecycleStage) => {
                const active = project.stage === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handlePatchProject({ stage: st }, 'Lifecycle stage updated.')}
                    className={`rounded-md border px-4 py-3 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#18A6A6] bg-[#18A6A6]/10 text-[#10253F]'
                        : 'border-[#DCE3EC] bg-white text-[#4B5B70] hover:border-[#244C75]'
                    }`}
                  >
                    {getStageLabel(locale, st)}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#64748B] pt-2">
              References: <span className="font-mono tabular-nums">{references.length}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Notes: <span className="font-mono tabular-nums">{notes.length}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              Documents: <span className="font-mono tabular-nums">{documents.length}</span>
            </p>
          </Card>
        </div>
      ) : null}

      <ProjectFormModal
        open={editModalOpen}
        mode="edit"
        initialProject={project}
        submitting={savingProject}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleModalSave}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title={
          pendingDelete?.kind === 'archive'
            ? 'Archive project?'
            : pendingDelete?.kind === 'project'
              ? 'Delete project permanently?'
              : `Delete ${pendingDelete?.kind ?? 'item'}?`
        }
        description={
          pendingDelete?.kind === 'archive'
            ? 'This project will be marked as Archived. You can reactivate it anytime via Edit.'
            : pendingDelete?.kind === 'project'
              ? 'All tasks, references, notes, and documents linked to this project will be permanently deleted.'
              : `Are you sure you want to remove "${pendingDelete && 'label' in pendingDelete ? pendingDelete.label : ''}"?`
        }
        confirmLabel={pendingDelete?.kind === 'archive' ? copy.archive : copy.delete}
        cancelLabel={copy.cancel}
        variant={pendingDelete?.kind === 'archive' ? 'primary' : 'danger'}
        loading={confirmBusy}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (!confirmBusy) setPendingDelete(null);
        }}
      />
    </div>
  );
}
