import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Link2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext.tsx';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest, publicRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Card } from '../components/ui/Card.tsx';
import { EmptyState } from '../components/ui/EmptyState.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { Skeleton } from '../components/ui/Skeleton.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { useToast } from '../components/ui/Toast.tsx';
import { ArticleDetailModal } from '../components/literature/ArticleDetailModal.tsx';
import { SemanticScholarSearchPanel } from '../components/integrations/SemanticScholarSearchPanel.tsx';
import {
  downloadTextFile,
  formatBibtex,
  formatCitation,
  formatRis,
  toCitableRecord,
} from '../utils/citations.ts';
import type {
  ApiSuccessResponse,
  CitationStyle,
  DoiResolveResponse,
  LiteratureSearchField,
  LiteratureSearchResponse,
  LiteratureSortOption,
  PublicationTypeFilter,
  ResearchProject,
  SavedLiteratureItem,
  ScholarlyArticle,
} from '../types/index.ts';

type ActiveTab = 'discover' | 'library' | 'reading_list';

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function LiteratureDiscoveryPage() {
  const { locale } = useI18n();
  const { firebaseUser, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const defaultStyle: CitationStyle = profile?.defaultCitationStyle ?? 'apa';
  const [activeTab, setActiveTab] = useState<ActiveTab>('discover');

  // Search controls
  const [source, setSource] = useState<'crossref' | 'openalex'>('crossref');
  const [showSemanticScholar, setShowSemanticScholar] = useState(false);
  const [searchField, setSearchField] = useState<LiteratureSearchField>('keywords');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [journalFilter, setJournalFilter] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('');
  const [publicationType, setPublicationType] = useState<PublicationTypeFilter>('all');
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [sortBy, setSortBy] = useState<LiteratureSortOption>('relevance');

  // Search results & pagination
  const [results, setResults] = useState<LiteratureSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  // Standalone DOI resolver bar
  const [doiInput, setDoiInput] = useState('');
  const [resolvingDoi, setResolvingDoi] = useState(false);
  const [doiError, setDoiError] = useState<string | null>(null);

  // Authenticated personal library & projects
  const [libraryItems, setLibraryItems] = useState<SavedLiteratureItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [projects, setProjects] = useState<ResearchProject[]>([]);

  // Modal & confirm state
  const [detailArticle, setDetailArticle] = useState<ScholarlyArticle | null>(null);
  const [detailSaved, setDetailSaved] = useState<SavedLiteratureItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<SavedLiteratureItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadLibrary = useCallback(async () => {
    if (!firebaseUser) {
      setLibraryItems([]);
      return;
    }
    setLoadingLibrary(true);
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<SavedLiteratureItem[]>>(
        '/literature/library',
      );
      setLibraryItems(res.data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load saved library.', 'error');
    } finally {
      setLoadingLibrary(false);
    }
  }, [firebaseUser, showToast]);

  const loadProjects = useCallback(async () => {
    if (!firebaseUser) {
      setProjects([]);
      return;
    }
    try {
      const res = await authenticatedRequest<ApiSuccessResponse<ResearchProject[]>>('/projects');
      setProjects(res.data);
    } catch {
      // Keep literature discovery usable even if projects list fails transiently.
    }
  }, [firebaseUser]);

  useEffect(() => {
    loadLibrary();
    loadProjects();
  }, [loadLibrary, loadProjects]);

  const findSavedMatch = useCallback(
    (article: ScholarlyArticle): SavedLiteratureItem | null => {
      if (article.doi) {
        const matchByDoi = libraryItems.find(
          (item) => item.doi && item.doi.toLowerCase() === article.doi!.toLowerCase(),
        );
        if (matchByDoi) return matchByDoi;
      }
      return (
        libraryItems.find(
          (item) => item.title.toLowerCase() === article.title.toLowerCase(),
        ) ?? null
      );
    },
    [libraryItems],
  );

  const executeSearch = useCallback(
    async (targetPage: number, overrideSource?: 'crossref' | 'openalex') => {
      const activeSource = overrideSource ?? source;
      const hasCriteria = Boolean(
        query.trim() ||
          authorFilter.trim() ||
          journalFilter.trim() ||
          disciplineFilter.trim() ||
          yearFrom.trim() ||
          yearTo.trim(),
      );

      if (!hasCriteria) {
        setSearchError('Enter a keyword, title, author, DOI, journal, topic, or year filter.');
        return;
      }

      setSearching(true);
      setSearchError(null);

      try {
        const params = new URLSearchParams({
          source: activeSource,
          searchField,
          q: query.trim(),
          publicationType,
          openAccessOnly: String(openAccessOnly),
          sort: sortBy,
          page: String(targetPage),
          pageSize: '10',
        });
        if (yearFrom.trim()) params.set('yearFrom', yearFrom.trim());
        if (yearTo.trim()) params.set('yearTo', yearTo.trim());
        if (authorFilter.trim()) params.set('author', authorFilter.trim());
        if (journalFilter.trim()) params.set('journal', journalFilter.trim());
        if (disciplineFilter.trim()) params.set('discipline', disciplineFilter.trim());

        const res = await publicRequest<ApiSuccessResponse<LiteratureSearchResponse>>(
          `/literature/search?${params.toString()}`,
        );
        setResults(res.data);
        setPage(targetPage);
      } catch (err) {
        setSearchError(
          err instanceof Error
            ? err.message
            : 'Scholarly search failed. Please retry shortly.',
        );
      } finally {
        setSearching(false);
      }
    },
    [
      source,
      searchField,
      query,
      publicationType,
      openAccessOnly,
      sortBy,
      yearFrom,
      yearTo,
      authorFilter,
      journalFilter,
      disciplineFilter,
    ],
  );

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    executeSearch(1);
  };

  const handleResolveDoi = async (e?: FormEvent, explicitDoi?: string) => {
    e?.preventDefault();
    const target = (explicitDoi ?? doiInput).trim();
    if (!target) {
      setDoiError('Enter a DOI such as 10.1038/s41586-020-2649-2.');
      return;
    }
    setResolvingDoi(true);
    setDoiError(null);
    try {
      const res = await publicRequest<ApiSuccessResponse<DoiResolveResponse>>(
        `/literature/resolve-doi?doi=${encodeURIComponent(target)}`,
      );
      const matched = findSavedMatch(res.data.article);
      setDetailArticle(res.data.article);
      setDetailSaved(matched);
      showToast(
        res.data.enrichedFrom
          ? `DOI resolved via Crossref and enriched from OpenAlex.`
          : `DOI resolved via ${res.data.source === 'crossref' ? 'Crossref' : 'OpenAlex'}.`,
        'success',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to resolve DOI.';
      setDoiError(msg);
      showToast(msg, 'error');
    } finally {
      setResolvingDoi(false);
    }
  };

  const requireAuthPrompt = () => {
    showToast('Please sign in to save references, notes, or link articles to projects.', 'info');
    navigate('/login', { state: { from: '/literature' } });
  };

  const handleSaveArticle = async (
    article: ScholarlyArticle,
    options: { inReadingList?: boolean; notes?: string | null; projectId?: number | null } = {},
  ) => {
    if (!firebaseUser) {
      requireAuthPrompt();
      return;
    }
    try {
      const res = await authenticatedRequest<
        ApiSuccessResponse<{
          item: SavedLiteratureItem;
          alreadyExisted: boolean;
          addedToProject: boolean;
        }>
      >('/literature/library', {
        method: 'POST',
        body: JSON.stringify({
          source: article.source,
          title: article.title,
          authors: article.authors.length > 0 ? article.authors.join(', ') : null,
          year: article.year,
          publicationDate: article.publicationDate,
          journal: article.journal,
          publisher: article.publisher,
          volume: article.volume,
          issue: article.issue,
          pages: article.pages,
          doi: article.doi,
          url: article.url,
          abstract: article.abstract,
          publicationType: article.publicationType,
          discipline: article.discipline,
          isOpenAccess: article.isOpenAccess,
          openAccessStatus: article.openAccessStatus,
          openAccessUrl: article.openAccessUrl,
          citationCount: article.citationCount,
          inReadingList: options.inReadingList ?? false,
          notes: options.notes,
          projectId: options.projectId,
        }),
      });
      await loadLibrary();
      setDetailSaved(res.data.item);

      if (res.data.addedToProject) {
        showToast('Saved and added to research project references.', 'success');
      } else if (options.inReadingList) {
        showToast('Saved to your reading list.', 'success');
      } else {
        showToast(res.data.alreadyExisted ? 'Saved reference updated.' : 'Reference saved to your library.', 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save reference.', 'error');
    }
  };

  const handleUpdateSavedItem = async (
    item: SavedLiteratureItem,
    options: { inReadingList?: boolean; notes?: string | null; projectId?: number | null },
  ) => {
    if (!firebaseUser) {
      requireAuthPrompt();
      return;
    }
    try {
      await authenticatedRequest(`/literature/library/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          inReadingList: options.inReadingList,
          notes: options.notes,
          projectId: options.projectId,
        }),
      });
      if (options.projectId) {
        await authenticatedRequest(`/literature/library/${item.id}/add-to-project`, {
          method: 'POST',
          body: JSON.stringify({
            projectId: options.projectId,
            notes: options.notes,
          }),
        });
      }
      await loadLibrary();
      if (detailSaved?.id === item.id) {
        setDetailSaved((prev) =>
          prev
            ? {
                ...prev,
                inReadingList: options.inReadingList ?? prev.inReadingList,
                notes: options.notes !== undefined ? options.notes : prev.notes,
                projectId: options.projectId !== undefined ? options.projectId : prev.projectId,
              }
            : null,
        );
      }
      showToast('Saved reference updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update reference.', 'error');
    }
  };

  const handleCopyCitation = async (record: ScholarlyArticle | SavedLiteratureItem) => {
    const text = formatCitation(toCitableRecord(record), defaultStyle);
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${defaultStyle.toUpperCase()} citation.`, 'success');
    } catch {
      showToast('Could not copy citation automatically.', 'error');
    }
  };

  const handleQuickExport = (
    record: ScholarlyArticle | SavedLiteratureItem,
    format: 'bibtex' | 'ris',
  ) => {
    const citable = toCitableRecord(record);
    const base = (record.doi ?? record.title).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'reference';
    if (format === 'bibtex') {
      downloadTextFile(`${base}.bib`, formatBibtex(citable), 'application/x-bibtex');
      showToast('Exported BibTeX (.bib).', 'success');
    } else {
      downloadTextFile(`${base}.ris`, formatRis(citable), 'application/x-research-info-systems');
      showToast('Exported RIS (.ris).', 'success');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleteBusy(true);
    try {
      await authenticatedRequest(`/literature/library/${deletingItem.id}`, {
        method: 'DELETE',
      });
      setLibraryItems((prev) => prev.filter((item) => item.id !== deletingItem.id));
      if (detailSaved?.id === deletingItem.id) {
        setDetailSaved(null);
      }
      setDeletingItem(null);
      showToast('Removed from saved library.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete item.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const copy = {
    en: {
      title: 'Scholarly Literature Discovery',
      subtitle:
        'Search real bibliographic records through Crossref and OpenAlex, resolve DOIs, export citations, and save articles directly to your research projects.',
      discoverTab: 'Discover',
      libraryTab: 'Saved Library',
      readingTab: 'Reading List',
      searchBtn: 'Search',
      searching: 'Searching...',
      filtersBtn: 'Filters',
      clearFilters: 'Clear filters',
      resolveDoiLabel: 'Quick DOI Resolver',
      resolveBtn: 'Resolve DOI',
      retry: 'Retry Search',
      noResults: 'No matching scholarly records were returned for this query.',
    },
    fr: {
      title: 'Découverte de littérature scientifique',
      subtitle:
        'Interrogez Crossref et OpenAlex en direct, résolvez des DOI, exportez des citations et enregistrez vos articles dans vos projets.',
      discoverTab: 'Découvrir',
      libraryTab: 'Bibliothèque',
      readingTab: 'Liste de lecture',
      searchBtn: 'Rechercher',
      searching: 'Recherche...',
      filtersBtn: 'Filtres',
      clearFilters: 'Réinitialiser',
      resolveDoiLabel: 'Résolveur DOI rapide',
      resolveBtn: 'Résoudre le DOI',
      retry: 'Réessayer',
      noResults: 'Aucun article scientifique correspondant n’a été trouvé.',
    },
    ar: {
      title: 'استكشاف الأدبيات العلمية',
      subtitle:
        'ابحث مباشرة في Crossref وOpenAlex، وتحقق من معرفات DOI، وصدّر الاستشهادات، واحفظ المراجع داخل مشاريعك البحثية.',
      discoverTab: 'استكشاف',
      libraryTab: 'المكتبة المحفوظة',
      readingTab: 'قائمة القراءة',
      searchBtn: 'بحث',
      searching: 'جارٍ البحث...',
      filtersBtn: 'الفلاتر',
      clearFilters: 'مسح الفلاتر',
      resolveDoiLabel: 'حل معرف DOI السريع',
      resolveBtn: 'حل DOI',
      retry: 'إعادة المحاولة',
      noResults: 'لم تُرجع قاعدة البيانات أي سجلات مطابقة لهذا البحث.',
    },
  }[locale];

  const readingListItems = libraryItems.filter((item) => item.inReadingList);
  const displayedLibrary = activeTab === 'reading_list' ? readingListItems : libraryItems;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="border-b border-[#DCE3EC] pb-5 space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#10253F]">
          {copy.title}
        </h1>
        <p className="text-sm text-[#4B5B70] max-w-3xl leading-relaxed">{copy.subtitle}</p>
      </div>

      {/* Mode Tabs */}
      <nav aria-label="Literature sections" className="border-b border-[#DCE3EC] flex items-center gap-1 overflow-x-auto">
        {(
          [
            { id: 'discover', label: copy.discoverTab },
            { id: 'library', label: copy.libraryTab, count: firebaseUser ? libraryItems.length : undefined },
            { id: 'reading_list', label: copy.readingTab, count: firebaseUser ? readingListItems.length : undefined },
          ] as Array<{ id: ActiveTab; label: string; count?: number }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#18A6A6] text-[#10253F]'
                  : 'border-transparent text-[#64748B] hover:text-[#10253F]'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' ? (
                <span className="ms-1.5 font-mono text-xs tabular-nums text-[#64748B]">
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {activeTab === 'discover' ? (
        <div className="space-y-6">
          {/* Primary Search & Source Panel */}
          <Card padding="lg" surface="white" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Scholarly source">
                <button
                  type="button"
                  onClick={() => {
                    setShowSemanticScholar(false);
                    setSource('crossref');
                    if (results) executeSearch(1, 'crossref');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    !showSemanticScholar && source === 'crossref'
                      ? 'bg-[#10253F] text-white border-[#10253F]'
                      : 'bg-white text-[#4B5B70] border-[#DCE3EC] hover:border-[#244C75]'
                  }`}
                >
                  Crossref API (Primary)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSemanticScholar(false);
                    setSource('openalex');
                    if (results) executeSearch(1, 'openalex');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    !showSemanticScholar && source === 'openalex'
                      ? 'bg-[#10253F] text-white border-[#10253F]'
                      : 'bg-white text-[#4B5B70] border-[#DCE3EC] hover:border-[#244C75]'
                  }`}
                >
                  OpenAlex API
                </button>
                <button
                  type="button"
                  onClick={() => setShowSemanticScholar(true)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                    showSemanticScholar
                      ? 'bg-[#10253F] text-white border-[#10253F]'
                      : 'bg-white text-[#4B5B70] border-[#DCE3EC] hover:border-[#244C75]'
                  }`}
                >
                  Semantic Scholar
                </button>
              </div>
              <p className="text-xs text-[#64748B]">
                Live server-side queries · No fabricated metadata
              </p>
            </div>

            {!showSemanticScholar ? (
            <>
            <form onSubmit={handleSearchSubmit} className="space-y-3">
              <div className="flex flex-col md:flex-row gap-3">
                <select
                  aria-label="Search field"
                  value={searchField}
                  onChange={(e) => setSearchField(e.target.value as LiteratureSearchField)}
                  className="md:w-48 min-h-[42px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#10253F] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
                >
                  <option value="keywords">Keywords</option>
                  <option value="title">Exact article title</option>
                  <option value="author">Author</option>
                  <option value="doi">DOI</option>
                  <option value="journal">Journal</option>
                  <option value="year">Publication year</option>
                  <option value="topic">Research topic</option>
                </select>

                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      searchField === 'doi'
                        ? 'e.g., 10.1038/s41586-020-2649-2'
                        : searchField === 'year'
                          ? 'e.g., 2024'
                          : searchField === 'author'
                            ? 'e.g., Geoffrey Hinton'
                            : searchField === 'journal'
                              ? 'e.g., Nature Communications'
                              : 'Search peer-reviewed articles, titles, topics...'
                    }
                    className="w-full min-h-[42px] rounded-md border border-[#DCE3EC] bg-white ps-10 pe-3.5 py-2 text-sm text-[#202B3C] placeholder:text-[#64748B]/75 focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35 focus:border-[#18A6A6]"
                  />
                </div>

                <Button type="submit" variant="primary" disabled={searching}>
                  <Search className="w-4 h-4" aria-hidden="true" />
                  {searching ? copy.searching : copy.searchBtn}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowFilters((prev) => !prev)}
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  {copy.filtersBtn}
                </Button>
              </div>

              {showFilters ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-[#EDF1F6]">
                  <input
                    type="number"
                    min={1500}
                    max={2100}
                    placeholder="Year from"
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  />
                  <input
                    type="number"
                    min={1500}
                    max={2100}
                    placeholder="Year to"
                    value={yearTo}
                    onChange={(e) => setYearTo(e.target.value)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  />
                  <input
                    type="text"
                    placeholder="Filter by author"
                    value={authorFilter}
                    onChange={(e) => setAuthorFilter(e.target.value)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  />
                  <input
                    type="text"
                    placeholder="Filter by journal"
                    value={journalFilter}
                    onChange={(e) => setJournalFilter(e.target.value)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  />
                  <input
                    type="text"
                    placeholder="Discipline / field"
                    value={disciplineFilter}
                    onChange={(e) => setDisciplineFilter(e.target.value)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  />
                  <select
                    aria-label="Publication type"
                    value={publicationType}
                    onChange={(e) => setPublicationType(e.target.value as PublicationTypeFilter)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  >
                    <option value="all">All publication types</option>
                    <option value="journal-article">Journal Article</option>
                    <option value="proceedings-article">Conference Paper</option>
                    <option value="book-chapter">Book Chapter</option>
                    <option value="book">Book</option>
                    <option value="preprint">Preprint</option>
                    <option value="dissertation">Dissertation / Thesis</option>
                  </select>
                  <select
                    aria-label="Sort results"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as LiteratureSortOption)}
                    className="min-h-[38px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C]"
                  >
                    <option value="relevance">Sort: Relevance</option>
                    <option value="newest">Sort: Newest first</option>
                    <option value="oldest">Sort: Oldest first</option>
                    <option value="citations">Sort: Most cited</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm text-[#202B3C] px-1">
                    <input
                      type="checkbox"
                      checked={openAccessOnly}
                      onChange={(e) => setOpenAccessOnly(e.target.checked)}
                      className="rounded border-[#94A3B8] text-[#18A6A6] focus:ring-[#18A6A6]"
                    />
                    Open access only
                  </label>
                </div>
              ) : null}
            </form>

            {/* Quick DOI Resolver */}
            <form
              onSubmit={(e) => handleResolveDoi(e)}
              className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-4 border-t border-[#EDF1F6]"
            >
              <label
                htmlFor="quick-doi-input"
                className="text-xs font-medium text-[#64748B] whitespace-nowrap"
              >
                {copy.resolveDoiLabel}:
              </label>
              <input
                id="quick-doi-input"
                type="text"
                value={doiInput}
                onChange={(e) => setDoiInput(e.target.value)}
                placeholder="10.1038/s41586-020-2649-2 or https://doi.org/..."
                className="flex-1 min-w-0 min-h-[36px] rounded-md border border-[#DCE3EC] bg-white px-3 text-xs font-mono text-[#202B3C] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
              />
              <Button type="submit" variant="secondary" size="sm" disabled={resolvingDoi}>
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                {resolvingDoi ? 'Resolving...' : copy.resolveBtn}
              </Button>
            </form>
            {doiError ? <ErrorBanner message={doiError} onDismiss={() => setDoiError(null)} /> : null}
            </>
            ) : null}
          </Card>

          {showSemanticScholar ? (
            firebaseUser ? (
              <SemanticScholarSearchPanel />
            ) : (
              <Card padding="lg" surface="white" className="space-y-3 max-w-lg">
                <h2 className="text-base font-semibold text-[#10253F]">
                  Sign in to search Semantic Scholar
                </h2>
                <p className="text-sm text-[#4B5B70]">
                  Authenticated access is required for Semantic Scholar queries. Crossref and OpenAlex remain available without signing in.
                </p>
                <Link to="/login" state={{ from: '/literature' }}>
                  <Button variant="primary" size="sm">
                    Sign in
                  </Button>
                </Link>
              </Card>
            )
          ) : (
          <>

          {/* Error Banner with Retry */}
          {searchError ? (
            <div className="space-y-2">
              <ErrorBanner message={searchError} onDismiss={() => setSearchError(null)} />
              <div className="flex justify-end">
                <Button variant="secondary" size="sm" onClick={() => executeSearch(page)}>
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy.retry}
                </Button>
              </div>
            </div>
          ) : null}

          {/* Results Area */}
          {searching ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 w-full rounded-lg" />
              ))}
            </div>
          ) : results ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#64748B]">
                <p>
                  Showing{' '}
                  <span className="font-mono tabular-nums font-medium text-[#10253F]">
                    {results.items.length}
                  </span>{' '}
                  of{' '}
                  <span className="font-mono tabular-nums font-medium text-[#10253F]">
                    {results.total.toLocaleString()}
                  </span>{' '}
                  records from{' '}
                  <span className="font-medium text-[#10253F]">
                    {results.source === 'openalex' ? 'OpenAlex' : 'Crossref'}
                  </span>
                </p>
                <p className="font-mono tabular-nums">Page {results.page}</p>
              </div>

              {results.notes ? (
                <p className="text-xs text-[#4B5B70] bg-white border border-[#DCE3EC] rounded-md px-3.5 py-2.5">
                  {results.notes}
                </p>
              ) : null}

              {results.items.length === 0 ? (
                <EmptyState
                  icon={<Search className="w-5 h-5" aria-hidden="true" />}
                  title={copy.noResults}
                  description="Try broader keywords, switch between Crossref and OpenAlex, or adjust your active filters."
                />
              ) : (
                <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
                  {results.items.map((article) => {
                    const savedMatch = findSavedMatch(article);
                    const safeUrl = isSafeHttpUrl(article.url) ? article.url : null;
                    const doiUrl = article.doi
                      ? `https://doi.org/${encodeURIComponent(article.doi)}`
                      : null;

                    return (
                      <article key={article.externalId} className="p-5 space-y-2.5">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 space-y-1 flex-1">
                            <h2 className="text-base font-semibold text-[#10253F] leading-snug">
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailArticle(article);
                                  setDetailSaved(savedMatch);
                                }}
                                className="text-start hover:text-[#244C75] hover:underline underline-offset-2 cursor-pointer"
                              >
                                {article.title}
                              </button>
                            </h2>
                            <p className="text-xs text-[#4B5B70]">
                              <span>
                                {article.authors.length > 0
                                  ? article.authors.slice(0, 6).join(', ') +
                                    (article.authors.length > 6 ? ' et al.' : '')
                                  : 'Authors not listed'}
                              </span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {article.year ?? 'Year n/a'}
                              </span>
                              {article.journal ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{article.journal}</span>
                                </>
                              ) : null}
                              {article.publisher ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{article.publisher}</span>
                                </>
                              ) : null}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              <span>
                                DOI:{' '}
                                {article.doi ? (
                                  <span className="font-mono text-[#202B3C]">{article.doi}</span>
                                ) : (
                                  'Not available'
                                )}
                              </span>
                              {article.publicationType ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{article.publicationType}</span>
                                </>
                              ) : null}
                              {article.isOpenAccess === true ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span className="font-medium text-[#118282]">Open Access</span>
                                </>
                              ) : null}
                              {typeof article.citationCount === 'number' ? (
                                <>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {article.citationCount} citations
                                  </span>
                                </>
                              ) : null}
                            </p>
                          </div>
                        </div>

                        {article.abstract ? (
                          <p className="text-sm text-[#4B5B70] leading-relaxed line-clamp-3">
                            {article.abstract}
                          </p>
                        ) : (
                          <p className="text-xs italic text-[#64748B]">
                            Abstract not provided by{' '}
                            {article.source === 'openalex' ? 'OpenAlex' : 'Crossref'}.
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => {
                              setDetailArticle(article);
                              setDetailSaved(savedMatch);
                            }}
                            className="text-[#10253F] hover:text-[#244C75] hover:underline underline-offset-2 cursor-pointer"
                          >
                            View details & notes
                          </button>

                          {safeUrl ? (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#244C75] hover:underline underline-offset-2"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              Publication page
                            </a>
                          ) : null}

                          {doiUrl ? (
                            <button
                              type="button"
                              onClick={() => handleResolveDoi(undefined, article.doi!)}
                              className="inline-flex items-center gap-1 text-[#244C75] hover:underline underline-offset-2 cursor-pointer"
                            >
                              <Link2 className="w-3 h-3" aria-hidden="true" />
                              Resolve DOI
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() =>
                              handleSaveArticle(article, {
                                inReadingList: savedMatch?.inReadingList ?? false,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[#118282] hover:underline underline-offset-2 cursor-pointer"
                          >
                            <FolderPlus className="w-3 h-3" aria-hidden="true" />
                            {savedMatch ? 'Saved' : 'Save reference'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleSaveArticle(article, {
                                inReadingList: true,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[#244C75] hover:underline underline-offset-2 cursor-pointer"
                          >
                            <Bookmark className="w-3 h-3" aria-hidden="true" />
                            {savedMatch?.inReadingList ? 'In reading list' : 'Reading list'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyCitation(article)}
                            className="inline-flex items-center gap-1 text-[#4B5B70] hover:text-[#10253F] hover:underline underline-offset-2 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            Copy {defaultStyle.toUpperCase()}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickExport(article, 'bibtex')}
                            className="inline-flex items-center gap-1 text-[#4B5B70] hover:text-[#10253F] hover:underline underline-offset-2 cursor-pointer"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            .bib
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickExport(article, 'ris')}
                            className="inline-flex items-center gap-1 text-[#4B5B70] hover:text-[#10253F] hover:underline underline-offset-2 cursor-pointer"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            .ris
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              {(page > 1 || results.hasMore) ? (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1 || searching}
                    onClick={() => executeSearch(page - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    Previous
                  </Button>
                  <span className="font-mono text-xs tabular-nums text-[#64748B]">
                    Page {page}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!results.hasMore || searching}
                    onClick={() => executeSearch(page + 1)}
                  >
                    Next
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState
              icon={<Search className="w-5 h-5" aria-hidden="true" />}
              title="Search Crossref, OpenAlex, or Semantic Scholar"
              description="Enter keywords, an exact title, an author, a journal, a year, or a DOI above to retrieve real scholarly records from live APIs."
            />
          )}
          </>
          )}
        </div>
      ) : !firebaseUser ? (
        <Card padding="lg" surface="white" className="space-y-3 max-w-lg">
          <h2 className="text-base font-semibold text-[#10253F]">
            Sign in to access your saved library
          </h2>
          <p className="text-sm text-[#4B5B70]">
            Your saved references, reading list, notes, and project associations are stored privately in PostgreSQL.
          </p>
          <Link to="/login" state={{ from: '/literature' }}>
            <Button variant="primary" size="sm">
              Sign in
            </Button>
          </Link>
        </Card>
      ) : loadingLibrary ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-lg" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      ) : displayedLibrary.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-5 h-5" aria-hidden="true" />}
          title={activeTab === 'reading_list' ? 'Reading list is empty' : 'No saved references yet'}
          description="Search Crossref or OpenAlex in the Discover tab to save real scholarly records, add notes, and associate them with your research projects."
          action={
            <Button variant="primary" size="sm" onClick={() => setActiveTab('discover')}>
              Go to Discover
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
          {displayedLibrary.map((item) => (
            <article key={item.id} className="p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailArticle(null);
                      setDetailSaved(item);
                    }}
                    className="text-start text-base font-semibold text-[#10253F] hover:text-[#244C75] hover:underline underline-offset-2 cursor-pointer"
                  >
                    {item.title}
                  </button>
                  <p className="text-xs text-[#64748B]">
                    {item.authors || 'Authors not listed'}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.year ?? 'Year n/a'}</span>
                    {item.journal ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{item.journal}</span>
                      </>
                    ) : null}
                    {item.projectTitle && item.projectId ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <Link
                          to={`/projects/${item.projectId}`}
                          className="font-medium text-[#244C75] hover:underline"
                        >
                          {item.projectTitle}
                        </Link>
                      </>
                    ) : null}
                  </p>
                  {item.notes ? (
                    <p className="text-xs text-[#4B5B70] bg-[#F5F7FA] rounded px-3 py-2">
                      {item.notes}
                    </p>
                  ) : null}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeletingItem(item)}
                  className="text-[#B91C1C] hover:bg-[#FEF2F2] shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setDetailArticle(null);
                    setDetailSaved(item);
                  }}
                  className="text-[#10253F] hover:underline cursor-pointer"
                >
                  Notes & project link
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSavedItem(item, { inReadingList: !item.inReadingList })
                  }
                  className="text-[#244C75] hover:underline cursor-pointer"
                >
                  {item.inReadingList ? 'Remove from reading list' : 'Add to reading list'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyCitation(item)}
                  className="text-[#4B5B70] hover:text-[#10253F] hover:underline cursor-pointer"
                >
                  Copy {defaultStyle.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickExport(item, 'bibtex')}
                  className="text-[#4B5B70] hover:text-[#10253F] hover:underline cursor-pointer"
                >
                  Export .bib
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickExport(item, 'ris')}
                  className="text-[#4B5B70] hover:text-[#10253F] hover:underline cursor-pointer"
                >
                  Export .ris
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ArticleDetailModal
        open={detailArticle !== null || detailSaved !== null}
        article={detailArticle}
        savedItem={detailSaved}
        isAuthenticated={Boolean(firebaseUser)}
        projects={projects}
        defaultCitationStyle={defaultStyle}
        onClose={() => {
          setDetailArticle(null);
          setDetailSaved(null);
        }}
        onSave={async (options) => {
          if (detailArticle) {
            await handleSaveArticle(detailArticle, options);
          } else if (detailSaved) {
            await handleUpdateSavedItem(detailSaved, options);
          }
        }}
        onCopySuccess={(msg) => showToast(msg, 'success')}
        onRequireAuth={requireAuthPrompt}
      />

      <ConfirmDialog
        open={deletingItem !== null}
        title="Remove saved reference?"
        description="This removes the article from your personal literature library. Copies already added inside project reference lists remain intact."
        confirmLabel="Remove"
        variant="danger"
        loading={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleteBusy) setDeletingItem(null);
        }}
      />
    </div>
  );
}
