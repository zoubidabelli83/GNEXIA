import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  ExternalLink,
  FileCheck2,
  FilePenLine,
  Loader2,
  Pencil,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext.tsx';
import { authenticatedRequest } from '../lib/apiClient.ts';
import { Button } from '../components/ui/Button.tsx';
import { Select } from '../components/ui/Select.tsx';
import { ErrorBanner } from '../components/ui/ErrorBanner.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import type {
  JournalCandidate,
  JournalMatchResponse,
  ResearchProject,
  SavedJournal,
  WritingDocument,
} from '../types/index.ts';

type FinderTab = 'search' | 'match' | 'saved';

const VERIFICATION_LABEL: Record<string, string> = {
  verified_openalex: 'Verified via OpenAlex',
  user_verified: 'Verified on official website',
  needs_review: 'Needs official verification',
};

const MODEL_LABEL: Record<string, string> = {
  gold_oa: 'Gold Open Access',
  diamond_oa: 'Diamond OA ($0 APC)',
  hybrid: 'Hybrid (verify on site)',
  subscription: 'Subscription / Non-OA',
  unknown: 'Unspecified',
};

export function JournalFinderPage() {
  const { locale, dir } = useI18n();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<FinderTab>('search');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Search filters
  const [journalTitle, setJournalTitle] = useState('');
  const [discipline, setDiscipline] = useState('');
  const [subjectArea, setSubjectArea] = useState('');
  const [keywords, setKeywords] = useState('');
  const [publisher, setPublisher] = useState('');
  const [openAccess, setOpenAccess] = useState<'all' | 'oa' | 'non_oa'>('all');
  const [publicationModel, setPublicationModel] = useState<
    'all' | 'gold_oa' | 'diamond_oa' | 'hybrid' | 'subscription'
  >('all');
  const [indexing, setIndexing] = useState<'all' | 'doaj'>('all');
  const [country, setCountry] = useState('');
  const [authorRequirements, setAuthorRequirements] = useState('');

  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<JournalCandidate[]>([]);
  const [searchTotal, setSearchTotal] = useState<number | null>(null);
  const [searchCheckedAt, setSearchCheckedAt] = useState<string | null>(null);

  // AI Matcher
  const [matchTitle, setMatchTitle] = useState('');
  const [matchAbstract, setMatchAbstract] = useState('');
  const [matchKeywords, setMatchKeywords] = useState('');
  const [matchDiscipline, setMatchDiscipline] = useState('');
  const [matchArticleType, setMatchArticleType] = useState('Research Article');
  const [matchOaPref, setMatchOaPref] = useState<'all' | 'oa' | 'non_oa'>('all');
  const [matching, setMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<JournalMatchResponse | null>(null);

  // Linked Studio docs & projects
  const [studioDocs, setStudioDocs] = useState<WritingDocument[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [savedJournals, setSavedJournals] = useState<SavedJournal[]>([]);
  const [savedSearch, setSavedSearch] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Edit saved journal modal
  const [editingJournal, setEditingJournal] = useState<SavedJournal | null>(null);
  const [editGuidelinesUrl, setEditGuidelinesUrl] = useState('');
  const [editSubmissionUrl, setEditSubmissionUrl] = useState('');
  const [editIndexingInfo, setEditIndexingInfo] = useState('');
  const [editAuthorReq, setEditAuthorReq] = useState('');
  const [editApcUsd, setEditApcUsd] = useState('');
  const [editStatus, setEditStatus] = useState<'verified_openalex' | 'user_verified' | 'needs_review'>(
    'user_verified',
  );
  const [editProjectId, setEditProjectId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SavedJournal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadWorkspaceLinks = useCallback(async () => {
    try {
      const [savedRes, docsRes, projRes] = await Promise.all([
        authenticatedRequest<{ data: SavedJournal[] }>('/journals/saved'),
        authenticatedRequest<{ data: WritingDocument[] }>('/writing/documents'),
        authenticatedRequest<{ data: ResearchProject[] }>('/projects'),
      ]);
      setSavedJournals(savedRes.data ?? []);
      setStudioDocs(docsRes.data ?? []);
      setProjects(projRes.data ?? []);
    } catch {
      // Non-blocking initial load; actions report errors explicitly.
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceLinks();
  }, [loadWorkspaceLinks]);

  const savedOpenAlexIds = useMemo(
    () => new Set(savedJournals.map((j) => j.openalexSourceId).filter(Boolean)),
    [savedJournals],
  );

  const handleSearch = async () => {
    setError(null);
    setNotice(null);
    setSearching(true);
    try {
      const res = await authenticatedRequest<{
        data: { items: JournalCandidate[]; total: number; checkedAt: string };
      }>('/journals/search', {
        method: 'POST',
        body: JSON.stringify({
          title: journalTitle.trim() || undefined,
          discipline: discipline.trim() || undefined,
          subjectArea: subjectArea.trim() || undefined,
          keywords: keywords.trim() || undefined,
          publisher: publisher.trim() || undefined,
          openAccess,
          publicationModel,
          indexing,
          country: country.trim().toUpperCase() || undefined,
          authorRequirements: authorRequirements.trim() || undefined,
          perPage: 15,
        }),
      });
      setSearchResults(res.data.items);
      setSearchTotal(res.data.total);
      setSearchCheckedAt(res.data.checkedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search OpenAlex journal directory.');
    } finally {
      setSearching(false);
    }
  };

  const handleMatch = async () => {
    if (matchTitle.trim().length < 5 || matchAbstract.trim().length < 20 || matchDiscipline.trim().length < 2) {
      setError('Enter a manuscript title, discipline, and at least a short abstract (20+ characters).');
      return;
    }
    setError(null);
    setNotice(null);
    setMatching(true);
    try {
      const res = await authenticatedRequest<{ data: JournalMatchResponse }>('/journals/match', {
        method: 'POST',
        body: JSON.stringify({
          manuscriptTitle: matchTitle.trim(),
          abstract: matchAbstract.trim(),
          keywords: matchKeywords.trim() || undefined,
          discipline: matchDiscipline.trim(),
          articleType: matchArticleType,
          openAccessPreference: matchOaPref,
          locale,
        }),
      });
      setMatchResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run journal matching.');
    } finally {
      setMatching(false);
    }
  };

  const handlePrefillFromStudio = (docIdStr: string) => {
    const doc = studioDocs.find((d) => String(d.id) === docIdStr);
    if (!doc) return;
    setMatchTitle(doc.title);
    setMatchAbstract(doc.contentText.slice(0, 1500));
  };

  const handleSaveCandidate = async (candidate: JournalCandidate, rationale?: string) => {
    setError(null);
    setSavingId(candidate.openalexSourceId);
    try {
      const res = await authenticatedRequest<{ data: SavedJournal }>('/journals/saved', {
        method: 'POST',
        body: JSON.stringify({
          openalexSourceId: candidate.openalexSourceId,
          title: candidate.title,
          publisher: candidate.publisher,
          issn: candidate.issn,
          countryCode: candidate.countryCode,
          websiteUrl: candidate.websiteUrl,
          authorGuidelinesUrl: candidate.authorGuidelinesUrl,
          submissionUrl: candidate.submissionUrl,
          subjectAreas: candidate.subjectAreas,
          openAccessPolicy: candidate.openAccessPolicy,
          isOpenAccess: candidate.isOpenAccess,
          isInDoaj: candidate.isInDoaj,
          publicationModel: candidate.publicationModel,
          indexingInfo: candidate.indexingInfo,
          apcUsd: candidate.apcUsd,
          apcSource: candidate.apcSource,
          matchRationale: rationale ?? null,
          verificationStatus: candidate.verificationStatus,
          lastVerifiedAt: candidate.lastVerifiedAt,
        }),
      });
      setSavedJournals((prev) => [res.data, ...prev]);
      setNotice(`Saved "${candidate.title}" to your journal shortlist.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save journal.');
    } finally {
      setSavingId(null);
    }
  };

  const openEditModal = (journal: SavedJournal) => {
    setEditingJournal(journal);
    setEditGuidelinesUrl(journal.authorGuidelinesUrl ?? '');
    setEditSubmissionUrl(journal.submissionUrl ?? '');
    setEditIndexingInfo(journal.indexingInfo ?? '');
    setEditAuthorReq(journal.authorRequirements ?? '');
    setEditApcUsd(journal.apcUsd !== null && journal.apcUsd !== undefined ? String(journal.apcUsd) : '');
    setEditStatus(journal.verificationStatus);
    setEditProjectId(journal.projectId ? String(journal.projectId) : '');
    setEditNotes(journal.notes ?? '');
  };

  const handleSaveEdit = async () => {
    if (!editingJournal) return;
    setError(null);
    setSavingEdit(true);
    try {
      const parsedApc =
        editApcUsd.trim() !== '' && Number.isFinite(Number(editApcUsd))
          ? Math.max(0, Math.round(Number(editApcUsd)))
          : null;

      const res = await authenticatedRequest<{ data: SavedJournal }>(
        `/journals/saved/${editingJournal.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            authorGuidelinesUrl: editGuidelinesUrl.trim() || null,
            submissionUrl: editSubmissionUrl.trim() || null,
            indexingInfo: editIndexingInfo.trim() || null,
            authorRequirements: editAuthorReq.trim() || null,
            apcUsd: parsedApc,
            apcSource: parsedApc !== null ? 'official_website' : null,
            verificationStatus: editStatus,
            projectId: editProjectId ? Number.parseInt(editProjectId, 10) : null,
            notes: editNotes.trim() || null,
            lastVerifiedAt: new Date().toISOString().slice(0, 10),
          }),
        },
      );
      setSavedJournals((prev) => prev.map((j) => (j.id === res.data.id ? res.data : j)));
      setEditingJournal(null);
      setNotice(`Updated verification details for "${res.data.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update journal record.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await authenticatedRequest(`/journals/saved/${deleteTarget.id}`, { method: 'DELETE' });
      setSavedJournals((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove saved journal.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredSaved = useMemo(() => {
    const q = savedSearch.trim().toLowerCase();
    if (!q) return savedJournals;
    return savedJournals.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        (j.publisher ?? '').toLowerCase().includes(q) ||
        (j.issn ?? '').toLowerCase().includes(q) ||
        (j.indexingInfo ?? '').toLowerCase().includes(q),
    );
  }, [savedJournals, savedSearch]);

  const renderJournalCard = (
    journal: JournalCandidate,
    extra?: { fitSummary?: string; scopeAlignment?: string; verifyBeforeSubmitting?: string },
  ) => {
    const alreadySaved = savedOpenAlexIds.has(journal.openalexSourceId);
    const busy = savingId === journal.openalexSourceId;

    return (
      <article
        key={journal.openalexSourceId}
        className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-semibold text-[#10253F]">{journal.title}</h3>
            <p className="text-xs text-[#475569]">
              <span>{journal.publisher ?? 'Publisher not specified'}</span>
              {journal.issn ? <span className="tabular-nums"> · ISSN {journal.issn}</span> : null}
              {journal.countryCode ? <span> · {journal.countryCode}</span> : null}
            </p>
          </div>
          <span className="text-xs font-medium text-[#0E7C7B] shrink-0">
            {VERIFICATION_LABEL[journal.verificationStatus]} · {journal.lastVerifiedAt}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 border-t border-[#EEF2F6] pt-3 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-[#10253F]">Open-access policy</dt>
            <dd className="text-[#475569]">{journal.openAccessPolicy}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#10253F]">Publication model</dt>
            <dd className="text-[#475569]">{MODEL_LABEL[journal.publicationModel] ?? journal.publicationModel}</dd>
          </div>
          <div>
            <dt className="font-semibold text-[#10253F]">Publication fees (APC)</dt>
            <dd className="text-[#475569] tabular-nums">
              {journal.apcUsd !== null
                ? journal.apcUsd === 0
                  ? '$0 USD (reported by OpenAlex — confirm on official site)'
                  : `$${journal.apcUsd.toLocaleString()} USD (reported by OpenAlex — confirm on official site)`
                : 'Not verified in OpenAlex — check official website'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#10253F]">Indexing information</dt>
            <dd className="text-[#475569]">{journal.indexingInfo}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-semibold text-[#10253F]">Subject areas</dt>
            <dd className="text-[#475569]">
              {journal.subjectAreas.length > 0
                ? journal.subjectAreas.join(' · ')
                : 'Not listed in OpenAlex'}
            </dd>
          </div>
        </dl>

        {extra ? (
          <div className="rounded-md border border-[#18A6A6]/30 bg-[#E6F6F6]/45 p-3.5 space-y-1.5 text-xs leading-relaxed">
            <p className="text-[#10253F]">
              <span className="font-semibold">Why it may match: </span>
              {extra.fitSummary}
            </p>
            <p className="text-[#334155]">
              <span className="font-semibold">Scope alignment: </span>
              {extra.scopeAlignment}
            </p>
            <p className="text-[#475569]">
              <span className="font-semibold">Verify before submitting: </span>
              {extra.verifyBeforeSubmitting}
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {journal.websiteUrl ? (
              <a
                href={journal.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#244C75] hover:underline"
              >
                <span>Official website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span className="text-[#64748B]">Official URL not listed in OpenAlex</span>
            )}
            <a
              href={journal.openalexSourceId}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#475569] hover:text-[#10253F] hover:underline"
            >
              <span>OpenAlex record</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={alreadySaved || busy}
              onClick={() => void handleSaveCandidate(journal, extra?.fitSummary)}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : alreadySaved ? (
                <Check className="h-3.5 w-3.5 text-[#0E7C7B]" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" />
              )}
              <span>{alreadySaved ? 'Saved' : 'Save to shortlist'}</span>
            </Button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div dir={dir} className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#DCE3EC] pb-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl space-y-1.5">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#10253F]">
            Journal Finder
          </h1>
          <p className="text-sm leading-relaxed text-[#475569]">
            Discover real scholarly journals via OpenAlex, evaluate scope alignment with AI-assisted matching, and track verified author guidelines for your manuscripts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/manuscript-checker"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3.5 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <FileCheck2 className="h-4 w-4 text-[#18A6A6]" />
            <span>Manuscript Checker</span>
          </Link>
          <Link
            to="/writing-studio"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCE3EC] bg-white px-3.5 py-1.5 text-sm font-medium text-[#10253F] transition-colors hover:border-[#244C75] hover:text-[#244C75]"
          >
            <FilePenLine className="h-4 w-4 text-[#244C75]" />
            <span>Writing Studio</span>
          </Link>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}
      {notice ? (
        <div className="flex items-center justify-between gap-3 rounded-md border border-[#18A6A6]/35 bg-[#E6F6F6] px-4 py-3 text-sm text-[#10253F]">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[#0E7C7B]" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-medium text-[#475569] hover:text-[#10253F]"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DCE3EC]">
        {(
          [
            { id: 'search', label: 'Search Directory', count: searchResults.length || undefined },
            { id: 'match', label: 'AI Journal Matcher', count: matchResult?.suggestions.length || undefined },
            { id: 'saved', label: 'Saved Shortlist', count: savedJournals.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-[#18A6A6] text-[#10253F]'
                : 'border-transparent text-[#64748B] hover:text-[#10253F]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span className="text-xs tabular-nums text-[#64748B]">({tab.count})</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: SEARCH DIRECTORY ==================== */}
      {activeTab === 'search' ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jf-title" className="text-sm font-medium text-[#10253F]">
                  Journal title
                </label>
                <input
                  id="jf-title"
                  type="text"
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                  placeholder="e.g., PLOS ONE, Lancet"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jf-discipline" className="text-sm font-medium text-[#10253F]">
                  Discipline
                </label>
                <input
                  id="jf-discipline"
                  type="text"
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  placeholder="e.g., Medicine, Computer Science"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jf-subject" className="text-sm font-medium text-[#10253F]">
                  Subject area
                </label>
                <input
                  id="jf-subject"
                  type="text"
                  value={subjectArea}
                  onChange={(e) => setSubjectArea(e.target.value)}
                  placeholder="e.g., Epidemiology, Applied Linguistics"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jf-keywords" className="text-sm font-medium text-[#10253F]">
                  Keywords
                </label>
                <input
                  id="jf-keywords"
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g., climate adaptation, systematic review"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jf-publisher" className="text-sm font-medium text-[#10253F]">
                  Publisher
                </label>
                <input
                  id="jf-publisher"
                  type="text"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="e.g., Elsevier, Springer, Taylor & Francis"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jf-country" className="text-sm font-medium text-[#10253F]">
                  Country code (ISO-2)
                </label>
                <input
                  id="jf-country"
                  type="text"
                  maxLength={2}
                  value={country}
                  onChange={(e) => setCountry(e.target.value.toUpperCase())}
                  placeholder="e.g., GB, US, FR, MA"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] uppercase focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <Select
                label="Open-access availability"
                value={openAccess}
                onChange={(e) => setOpenAccess(e.target.value as 'all' | 'oa' | 'non_oa')}
                options={[
                  { value: 'all', label: 'All journals' },
                  { value: 'oa', label: 'Open Access only' },
                  { value: 'non_oa', label: 'Subscription / Non-OA' },
                ]}
              />
              <Select
                label="Publication model"
                value={publicationModel}
                onChange={(e) =>
                  setPublicationModel(
                    e.target.value as 'all' | 'gold_oa' | 'diamond_oa' | 'hybrid' | 'subscription',
                  )
                }
                options={[
                  { value: 'all', label: 'Any model' },
                  { value: 'gold_oa', label: 'Gold Open Access' },
                  { value: 'diamond_oa', label: 'Diamond OA ($0 APC in OpenAlex)' },
                  { value: 'hybrid', label: 'Hybrid (verify on site)' },
                  { value: 'subscription', label: 'Subscription' },
                ]}
              />
              <Select
                label="Indexing filter"
                value={indexing}
                onChange={(e) => setIndexing(e.target.value as 'all' | 'doaj')}
                options={[
                  { value: 'all', label: 'All indexing statuses' },
                  { value: 'doaj', label: 'Verified in DOAJ (OpenAlex)' },
                ]}
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1 flex flex-col gap-1.5">
                <label htmlFor="jf-req" className="text-sm font-medium text-[#10253F]">
                  Author requirements note (saved for manual verification)
                </label>
                <input
                  id="jf-req"
                  type="text"
                  value={authorRequirements}
                  onChange={(e) => setAuthorRequirements(e.target.value)}
                  placeholder="e.g., APA 7, under 6,000 words, double-blind peer review"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <Button disabled={searching} onClick={() => void handleSearch()}>
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>{searching ? 'Searching…' : 'Search OpenAlex journals'}</span>
              </Button>
            </div>

            <p className="text-xs leading-relaxed text-[#64748B]">
              Results come live from the OpenAlex journal directory. Publication fees, Scopus/Web of Science indexing, author guidelines, and submission portals are never guessed—always confirm directly on each journal’s official website.
            </p>
          </div>

          {searchTotal !== null ? (
            <div className="flex flex-wrap items-center justify-between text-xs text-[#64748B]">
              <span className="tabular-nums">
                Showing {searchResults.length} of {searchTotal.toLocaleString()} matching journal(s) from OpenAlex
              </span>
              {searchCheckedAt ? <span>Checked {searchCheckedAt}</span> : null}
            </div>
          ) : null}

          {searchResults.length > 0 ? (
            <div className="space-y-4">
              {searchResults.map((journal) => renderJournalCard(journal))}
            </div>
          ) : searchTotal === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] p-10 text-center text-sm text-[#64748B]">
              No journals matched those filters in OpenAlex. Try broadening the keywords or removing country/indexing filters.
            </div>
          ) : null}
        </div>
      ) : null}

      {/* ==================== TAB 2: AI JOURNAL MATCHER ==================== */}
      {activeTab === 'match' ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
            {studioDocs.length > 0 ? (
              <div className="max-w-md">
                <Select
                  label="Prefill from Academic Writing Studio (optional)"
                  value=""
                  onChange={(e) => handlePrefillFromStudio(e.target.value)}
                  options={[
                    { value: '', label: 'Select a Writing Studio document…' },
                    ...studioDocs.map((d) => ({ value: String(d.id), label: d.title })),
                  ]}
                />
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label htmlFor="jm-title" className="text-sm font-medium text-[#10253F]">
                  Manuscript title
                </label>
                <input
                  id="jm-title"
                  type="text"
                  value={matchTitle}
                  onChange={(e) => setMatchTitle(e.target.value)}
                  placeholder="Enter your draft manuscript title"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="jm-discipline" className="text-sm font-medium text-[#10253F]">
                  Discipline
                </label>
                <input
                  id="jm-discipline"
                  type="text"
                  value={matchDiscipline}
                  onChange={(e) => setMatchDiscipline(e.target.value)}
                  placeholder="e.g., Environmental Science, Education"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Article type"
                  value={matchArticleType}
                  onChange={(e) => setMatchArticleType(e.target.value)}
                  options={[
                    { value: 'Research Article', label: 'Research Article' },
                    { value: 'Systematic Review', label: 'Systematic Review' },
                    { value: 'Scoping Review', label: 'Scoping Review' },
                    { value: 'Literature Review', label: 'Literature Review' },
                    { value: 'Brief Report', label: 'Brief Report' },
                    { value: 'Case Study', label: 'Case Study' },
                  ]}
                />
                <Select
                  label="Open-access preference"
                  value={matchOaPref}
                  onChange={(e) => setMatchOaPref(e.target.value as 'all' | 'oa' | 'non_oa')}
                  options={[
                    { value: 'all', label: 'No preference' },
                    { value: 'oa', label: 'Open Access only' },
                    { value: 'non_oa', label: 'Subscription / Non-OA' },
                  ]}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label htmlFor="jm-keywords" className="text-sm font-medium text-[#10253F]">
                  Keywords (comma-separated)
                </label>
                <input
                  id="jm-keywords"
                  type="text"
                  value={matchKeywords}
                  onChange={(e) => setMatchKeywords(e.target.value)}
                  placeholder="e.g., machine learning, remote sensing, drought"
                  className="min-h-[42px] rounded-md border border-[#DCE3EC] px-3.5 py-2 text-sm text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label htmlFor="jm-abstract" className="text-sm font-medium text-[#10253F]">
                  Abstract or study summary
                </label>
                <textarea
                  id="jm-abstract"
                  rows={5}
                  value={matchAbstract}
                  onChange={(e) => setMatchAbstract(e.target.value)}
                  placeholder="Paste your abstract or a concise summary of your objectives, methods, and main findings…"
                  className="w-full rounded-md border border-[#DCE3EC] px-3.5 py-2.5 text-sm leading-relaxed text-[#202B3C] focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#64748B]">
                Candidate journals are fetched live from OpenAlex first. Gemini only ranks and explains real retrieved journals—acceptance is never guaranteed.
              </p>
              <Button disabled={matching} onClick={() => void handleMatch()}>
                {matching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>{matching ? 'Matching journals…' : 'Suggest matching journals'}</span>
              </Button>
            </div>
          </div>

          {matchResult ? (
            <div className="space-y-4">
              <div className="rounded-md border border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-xs leading-relaxed text-[#475569]">
                <span className="font-semibold text-[#10253F]">Integrity notice: </span>
                {matchResult.disclaimer}{' '}
                <span className="tabular-nums">
                  (Screened {matchResult.sourceCheckedCount} live OpenAlex journal record(s).)
                </span>
              </div>
              {matchResult.suggestions.map((s) =>
                renderJournalCard(s.journal, {
                  fitSummary: s.fitSummary,
                  scopeAlignment: s.scopeAlignment,
                  verifyBeforeSubmitting: s.verifyBeforeSubmitting,
                }),
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* ==================== TAB 3: SAVED SHORTLIST ==================== */}
      {activeTab === 'saved' ? (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B] start-3" />
              <input
                type="search"
                value={savedSearch}
                onChange={(e) => setSavedSearch(e.target.value)}
                placeholder="Filter saved journals by title, publisher, or ISSN…"
                className="min-h-[42px] w-full rounded-md border border-[#DCE3EC] bg-white py-2 text-sm text-[#202B3C] ps-9 pe-3 focus:border-[#18A6A6] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/30"
              />
            </div>
          </div>

          {filteredSaved.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFD] p-12 text-center">
              <h3 className="font-serif text-lg font-semibold text-[#10253F]">
                No saved journals yet
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B]">
                Save promising journals from the OpenAlex Directory or AI Matcher to track official author guidelines, submission links, and verification notes.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSaved.map((j) => (
                <article
                  key={j.id}
                  className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#10253F]">{j.title}</h3>
                      <p className="text-xs text-[#475569]">
                        {j.publisher ?? 'Publisher not listed'}
                        {j.issn ? <span className="tabular-nums"> · ISSN {j.issn}</span> : null}
                        {j.projectTitle ? <span> · Project: {j.projectTitle}</span> : null}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#0E7C7B]">
                      {VERIFICATION_LABEL[j.verificationStatus]}
                      {j.lastVerifiedAt ? ` · ${j.lastVerifiedAt}` : ''}
                    </span>
                  </div>

                  <dl className="grid grid-cols-1 gap-x-6 gap-y-2 border-t border-[#EEF2F6] pt-3 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-[#10253F]">Indexing</dt>
                      <dd className="text-[#475569]">{j.indexingInfo ?? 'Verify on official site'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#10253F]">Publication fees (APC)</dt>
                      <dd className="text-[#475569] tabular-nums">
                        {j.apcUsd !== null
                          ? `$${j.apcUsd.toLocaleString()} USD (${j.apcSource === 'official_website' ? 'user-verified' : 'OpenAlex'})`
                          : 'Not verified'}
                      </dd>
                    </div>
                    {j.authorRequirements ? (
                      <div className="sm:col-span-2">
                        <dt className="font-semibold text-[#10253F]">Author requirements</dt>
                        <dd className="text-[#475569]">{j.authorRequirements}</dd>
                      </div>
                    ) : null}
                    {j.matchRationale ? (
                      <div className="sm:col-span-2">
                        <dt className="font-semibold text-[#10253F]">Match rationale</dt>
                        <dd className="text-[#475569]">{j.matchRationale}</dd>
                      </div>
                    ) : null}
                  </dl>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4">
                      {j.websiteUrl ? (
                        <a
                          href={j.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#244C75] hover:underline"
                        >
                          <span>Website</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                      {j.authorGuidelinesUrl ? (
                        <a
                          href={j.authorGuidelinesUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#244C75] hover:underline"
                        >
                          <span>Author guidelines</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                      {j.submissionUrl ? (
                        <a
                          href={j.submissionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#244C75] hover:underline"
                        >
                          <span>Submission portal</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/manuscript-checker?journal=${j.id}`)}
                      >
                        <FileCheck2 className="h-3.5 w-3.5" />
                        <span>Check manuscript</span>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openEditModal(j)}>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Verify / Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(j)}
                        aria-label="Remove saved journal"
                      >
                        <Trash2 className="h-4 w-4 text-[#B91C1C]" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Edit / Verify Saved Journal Modal */}
      {editingJournal ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#10253F]/45 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#DCE3EC] bg-white p-6 shadow-xl space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#10253F]">
              Verify details: {editingJournal.title}
            </h2>

            <div className="grid grid-cols-1 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#10253F]">Author guidelines URL</label>
                <input
                  type="url"
                  value={editGuidelinesUrl}
                  onChange={(e) => setEditGuidelinesUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#10253F]">Submission portal URL</label>
                <input
                  type="url"
                  value={editSubmissionUrl}
                  onChange={(e) => setEditSubmissionUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#10253F]">Verified APC (USD)</label>
                  <input
                    type="number"
                    min={0}
                    value={editApcUsd}
                    onChange={(e) => setEditApcUsd(e.target.value)}
                    placeholder="Leave blank if unverified"
                    className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                  />
                </div>
                <Select
                  label="Verification status"
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(
                      e.target.value as 'verified_openalex' | 'user_verified' | 'needs_review',
                    )
                  }
                  options={[
                    { value: 'user_verified', label: 'Verified on official site' },
                    { value: 'verified_openalex', label: 'Verified via OpenAlex' },
                    { value: 'needs_review', label: 'Needs review' },
                  ]}
                />
              </div>
              <Select
                label="Link to research project"
                value={editProjectId}
                onChange={(e) => setEditProjectId(e.target.value)}
                options={[
                  { value: '', label: 'None' },
                  ...projects.map((p) => ({ value: String(p.id), label: p.title })),
                ]}
              />
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#10253F]">Indexing information</label>
                <input
                  type="text"
                  value={editIndexingInfo}
                  onChange={(e) => setEditIndexingInfo(e.target.value)}
                  placeholder="Record only verified indexing databases"
                  className="min-h-[40px] rounded-md border border-[#DCE3EC] px-3 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#10253F]">Author requirements</label>
                <textarea
                  rows={2}
                  value={editAuthorReq}
                  onChange={(e) => setEditAuthorReq(e.target.value)}
                  placeholder="Word limit, citation style, declarations…"
                  className="rounded-md border border-[#DCE3EC] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#10253F]">Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="rounded-md border border-[#DCE3EC] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setEditingJournal(null)}>
                Cancel
              </Button>
              <Button disabled={savingEdit} onClick={() => void handleSaveEdit()}>
                {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Save verification</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove saved journal?"
        description="This removes the journal from your shortlist. Previous manuscript check reports remain saved."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
