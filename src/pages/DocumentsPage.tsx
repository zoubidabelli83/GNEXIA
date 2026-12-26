import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Copy,
  Download,
  ExternalLink,
  FilePenLine,
  Files,
  FolderKanban,
  History,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { clientEnv } from '../config/env.ts';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { authFetch } from '../lib/firebase.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Select } from '../components/ui/Select.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import {
  ACADEMIC_DOCUMENT_TYPES,
  DOC_TYPE_LABELS,
  STATUS_LABELS,
  WRITING_STATUS_VALUES,
} from '../components/writing/writingLabels.ts';
import {
  DOCUMENT_TYPE_VALUES,
  formatShortDate,
  getDocumentTypeLabel,
} from '../components/projects/projectLabels.ts';
import type {
  AcademicDocumentType,
  ApiSuccessResponse,
  DocumentType,
  ProjectDocumentSummary,
  ResearchProject,
  SupportedLocale,
  WritingDocument,
  WritingDocumentStatus,
} from '../types/index.ts';

type DocumentSource = 'writing_studio' | 'project_document';
type ExportFormat = 'docx' | 'pdf' | 'md';

interface UnifiedDocumentRow {
  rowKey: string;
  source: DocumentSource;
  id: number;
  title: string;
  projectId: number | null;
  projectTitle: string | null;
  docType: string;
  docTypeFilterKey: string;
  status: WritingDocumentStatus | null;
  isArchived: boolean;
  wordCount: number;
  versionCount: number | null;
  language: SupportedLocale | null;
  hasArabicText: boolean;
  updatedAt: string;
  editPath: string;
}

type PendingDeleteTarget = {
  rowKey: string;
  source: DocumentSource;
  id: number;
  projectId: number | null;
  title: string;
};

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

function countPlainTextWords(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function DocumentsPage() {
  const { locale } = useI18n();
  const { showToast } = useToast();

  const [writingDocs, setWritingDocs] = useState<WritingDocument[]>([]);
  const [projectDocs, setProjectDocs] = useState<ProjectDocumentSummary[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | DocumentSource>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | WritingDocumentStatus>('all');

  const [busyExportKey, setBusyExportKey] = useState<string | null>(null);
  const [busyDuplicateId, setBusyDuplicateId] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const copy = {
    en: {
      eyebrow: 'Unified Document Library',
      title: 'Research Documents & Exports',
      subtitle:
        'Manage manuscripts from the Academic Writing Studio alongside project outlines, drafts, and submissions from one protected library.',
      openStudio: 'Open Writing Studio',
      browseProjects: 'Browse Projects',
      totalDocuments: 'Total Documents',
      studioDocuments: 'Writing Studio',
      projectDocuments: 'Project Documents',
      arabicPdfTitle: 'Arabic PDF export limitation',
      arabicPdfBody:
        'Current PDF generation uses built-in Helvetica without Arabic glyph shaping or RTL layout. For Arabic content, download DOCX (or Markdown for project documents) to preserve readable text.',
      searchLabel: 'Search by title',
      searchPlaceholder: 'Filter documents by title...',
      sourceLabel: 'Source',
      sourceAll: 'All sources',
      sourceStudio: 'Writing Studio',
      sourceProject: 'Project documents',
      typeLabel: 'Document type',
      typeAll: 'All types',
      typeGroupStudio: 'Writing Studio',
      typeGroupProject: 'Project Document',
      projectLabel: 'Project',
      projectAll: 'All projects',
      projectStandalone: 'Standalone (no project)',
      statusLabel: 'Status',
      statusAll: 'All statuses',
      statusNote:
        'Status filtering applies only to Writing Studio documents. Project documents do not track workflow status.',
      clearFilters: 'Reset filters',
      colTitle: 'Document',
      colSource: 'Source',
      colType: 'Type',
      colStatus: 'Status',
      colWords: 'Words',
      colVersions: 'Versions',
      colUpdated: 'Updated',
      colActions: 'Actions',
      standalone: 'Standalone',
      archivedTag: 'Archived',
      notApplicable: 'Not applicable',
      notAvailable: 'Not available',
      openEdit: 'Open / Edit',
      history: 'History',
      duplicate: 'Duplicate',
      delete: 'Delete',
      exportDocx: 'DOCX',
      exportPdf: 'PDF',
      exportMd: 'MD',
      retry: 'Retry',
      emptyLibraryTitle: 'No research documents yet',
      emptyLibraryBody:
        'Create a structured manuscript in the Writing Studio or add an outline, draft, or submission inside any project workspace.',
      emptyFilterTitle: 'No documents match your filters',
      emptyFilterBody: 'Adjust your search query or clear the active filters to view your library.',
      deleteTitle: 'Delete document permanently?',
      deleteDescStudio:
        'This removes the Writing Studio document and all saved version history from PostgreSQL. This action cannot be undone.',
      deleteDescProject:
        'This removes the document from its project workspace in PostgreSQL. This action cannot be undone.',
      confirmDelete: 'Delete permanently',
      cancel: 'Cancel',
      duplicatedToast: 'Document duplicated in Writing Studio.',
      deletedToast: 'Document deleted.',
      exportedToast: (fmt: string) => `Exported ${fmt.toUpperCase()} document.`,
      loadError: 'Unable to load your research documents.',
      exportError: (fmt: string) => `Unable to export ${fmt.toUpperCase()} document.`,
      duplicateError: 'Unable to duplicate document.',
      deleteError: 'Unable to delete document.',
    },
    fr: {
      eyebrow: 'Bibliothèque documentaire unifiée',
      title: 'Documents de recherche et exports',
      subtitle:
        'Retrouvez vos manuscrits du Studio de rédaction et les documents de vos projets (plans, brouillons, soumissions) dans un espace protégé unique.',
      openStudio: 'Ouvrir le Studio',
      browseProjects: 'Parcourir les projets',
      totalDocuments: 'Total des documents',
      studioDocuments: 'Studio de rédaction',
      projectDocuments: 'Documents de projet',
      arabicPdfTitle: 'Limitation de l’export PDF en arabe',
      arabicPdfBody:
        'La génération PDF actuelle utilise la police Helvetica intégrée sans prise en charge des glyphes arabes ni du sens RTL. Pour l’arabe, téléchargez au format DOCX (ou Markdown pour les documents de projet).',
      searchLabel: 'Rechercher par titre',
      searchPlaceholder: 'Filtrer les documents par titre...',
      sourceLabel: 'Source',
      sourceAll: 'Toutes les sources',
      sourceStudio: 'Studio de rédaction',
      sourceProject: 'Documents de projet',
      typeLabel: 'Type de document',
      typeAll: 'Tous les types',
      typeGroupStudio: 'Studio',
      typeGroupProject: 'Projet',
      projectLabel: 'Projet',
      projectAll: 'Tous les projets',
      projectStandalone: 'Autonome (sans projet)',
      statusLabel: 'Statut',
      statusAll: 'Tous les statuts',
      statusNote:
        'Le filtre par statut s’applique uniquement aux documents du Studio de rédaction. Les documents de projet ne disposent pas de statut.',
      clearFilters: 'Réinitialiser',
      colTitle: 'Document',
      colSource: 'Source',
      colType: 'Type',
      colStatus: 'Statut',
      colWords: 'Mots',
      colVersions: 'Versions',
      colUpdated: 'Mis à jour',
      colActions: 'Actions',
      standalone: 'Autonome',
      archivedTag: 'Archivé',
      notApplicable: 'Non applicable',
      notAvailable: 'Non disponible',
      openEdit: 'Ouvrir / Modifier',
      history: 'Historique',
      duplicate: 'Dupliquer',
      delete: 'Supprimer',
      exportDocx: 'DOCX',
      exportPdf: 'PDF',
      exportMd: 'MD',
      retry: 'Réessayer',
      emptyLibraryTitle: 'Aucun document de recherche',
      emptyLibraryBody:
        'Créez un manuscrit structuré dans le Studio de rédaction ou ajoutez un document depuis l’espace d’un projet.',
      emptyFilterTitle: 'Aucun document ne correspond',
      emptyFilterBody:
        'Modifiez votre recherche ou réinitialisez les filtres actifs pour afficher votre bibliothèque.',
      deleteTitle: 'Supprimer définitivement ce document ?',
      deleteDescStudio:
        'Cette action supprime le manuscrit du Studio et tout son historique de versions dans PostgreSQL.',
      deleteDescProject:
        'Cette action supprime définitivement le document de son espace projet dans PostgreSQL.',
      confirmDelete: 'Supprimer définitivement',
      cancel: 'Annuler',
      duplicatedToast: 'Document dupliqué dans le Studio de rédaction.',
      deletedToast: 'Document supprimé.',
      exportedToast: (fmt: string) => `Document exporté au format ${fmt.toUpperCase()}.`,
      loadError: 'Impossible de charger vos documents de recherche.',
      exportError: (fmt: string) => `Impossible d’exporter le document en ${fmt.toUpperCase()}.`,
      duplicateError: 'Impossible de dupliquer le document.',
      deleteError: 'Impossible de supprimer le document.',
    },
    ar: {
      eyebrow: 'مكتبة المستندات الموحدة',
      title: 'مستندات البحث والتصدير',
      subtitle:
        'أدر مخطوطات استوديو الكتابة الأكاديمية إلى جانب مستندات المشاريع (المخططات والمسودات والمراجعات ونسخ التسليم) من مكتبة واحدة محمية.',
      openStudio: 'فتح استوديو الكتابة',
      browseProjects: 'تصفح المشاريع',
      totalDocuments: 'إجمالي المستندات',
      studioDocuments: 'استوديو الكتابة',
      projectDocuments: 'مستندات المشاريع',
      arabicPdfTitle: 'قيد تصدير PDF للنص العربي',
      arabicPdfBody:
        'يعتمد تصدير PDF الحالي على خط Helvetica المدمج الذي لا يدعم تشكيل الحروف العربية أو اتجاه RTL. للمحتوى العربي، يُنصح بتنزيل ملف DOCX (أو Markdown لمستندات المشاريع) للحفاظ على وضوح النص.',
      searchLabel: 'البحث بالعنوان',
      searchPlaceholder: 'تصفية المستندات حسب العنوان...',
      sourceLabel: 'المصدر',
      sourceAll: 'جميع المصادر',
      sourceStudio: 'استوديو الكتابة',
      sourceProject: 'مستندات المشاريع',
      typeLabel: 'نوع المستند',
      typeAll: 'جميع الأنواع',
      typeGroupStudio: 'الاستوديو',
      typeGroupProject: 'مشروع',
      projectLabel: 'المشروع',
      projectAll: 'جميع المشاريع',
      projectStandalone: 'مستقل (بدون مشروع)',
      statusLabel: 'الحالة',
      statusAll: 'جميع الحالات',
      statusNote:
        'تصفية الحالة تنطبق فقط على مستندات استوديو الكتابة؛ لا تحتوي مستندات المشاريع على حقل حالة في قاعدة البيانات.',
      clearFilters: 'إعادة ضبط الفلاتر',
      colTitle: 'المستند',
      colSource: 'المصدر',
      colType: 'النوع',
      colStatus: 'الحالة',
      colWords: 'الكلمات',
      colVersions: 'الإصدارات',
      colUpdated: 'آخر تحديث',
      colActions: 'الإجراءات',
      standalone: 'مستقل',
      archivedTag: 'مؤرشف',
      notApplicable: 'غير منطبق',
      notAvailable: 'غير متاح',
      openEdit: 'فتح / تعديل',
      history: 'الإصدارات',
      duplicate: 'نسخ',
      delete: 'حذف',
      exportDocx: 'DOCX',
      exportPdf: 'PDF',
      exportMd: 'MD',
      retry: 'إعادة المحاولة',
      emptyLibraryTitle: 'لا توجد مستندات بحثية بعد',
      emptyLibraryBody:
        'أنشئ مخطوطة جديدة في استوديو الكتابة الأكاديمية أو أضف مستنداً داخل مساحة أحد مشاريعك.',
      emptyFilterTitle: 'لا توجد مستندات مطابقة للفلاتر',
      emptyFilterBody: 'عدّل عبارة البحث أو أعد ضبط الفلاتر لعرض جميع مستندات مكتبتك.',
      deleteTitle: 'حذف المستند نهائياً؟',
      deleteDescStudio:
        'سيؤدي ذلك إلى حذف المستند وجميع إصداراته المحفوظة من قاعدة بيانات PostgreSQL ولا يمكن التراجع.',
      deleteDescProject:
        'سيؤدي ذلك إلى حذف المستند نهائياً من مساحة المشروع في PostgreSQL ولا يمكن التراجع.',
      confirmDelete: 'حذف نهائي',
      cancel: 'إلغاء',
      duplicatedToast: 'تم نسخ المستند في استوديو الكتابة.',
      deletedToast: 'تم حذف المستند.',
      exportedToast: (fmt: string) => `تم تصدير المستند بصيغة ${fmt.toUpperCase()}.`,
      loadError: 'تعذّر تحميل مستندات البحث.',
      exportError: (fmt: string) => `تعذّر تصدير المستند بصيغة ${fmt.toUpperCase()}.`,
      duplicateError: 'تعذّر نسخ المستند.',
      deleteError: 'تعذّر حذف المستند.',
    },
  }[locale];

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [writingRes, projectDocsRes, projectsRes] = await Promise.all([
        authenticatedRequest<ApiSuccessResponse<WritingDocument[]>>(
          '/writing/documents?includeArchived=true',
        ),
        authenticatedRequest<ApiSuccessResponse<ProjectDocumentSummary[]>>(
          '/projects/documents/all',
        ),
        authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects'),
      ]);
      setWritingDocs(Array.isArray(writingRes.data) ? writingRes.data : []);
      setProjectDocs(Array.isArray(projectDocsRes.data) ? projectDocsRes.data : []);
      setProjects(Array.isArray(projectsRes.data) ? projectsRes.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [copy.loadError]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const rows = useMemo<UnifiedDocumentRow[]>(() => {
    const studioRows: UnifiedDocumentRow[] = writingDocs.map((doc) => ({
      rowKey: `ws-${doc.id}`,
      source: 'writing_studio',
      id: doc.id,
      title: doc.title,
      projectId: doc.projectId,
      projectTitle: doc.projectTitle ?? null,
      docType: doc.docType,
      docTypeFilterKey: `ws:${doc.docType}`,
      status: doc.status,
      isArchived: doc.isArchived,
      wordCount: doc.wordCount,
      versionCount: typeof doc.versionCount === 'number' ? doc.versionCount : 0,
      language: doc.language,
      hasArabicText:
        doc.language === 'ar' ||
        ARABIC_CHAR_RE.test(doc.title) ||
        ARABIC_CHAR_RE.test(doc.contentText ?? ''),
      updatedAt: doc.updatedAt,
      editPath: `/writing-studio?doc=${doc.id}`,
    }));

    const projectRows: UnifiedDocumentRow[] = projectDocs.map((doc) => ({
      rowKey: `pd-${doc.id}`,
      source: 'project_document',
      id: doc.id,
      title: doc.title,
      projectId: doc.projectId,
      projectTitle: doc.projectTitle,
      docType: doc.docType,
      docTypeFilterKey: `pd:${doc.docType}`,
      status: null,
      isArchived: false,
      wordCount: countPlainTextWords(doc.content ?? ''),
      versionCount: null,
      language: null,
      hasArabicText:
        ARABIC_CHAR_RE.test(doc.title) || ARABIC_CHAR_RE.test(doc.content ?? ''),
      updatedAt: doc.updatedAt,
      editPath: `/projects/${doc.projectId}?tab=documents`,
    }));

    return [...studioRows, ...projectRows].sort((a, b) => {
      const tA = new Date(a.updatedAt).getTime();
      const tB = new Date(b.updatedAt).getTime();
      return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
    });
  }, [writingDocs, projectDocs]);

  const showArabicPdfNotice = useMemo(
    () => locale === 'ar' || rows.some((row) => row.hasArabicText),
    [locale, rows],
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (query && !row.title.toLowerCase().includes(query)) return false;
      if (sourceFilter !== 'all' && row.source !== sourceFilter) return false;
      if (typeFilter !== 'all' && row.docTypeFilterKey !== typeFilter) return false;
      if (projectFilter === 'standalone') {
        if (row.projectId !== null) return false;
      } else if (projectFilter !== 'all') {
        if (String(row.projectId) !== projectFilter) return false;
      }
      if (statusFilter !== 'all') {
        if (row.source !== 'writing_studio' || row.status !== statusFilter) return false;
      }
      return true;
    });
  }, [rows, search, sourceFilter, typeFilter, projectFilter, statusFilter]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    sourceFilter !== 'all' ||
    typeFilter !== 'all' ||
    projectFilter !== 'all' ||
    statusFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setSourceFilter('all');
    setTypeFilter('all');
    setProjectFilter('all');
    setStatusFilter('all');
  };

  const formatRowDocType = (row: UnifiedDocumentRow): string => {
    if (row.source === 'writing_studio') {
      const labels = DOC_TYPE_LABELS[row.docType as AcademicDocumentType];
      return labels?.[locale] ?? row.docType;
    }
    return getDocumentTypeLabel(locale, row.docType as DocumentType);
  };

  const handleExport = async (row: UnifiedDocumentRow, format: ExportFormat) => {
    const key = `${row.rowKey}:${format}`;
    setBusyExportKey(key);
    setError(null);
    try {
      const path =
        row.source === 'writing_studio'
          ? `/writing/documents/${row.id}/export?format=${format}`
          : `/projects/${row.projectId}/documents/${row.id}/export?format=${format}`;

      const res = await authFetch(`${clientEnv.apiBaseUrl}${path}`);
      if (!res.ok) {
        throw new Error(`${copy.exportError(format)} (${res.status})`);
      }

      const blob = await res.blob();
      const disp = res.headers.get('content-disposition') ?? '';
      const nameMatch = /filename="([^"]+)"/.exec(disp);
      const filename = nameMatch?.[1] ?? `gnexia-document.${format}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(copy.exportedToast(format), 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.exportError(format));
    } finally {
      setBusyExportKey(null);
    }
  };

  const handleDuplicate = async (row: UnifiedDocumentRow) => {
    if (row.source !== 'writing_studio') return;
    setBusyDuplicateId(row.id);
    setError(null);
    try {
      await authenticatedRequest(`/writing/documents/${row.id}/duplicate`, {
        method: 'POST',
      });
      await loadLibrary();
      showToast(copy.duplicatedToast, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.duplicateError);
    } finally {
      setBusyDuplicateId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError(null);
    try {
      if (pendingDelete.source === 'writing_studio') {
        await authenticatedRequest(`/writing/documents/${pendingDelete.id}`, {
          method: 'DELETE',
        });
      } else {
        await authenticatedRequest(
          `/projects/${pendingDelete.projectId}/documents/${pendingDelete.id}`,
          { method: 'DELETE' },
        );
      }
      setPendingDelete(null);
      await loadLibrary();
      showToast(copy.deletedToast, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.deleteError);
    } finally {
      setDeleting(false);
    }
  };

  const typeOptions = useMemo(
    () => [
      { value: 'all', label: copy.typeAll },
      ...ACADEMIC_DOCUMENT_TYPES.map((t) => ({
        value: `ws:${t}`,
        label: `${copy.typeGroupStudio}: ${DOC_TYPE_LABELS[t][locale]}`,
      })),
      ...DOCUMENT_TYPE_VALUES.map((t) => ({
        value: `pd:${t}`,
        label: `${copy.typeGroupProject}: ${getDocumentTypeLabel(locale, t)}`,
      })),
    ],
    [copy.typeAll, copy.typeGroupProject, copy.typeGroupStudio, locale],
  );

  const projectOptions = useMemo(
    () => [
      { value: 'all', label: copy.projectAll },
      { value: 'standalone', label: copy.projectStandalone },
      ...projects.map((p) => ({ value: String(p.id), label: p.title })),
    ],
    [copy.projectAll, copy.projectStandalone, projects],
  );

  const statusOptions = useMemo(
    () => [
      { value: 'all', label: copy.statusAll },
      ...WRITING_STATUS_VALUES.map((s) => ({
        value: s,
        label: STATUS_LABELS[s][locale],
      })),
    ],
    [copy.statusAll, locale],
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between border-b border-[#DCE3EC] pb-6">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-semibold tracking-wide text-[#18A6A6] uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F] tracking-[-0.02em]">
            {copy.title}
          </h1>
          <p className="text-sm text-[#4B5B70] max-w-2xl leading-relaxed">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/writing-studio">
            <Button variant="primary" size="sm">
              <FilePenLine className="w-4 h-4" aria-hidden="true" />
              {copy.openStudio}
            </Button>
          </Link>
          <Link to="/projects">
            <Button variant="secondary" size="sm">
              <FolderKanban className="w-4 h-4" aria-hidden="true" />
              {copy.browseProjects}
            </Button>
          </Link>
        </div>
      </header>

      {/* Summary Counts */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-20 w-full rounded-lg" />
        </div>
      ) : (
        <section
          aria-label="Document counts"
          className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white overflow-hidden"
        >
          <div className="p-4 sm:p-5 flex flex-col gap-1">
            <span className="text-xs font-medium text-[#64748B]">{copy.totalDocuments}</span>
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#10253F]">
              {rows.length}
            </span>
          </div>
          <div className="p-4 sm:p-5 flex flex-col gap-1">
            <span className="text-xs font-medium text-[#64748B]">{copy.studioDocuments}</span>
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#10253F]">
              {writingDocs.length}
            </span>
          </div>
          <div className="p-4 sm:p-5 flex flex-col gap-1">
            <span className="text-xs font-medium text-[#64748B]">{copy.projectDocuments}</span>
            <span className="font-mono text-2xl font-semibold tabular-nums text-[#10253F]">
              {projectDocs.length}
            </span>
          </div>
        </section>
      )}

      {/* Honest Arabic PDF Export Limitation Notice */}
      {showArabicPdfNotice ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3.5 text-sm text-[#92400E]"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#D97706]" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold text-[#78350F]">{copy.arabicPdfTitle}</p>
            <p className="text-xs leading-relaxed text-[#92400E]">{copy.arabicPdfBody}</p>
          </div>
        </div>
      ) : null}

      {error ? (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
          action={
            <Button variant="secondary" size="sm" onClick={loadLibrary}>
              {copy.retry}
            </Button>
          }
        />
      ) : null}

      {/* Client-side Search & Filters */}
      <Card padding="md" surface="white" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <Input
            label={copy.searchLabel}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
          />
          <Select
            label={copy.sourceLabel}
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | DocumentSource)}
            options={[
              { value: 'all', label: copy.sourceAll },
              { value: 'writing_studio', label: copy.sourceStudio },
              { value: 'project_document', label: copy.sourceProject },
            ]}
          />
          <Select
            label={copy.typeLabel}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={typeOptions}
          />
          <Select
            label={copy.projectLabel}
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            options={projectOptions}
          />
          <Select
            label={copy.statusLabel}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | WritingDocumentStatus)}
            options={statusOptions}
          />
        </div>

        {(statusFilter !== 'all' || hasActiveFilters) ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E8EDF3]">
            <p className="text-xs text-[#64748B]">
              {statusFilter !== 'all' ? copy.statusNote : '\u00A0'}
            </p>
            {hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {copy.clearFilters}
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* Documents List / Table */}
      <Card padding="none" surface="white" className="overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Files className="w-6 h-6" aria-hidden="true" />}
              title={copy.emptyLibraryTitle}
              description={copy.emptyLibraryBody}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Link to="/writing-studio">
                    <Button variant="primary" size="sm">
                      <FilePenLine className="w-4 h-4" aria-hidden="true" />
                      {copy.openStudio}
                    </Button>
                  </Link>
                  <Link to="/projects">
                    <Button variant="secondary" size="sm">
                      <FolderKanban className="w-4 h-4" aria-hidden="true" />
                      {copy.browseProjects}
                    </Button>
                  </Link>
                </div>
              }
            />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Files className="w-6 h-6" aria-hidden="true" />}
              title={copy.emptyFilterTitle}
              description={copy.emptyFilterBody}
              action={
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  {copy.clearFilters}
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#DCE3EC] text-xs font-semibold text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3 text-start">{copy.colTitle}</th>
                    <th className="px-4 py-3 text-start">{copy.colSource}</th>
                    <th className="px-4 py-3 text-start">{copy.colType}</th>
                    <th className="px-4 py-3 text-start">{copy.colStatus}</th>
                    <th className="px-4 py-3 text-end">{copy.colWords}</th>
                    <th className="px-4 py-3 text-end">{copy.colVersions}</th>
                    <th className="px-4 py-3 text-start">{copy.colUpdated}</th>
                    <th className="px-5 py-3 text-end">{copy.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EDF3]">
                  {filteredRows.map((row) => (
                    <tr key={row.rowKey} className="hover:bg-[#F8FAFC] transition-colors align-top">
                      <td className="px-5 py-4 min-w-[220px] max-w-[300px]">
                        <Link
                          to={row.editPath}
                          className="font-semibold text-[#10253F] hover:text-[#244C75] hover:underline underline-offset-2 line-clamp-2"
                        >
                          {row.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#64748B] truncate">
                          {row.projectTitle ?? copy.standalone}
                        </p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-xs font-medium text-[#244C75]">
                          {row.source === 'writing_studio' ? copy.sourceStudio : copy.sourceProject}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-xs text-[#4B5B70]">
                        {formatRowDocType(row)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-xs">
                        {row.status ? (
                          <span className="text-[#10253F] font-medium">
                            {STATUS_LABELS[row.status][locale]}
                            {row.isArchived && row.status !== 'archived'
                              ? ` · ${copy.archivedTag}`
                              : ''}
                          </span>
                        ) : (
                          <span className="text-[#64748B]">{copy.notApplicable}</span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-end font-mono text-xs tabular-nums text-[#4B5B70]">
                        {row.wordCount.toLocaleString(locale === 'fr' ? 'fr-FR' : locale === 'ar' ? 'ar' : 'en-US')}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-end text-xs">
                        {row.versionCount !== null ? (
                          <Link
                            to={row.editPath}
                            className="inline-flex items-center gap-1 font-mono tabular-nums text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
                            title={copy.history}
                          >
                            <History className="w-3.5 h-3.5" aria-hidden="true" />
                            {row.versionCount}
                          </Link>
                        ) : (
                          <span className="text-[#64748B]">{copy.notAvailable}</span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap font-mono text-xs tabular-nums text-[#64748B]">
                        {formatShortDate(row.updatedAt, locale)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link to={row.editPath}>
                            <Button variant="secondary" size="sm" title={copy.openEdit}>
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="sr-only">{copy.openEdit}</span>
                            </Button>
                          </Link>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyExportKey === `${row.rowKey}:docx`}
                            onClick={() => handleExport(row, 'docx')}
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            {copy.exportDocx}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyExportKey === `${row.rowKey}:pdf`}
                            onClick={() => handleExport(row, 'pdf')}
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            {copy.exportPdf}
                          </Button>
                          {row.source === 'project_document' ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busyExportKey === `${row.rowKey}:md`}
                              onClick={() => handleExport(row, 'md')}
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              {copy.exportMd}
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              title={copy.duplicate}
                              disabled={busyDuplicateId === row.id}
                              onClick={() => handleDuplicate(row)}
                            >
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="sr-only">{copy.duplicate}</span>
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            title={copy.delete}
                            className="text-[#B91C1C] hover:text-[#991B1B]"
                            onClick={() =>
                              setPendingDelete({
                                rowKey: row.rowKey,
                                source: row.source,
                                id: row.id,
                                projectId: row.projectId,
                                title: row.title,
                              })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="sr-only">{copy.delete}</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Card List */}
            <ul className="divide-y divide-[#E8EDF3] lg:hidden">
              {filteredRows.map((row) => (
                <li key={row.rowKey} className="p-4 space-y-3">
                  <div className="space-y-1">
                    <Link
                      to={row.editPath}
                      className="text-sm font-semibold text-[#10253F] hover:text-[#244C75] hover:underline underline-offset-2 block"
                    >
                      {row.title}
                    </Link>
                    <p className="text-xs text-[#64748B]">
                      {row.projectTitle ?? copy.standalone} ·{' '}
                      {row.source === 'writing_studio' ? copy.sourceStudio : copy.sourceProject} ·{' '}
                      {formatRowDocType(row)}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">{copy.colStatus}</dt>
                      <dd className="text-[#10253F] font-medium text-end">
                        {row.status ? STATUS_LABELS[row.status][locale] : copy.notApplicable}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">{copy.colWords}</dt>
                      <dd className="font-mono tabular-nums text-[#4B5B70]">
                        {row.wordCount.toLocaleString(locale === 'fr' ? 'fr-FR' : locale === 'ar' ? 'ar' : 'en-US')}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">{copy.colVersions}</dt>
                      <dd className="font-mono tabular-nums text-[#4B5B70]">
                        {row.versionCount !== null ? row.versionCount : copy.notAvailable}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">{copy.colUpdated}</dt>
                      <dd className="font-mono tabular-nums text-[#64748B]">
                        {formatShortDate(row.updatedAt, locale)}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link to={row.editPath}>
                      <Button variant="secondary" size="sm">
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy.openEdit}
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyExportKey === `${row.rowKey}:docx`}
                      onClick={() => handleExport(row, 'docx')}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      {copy.exportDocx}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyExportKey === `${row.rowKey}:pdf`}
                      onClick={() => handleExport(row, 'pdf')}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      {copy.exportPdf}
                    </Button>
                    {row.source === 'project_document' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyExportKey === `${row.rowKey}:md`}
                        onClick={() => handleExport(row, 'md')}
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy.exportMd}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyDuplicateId === row.id}
                        onClick={() => handleDuplicate(row)}
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy.duplicate}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      className="text-[#B91C1C]"
                      onClick={() =>
                        setPendingDelete({
                          rowKey: row.rowKey,
                          source: row.source,
                          id: row.id,
                          projectId: row.projectId,
                          title: row.title,
                        })
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {copy.delete}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete ? `${copy.deleteTitle} (${pendingDelete.title})` : copy.deleteTitle}
        description={
          pendingDelete?.source === 'writing_studio'
            ? copy.deleteDescStudio
            : copy.deleteDescProject
        }
        confirmLabel={copy.confirmDelete}
        cancelLabel={copy.cancel}
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
    </div>
  );
}
