import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Link2,
  X,
} from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Textarea } from '../ui/Input.tsx';
import {
  downloadTextFile,
  formatBibtex,
  formatCitation,
  formatRis,
  toCitableRecord,
} from '../../utils/citations.ts';
import type {
  CitationStyle,
  ResearchProject,
  SavedLiteratureItem,
  ScholarlyArticle,
} from '../../types/index.ts';

const CITATION_STYLES: Array<{ value: CitationStyle; label: string }> = [
  { value: 'apa', label: 'APA 7th' },
  { value: 'ieee', label: 'IEEE' },
  { value: 'chicago', label: 'Chicago' },
  { value: 'mla', label: 'MLA' },
  { value: 'harvard', label: 'Harvard' },
  { value: 'vancouver', label: 'Vancouver' },
];

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface ArticleDetailModalProps {
  open: boolean;
  article: ScholarlyArticle | null;
  savedItem: SavedLiteratureItem | null;
  isAuthenticated: boolean;
  projects: ResearchProject[];
  defaultCitationStyle?: CitationStyle;
  onClose: () => void;
  onSave: (options: {
    inReadingList?: boolean;
    notes?: string | null;
    projectId?: number | null;
  }) => Promise<void>;
  onCopySuccess: (msg: string) => void;
  onRequireAuth: () => void;
}

export function ArticleDetailModal({
  open,
  article,
  savedItem,
  isAuthenticated,
  projects,
  defaultCitationStyle = 'apa',
  onClose,
  onSave,
  onCopySuccess,
  onRequireAuth,
}: ArticleDetailModalProps) {
  const [style, setStyle] = useState<CitationStyle>(defaultCitationStyle);
  const [notes, setNotes] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setStyle(defaultCitationStyle);
  }, [defaultCitationStyle]);

  useEffect(() => {
    if (open) {
      setNotes(savedItem?.notes ?? '');
      setSelectedProjectId(savedItem?.projectId ? String(savedItem.projectId) : '');
      setCopied(false);
    }
  }, [open, savedItem]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  const citable = useMemo(() => {
    const record = article ?? savedItem;
    return record ? toCitableRecord(record) : null;
  }, [article, savedItem]);

  const citationText = useMemo(() => {
    if (!citable) return '';
    return formatCitation(citable, style);
  }, [citable, style]);

  if (!open || (!article && !savedItem)) return null;

  const title = article?.title ?? savedItem!.title;
  const authors = article
    ? article.authors
    : savedItem!.authors
      ? savedItem!.authors.split(',').map((a) => a.trim()).filter(Boolean)
      : [];
  const year = article?.year ?? savedItem?.year ?? null;
  const publicationDate = article?.publicationDate ?? savedItem?.publicationDate ?? null;
  const journal = article?.journal ?? savedItem?.journal ?? null;
  const publisher = article?.publisher ?? savedItem?.publisher ?? null;
  const volume = article?.volume ?? savedItem?.volume ?? null;
  const issue = article?.issue ?? savedItem?.issue ?? null;
  const pages = article?.pages ?? savedItem?.pages ?? null;
  const doi = article?.doi ?? savedItem?.doi ?? null;
  const url = article?.url ?? savedItem?.url ?? null;
  const abstract = article?.abstract ?? savedItem?.abstract ?? null;
  const publicationType = article?.publicationType ?? savedItem?.publicationType ?? null;
  const discipline = article?.discipline ?? savedItem?.discipline ?? null;
  const isOpenAccess = article?.isOpenAccess ?? savedItem?.isOpenAccess ?? null;
  const openAccessStatus = article?.openAccessStatus ?? savedItem?.openAccessStatus ?? null;
  const openAccessUrl = article?.openAccessUrl ?? savedItem?.openAccessUrl ?? null;
  const citationCount = article?.citationCount ?? savedItem?.citationCount ?? null;
  const source = article?.source ?? savedItem!.source;

  const safeUrl = isSafeHttpUrl(url) ? url : null;
  const safeOaUrl = isSafeHttpUrl(openAccessUrl) ? openAccessUrl : null;
  const doiUrl = doi ? `https://doi.org/${encodeURIComponent(doi)}` : null;

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citationText);
      setCopied(true);
      onCopySuccess(`Copied ${style.toUpperCase()} citation.`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopySuccess('Unable to access clipboard. Select and copy manually.');
    }
  };

  const handleExport = (format: 'bibtex' | 'ris') => {
    if (!citable) return;
    const baseName = (doi ?? title).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'reference';
    if (format === 'bibtex') {
      downloadTextFile(`${baseName}.bib`, formatBibtex(citable), 'application/x-bibtex');
      onCopySuccess('Exported BibTeX file (.bib).');
    } else {
      downloadTextFile(`${baseName}.ris`, formatRis(citable), 'application/x-research-info-systems');
      onCopySuccess('Exported RIS file (.ris).');
    }
  };

  const handlePersist = async (inReadingList?: boolean) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    try {
      await onSave({
        inReadingList: inReadingList ?? savedItem?.inReadingList ?? false,
        notes: notes.trim() || null,
        projectId: selectedProjectId ? Number(selectedProjectId) : null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1C30]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-detail-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-lg border border-[#DCE3EC] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DCE3EC] shrink-0">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-[#244C75]">
              Source: {source === 'openalex' ? 'OpenAlex' : source === 'crossref' ? 'Crossref' : 'DOI Resolver'}
              {publicationType ? ` · ${publicationType}` : ''}
            </p>
            <h2
              id="article-detail-title"
              className="text-lg font-semibold text-[#10253F] leading-snug"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close article details"
            className="p-1.5 text-[#64748B] hover:text-[#10253F] rounded-md cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
          {/* Metadata Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm border-b border-[#EDF1F6] pb-5">
            <div>
              <dt className="text-xs text-[#64748B]">Authors</dt>
              <dd className="text-[#10253F] mt-0.5">
                {authors.length > 0 ? authors.join(', ') : 'Not provided by source'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Journal / Venue</dt>
              <dd className="text-[#10253F] mt-0.5">{journal ?? 'Not provided by source'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Publisher</dt>
              <dd className="text-[#10253F] mt-0.5">{publisher ?? 'Not provided by source'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Publication Date</dt>
              <dd className="font-mono tabular-nums text-[#10253F] mt-0.5">
                {publicationDate ?? (year ? String(year) : 'Not provided by source')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">DOI</dt>
              <dd className="font-mono text-xs text-[#10253F] mt-0.5 break-all">
                {doi ?? 'Not available'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Volume / Issue / Pages</dt>
              <dd className="font-mono tabular-nums text-xs text-[#10253F] mt-0.5">
                {volume || issue || pages
                  ? [
                      volume ? `Vol. ${volume}` : null,
                      issue ? `No. ${issue}` : null,
                      pages ? `pp. ${pages}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : 'Not provided by source'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Discipline / Topic</dt>
              <dd className="text-[#10253F] mt-0.5">{discipline ?? 'Not provided by source'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Open Access</dt>
              <dd className="text-[#10253F] mt-0.5">
                {isOpenAccess === true
                  ? `Open access${openAccessStatus ? ` (${openAccessStatus.replace(/_/g, ' ')})` : ''}`
                  : isOpenAccess === false
                    ? 'Closed / subscription'
                    : 'Not reported by source'}
                {typeof citationCount === 'number' ? (
                  <span className="text-[#64748B] font-mono tabular-nums ms-2">
                    · {citationCount} citations
                  </span>
                ) : null}
              </dd>
            </div>
          </dl>

          {/* External Links */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Open publication page
              </a>
            ) : null}
            {doiUrl ? (
              <a
                href={doiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#244C75] hover:text-[#10253F] hover:underline underline-offset-2"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                Resolve DOI
              </a>
            ) : null}
            {safeOaUrl && safeOaUrl !== safeUrl ? (
              <a
                href={safeOaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#18A6A6] hover:text-[#118282] hover:underline underline-offset-2"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                Open-access copy
              </a>
            ) : null}
          </div>

          {/* Abstract */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
              Abstract
            </h3>
            {abstract ? (
              <p className="text-sm text-[#202B3C] leading-relaxed whitespace-pre-wrap">
                {abstract}
              </p>
            ) : (
              <p className="text-sm italic text-[#64748B]">
                No abstract returned by {source === 'openalex' ? 'OpenAlex' : 'Crossref'} for this
                record.
              </p>
            )}
          </section>

          {/* Citation Copy & Export */}
          <section className="space-y-3 rounded-md border border-[#DCE3EC] bg-[#F5F7FA] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
                Formatted Citation
              </h3>
              <select
                aria-label="Citation style"
                value={style}
                onChange={(e) => setStyle(e.target.value as CitationStyle)}
                className="rounded-md border border-[#DCE3EC] bg-white px-2.5 py-1 text-xs text-[#10253F] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]/35"
              >
                {CITATION_STYLES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-[#202B3C] leading-relaxed bg-white border border-[#DCE3EC] rounded p-3 select-all">
              {citationText}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleCopyCitation}>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#18A6A6]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy citation'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleExport('bibtex')}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export BibTeX (.bib)
              </Button>
              <Button variant="ghost" size="sm" onClick={() => handleExport('ris')}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export RIS (.ris)
              </Button>
            </div>
          </section>

          {/* Save to Library, Reading List, Project & Notes */}
          <section className="space-y-3 border-t border-[#EDF1F6] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#244C75]">
              Research Notes & Project Association
            </h3>
            <div className="space-y-1.5">
              <label
                htmlFor="detail-project-select"
                className="text-sm font-medium text-[#10253F]"
              >
                Associate with Research Project (optional)
              </label>
              <select
                id="detail-project-select"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                disabled={!isAuthenticated}
                className="w-full min-h-[40px] rounded-md border border-[#DCE3EC] bg-white px-3 text-sm text-[#202B3C] disabled:bg-[#F5F7FA] disabled:text-[#64748B]"
              >
                <option value="">No project linked (personal library only)</option>
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <Textarea
              label="Notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={!isAuthenticated}
              placeholder={
                isAuthenticated
                  ? 'Capture key findings, methodology notes, or relevance to your literature review...'
                  : 'Sign in to save personal notes and link references to your projects.'
              }
            />
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 border-t border-[#DCE3EC] bg-[#F5F7FA] shrink-0 rounded-b-lg">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            Close
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={saving}
            onClick={() => handlePersist(!(savedItem?.inReadingList ?? false))}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            {savedItem?.inReadingList ? 'Remove from Reading List' : 'Add to Reading List'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={saving}
            onClick={() => handlePersist(savedItem?.inReadingList ?? false)}
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            {saving
              ? 'Saving...'
              : savedItem
                ? 'Update Saved Reference'
                : selectedProjectId
                  ? 'Save & Add to Project'
                  : 'Save Reference'}
          </Button>
        </div>
      </div>
    </div>
  );
}
