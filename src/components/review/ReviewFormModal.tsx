import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Input, Textarea } from '../ui/Input.tsx';
import { Select } from '../ui/Select.tsx';
import {
  REVIEW_STATUS_LABELS,
  REVIEW_STATUS_VALUES,
  REVIEW_TYPE_LABELS,
  REVIEW_TYPE_VALUES,
} from './reviewLabels.ts';
import type {
  LiteratureReview,
  LiteratureReviewType,
  ResearchProject,
  ReviewStatus,
  SupportedLocale,
} from '../../types/index.ts';

export interface ReviewFormValues {
  title: string;
  researchQuestion: string;
  reviewType: LiteratureReviewType;
  status: ReviewStatus;
  discipline: string;
  projectId: number | null;
  scope: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  databases: string[];
  keywords: string;
  searchStrategy: string;
  inclusionCriteria: string;
  exclusionCriteria: string;
}

interface ReviewFormModalProps {
  open: boolean;
  initial?: LiteratureReview | null;
  projects: ResearchProject[];
  locale: SupportedLocale;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: ReviewFormValues) => Promise<void>;
}

export function ReviewFormModal({
  open,
  initial,
  projects,
  locale,
  saving,
  onClose,
  onSubmit,
}: ReviewFormModalProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [researchQuestion, setResearchQuestion] = useState(initial?.researchQuestion ?? '');
  const [reviewType, setReviewType] = useState<LiteratureReviewType>(initial?.reviewType ?? 'systematic');
  const [status, setStatus] = useState<ReviewStatus>(initial?.status ?? 'planning');
  const [discipline, setDiscipline] = useState(initial?.discipline ?? '');
  const [projectId, setProjectId] = useState(initial?.projectId ? String(initial.projectId) : '');
  const [scope, setScope] = useState(initial?.scope ?? '');
  const [dateRangeStart, setDateRangeStart] = useState(initial?.dateRangeStart ?? '');
  const [dateRangeEnd, setDateRangeEnd] = useState(initial?.dateRangeEnd ?? '');
  const [databasesText, setDatabasesText] = useState(initial?.databases.join(', ') ?? 'Crossref, OpenAlex');
  const [keywords, setKeywords] = useState(initial?.keywords ?? '');
  const [searchStrategy, setSearchStrategy] = useState(initial?.searchStrategy ?? '');
  const [inclusionCriteria, setInclusionCriteria] = useState(initial?.inclusionCriteria ?? '');
  const [exclusionCriteria, setExclusionCriteria] = useState(initial?.exclusionCriteria ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || researchQuestion.trim().length < 5 || discipline.trim().length < 2) {
      setError('Please enter a title (3+ chars), research question (5+ chars), and discipline.');
      return;
    }
    setError(null);
    const databases = databasesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await onSubmit({
      title: title.trim(),
      researchQuestion: researchQuestion.trim(),
      reviewType,
      status,
      discipline: discipline.trim(),
      projectId: projectId ? Number(projectId) : null,
      scope: scope.trim(),
      dateRangeStart: dateRangeStart.trim(),
      dateRangeEnd: dateRangeEnd.trim(),
      databases,
      keywords: keywords.trim(),
      searchStrategy: searchStrategy.trim(),
      inclusionCriteria: inclusionCriteria.trim(),
      exclusionCriteria: exclusionCriteria.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1829]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#DCE3EC] bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#DCE3EC] bg-white px-6 py-4">
          <h2 id="review-modal-title" className="text-base font-semibold text-[#10253F]">
            {initial ? 'Edit Literature Review Protocol' : 'Create Literature Review'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#10253F] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error ? (
            <p className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
              {error}
            </p>
          ) : null}

          <Input
            label="Review title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Digital literacy interventions in higher education (2018–2026)"
          />

          <Textarea
            label="Research question"
            required
            rows={2}
            value={researchQuestion}
            onChange={(e) => setResearchQuestion(e.target.value)}
            placeholder="State the primary review question (e.g., PICO / PCC framework)..."
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Review type"
              value={reviewType}
              onChange={(e) => setReviewType(e.target.value as LiteratureReviewType)}
              options={REVIEW_TYPE_VALUES.map((v) => ({
                value: v,
                label: REVIEW_TYPE_LABELS[v][locale],
              }))}
            />
            <Select
              label="Workflow status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ReviewStatus)}
              options={REVIEW_STATUS_VALUES.map((v) => ({
                value: v,
                label: REVIEW_STATUS_LABELS[v][locale],
              }))}
            />
            <Select
              label="Linked project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              options={[
                { value: '', label: 'Unlinked' },
                ...projects.map((p) => ({ value: String(p.id), label: p.title })),
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Discipline"
              required
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              placeholder="e.g., Education, Clinical Medicine, Computer Science"
            />
            <Input
              label="Databases (comma-separated)"
              value={databasesText}
              onChange={(e) => setDatabasesText(e.target.value)}
              placeholder="Crossref, OpenAlex, PubMed, Scopus"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder="e.g., Peer-reviewed empirical studies"
            />
            <Input
              label="Date range start"
              value={dateRangeStart}
              onChange={(e) => setDateRangeStart(e.target.value)}
              placeholder="e.g., 2018-01"
            />
            <Input
              label="Date range end"
              value={dateRangeEnd}
              onChange={(e) => setDateRangeEnd(e.target.value)}
              placeholder="e.g., 2026-12"
            />
          </div>

          <Input
            label="Keywords"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g., digital literacy, blended learning, assessment"
          />

          <Textarea
            label="Primary search strategy"
            rows={2}
            value={searchStrategy}
            onChange={(e) => setSearchStrategy(e.target.value)}
            placeholder='e.g., TITLE:("digital literacy") AND ABSTRACT:(university OR "higher education")'
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Textarea
              label="Inclusion criteria"
              rows={3}
              value={inclusionCriteria}
              onChange={(e) => setInclusionCriteria(e.target.value)}
              placeholder="One criterion per line..."
            />
            <Textarea
              label="Exclusion criteria"
              rows={3}
              value={exclusionCriteria}
              onChange={(e) => setExclusionCriteria(e.target.value)}
              placeholder="One criterion per line..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE3EC]">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Create Review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
