import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import { Select } from '../ui/Select.tsx';
import {
  ACADEMIC_DOCUMENT_TYPES,
  CITATION_STYLE_OPTIONS,
  DOC_TYPE_LABELS,
  getStarterTemplateHtml,
} from './writingLabels.ts';
import type {
  AcademicDocumentType,
  CitationStyle,
  LiteratureReview,
  ResearchProject,
  SupportedLocale,
} from '../../types/index.ts';

interface DocumentCreateModalProps {
  open: boolean;
  locale: SupportedLocale;
  projects: ResearchProject[];
  reviews: LiteratureReview[];
  defaultCitationStyle?: CitationStyle;
  submitting: boolean;
  onClose: () => void;
  onCreate: (values: {
    title: string;
    docType: AcademicDocumentType;
    projectId: number | null;
    reviewId: number | null;
    citationStyle: CitationStyle;
    language: SupportedLocale;
    contentHtml: string;
  }) => Promise<void>;
}

export function DocumentCreateModal({
  open,
  locale,
  projects,
  reviews,
  defaultCitationStyle = 'apa',
  submitting,
  onClose,
  onCreate,
}: DocumentCreateModalProps) {
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<AcademicDocumentType>('research_article');
  const [projectId, setProjectId] = useState('');
  const [reviewId, setReviewId] = useState('');
  const [citationStyle, setCitationStyle] = useState<CitationStyle>(defaultCitationStyle);
  const [language, setLanguage] = useState<SupportedLocale>(locale);
  const [useTemplate, setUseTemplate] = useState(true);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a document title.');
      return;
    }
    setError(null);
    await onCreate({
      title: cleanTitle,
      docType,
      projectId: projectId ? Number.parseInt(projectId, 10) : null,
      reviewId: reviewId ? Number.parseInt(reviewId, 10) : null,
      citationStyle,
      language,
      contentHtml: useTemplate ? getStarterTemplateHtml(docType) : '<p></p>',
    });
    setTitle('');
    setProjectId('');
    setReviewId('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1C30]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-doc-title"
      onClick={() => !submitting && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-lg border border-[#DCE3EC] bg-white p-6 space-y-5 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="create-doc-title" className="text-lg font-semibold text-[#10253F]">
              New academic document
            </h2>
            <p className="text-sm text-[#4B5B70] mt-0.5">
              Choose a structure and optionally link a project or literature review.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="p-1 text-[#64748B] hover:text-[#10253F] rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <Input
            label="Document title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Effects of Retrieval Practice on Long-Term Retention"
            error={error ?? undefined}
            required
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Document type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as AcademicDocumentType)}
              options={ACADEMIC_DOCUMENT_TYPES.map((type) => ({
                value: type,
                label: DOC_TYPE_LABELS[type][locale],
              }))}
            />
            <Select
              label="Default citation style"
              value={citationStyle}
              onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}
              options={CITATION_STYLE_OPTIONS}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Linked project (optional)"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              options={[
                { value: '', label: 'None' },
                ...projects.map((p) => ({ value: String(p.id), label: p.title })),
              ]}
            />
            <Select
              label="Linked review (optional)"
              value={reviewId}
              onChange={(e) => setReviewId(e.target.value)}
              options={[
                { value: '', label: 'None' },
                ...reviews.map((r) => ({ value: String(r.id), label: r.title })),
              ]}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <Select
              label="Writing language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLocale)}
              options={[
                { value: 'en', label: 'English' },
                { value: 'fr', label: 'Français' },
                { value: 'ar', label: 'العربية (RTL)' },
              ]}
            />
            <label className="flex items-center gap-2.5 min-h-[42px] px-1 text-sm text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={useTemplate}
                onChange={(e) => setUseTemplate(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#10253F]"
              />
              <span>Insert section headings</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EDF1F6]">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create document'}
          </Button>
        </div>
      </form>
    </div>
  );
}
