import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Input, Textarea } from '../ui/Input.tsx';
import { Select } from '../ui/Select.tsx';
import {
  EVIDENCE_STRENGTH_LABELS,
  EVIDENCE_STRENGTH_VALUES,
  GAP_CATEGORY_LABELS,
  GAP_CATEGORY_VALUES,
} from './researchLabels.ts';
import type {
  EvidenceStrength,
  GapCategory,
  ResearchGapItem,
  ResearchProject,
  SupportedLocale,
} from '../../types/index.ts';

export interface GapFormValues {
  title: string;
  category: GapCategory;
  projectId: number | null;
  explanation: string;
  supportingEvidence: string;
  relevantReferences: string;
  researchOpportunity: string;
  possibleResearchQuestion: string;
  suggestedDirection: string;
  evidenceStrength: EvidenceStrength;
  evidenceBasis: string;
}

interface GapEditModalProps {
  open: boolean;
  initial?: ResearchGapItem | null;
  projects: ResearchProject[];
  locale: SupportedLocale;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: GapFormValues) => Promise<void>;
}

export function GapEditModal({
  open,
  initial,
  projects,
  locale,
  saving,
  onClose,
  onSubmit,
}: GapEditModalProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<GapCategory>(initial?.category ?? 'underexplored');
  const [projectId, setProjectId] = useState<string>(initial?.projectId ? String(initial.projectId) : '');
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [supportingEvidence, setSupportingEvidence] = useState(initial?.supportingEvidence ?? '');
  const [relevantReferences, setRelevantReferences] = useState(initial?.relevantReferences ?? '');
  const [researchOpportunity, setResearchOpportunity] = useState(initial?.researchOpportunity ?? '');
  const [possibleResearchQuestion, setPossibleResearchQuestion] = useState(
    initial?.possibleResearchQuestion ?? '',
  );
  const [suggestedDirection, setSuggestedDirection] = useState(initial?.suggestedDirection ?? '');
  const [evidenceStrength, setEvidenceStrength] = useState<EvidenceStrength>(
    initial?.evidenceStrength ?? 'limited',
  );
  const [evidenceBasis, setEvidenceBasis] = useState(
    initial?.evidenceBasis ?? 'Researcher-authored entry',
  );
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || explanation.trim().length < 5) {
      setError('Please enter a gap title (3+ chars) and an explanation (5+ chars).');
      return;
    }
    setError(null);
    await onSubmit({
      title: title.trim(),
      category,
      projectId: projectId ? Number(projectId) : null,
      explanation: explanation.trim(),
      supportingEvidence: supportingEvidence.trim(),
      relevantReferences: relevantReferences.trim(),
      researchOpportunity: researchOpportunity.trim(),
      possibleResearchQuestion: possibleResearchQuestion.trim(),
      suggestedDirection: suggestedDirection.trim(),
      evidenceStrength,
      evidenceBasis: evidenceBasis.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1829]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gap-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#DCE3EC] bg-white">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#DCE3EC] bg-white px-6 py-4">
          <h2 id="gap-modal-title" className="text-base font-semibold text-[#10253F]">
            {initial ? 'Edit Research Gap' : 'Add Custom Research Gap'}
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
            label="Gap title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Limited longitudinal evidence among rural secondary schools"
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as GapCategory)}
              options={GAP_CATEGORY_VALUES.map((val) => ({
                value: val,
                label: GAP_CATEGORY_LABELS[val][locale],
              }))}
            />

            <Select
              label="Evidence strength"
              value={evidenceStrength}
              onChange={(e) => setEvidenceStrength(e.target.value as EvidenceStrength)}
              options={EVIDENCE_STRENGTH_VALUES.map((val) => ({
                value: val,
                label: EVIDENCE_STRENGTH_LABELS[val][locale],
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

          <Textarea
            label="Explanation"
            required
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
          />

          <Textarea
            label="Supporting evidence (clearly note verified vs exploratory)"
            rows={2}
            value={supportingEvidence}
            onChange={(e) => setSupportingEvidence(e.target.value)}
          />

          <Input
            label="Relevant references"
            value={relevantReferences}
            onChange={(e) => setRelevantReferences(e.target.value)}
            placeholder="Cite verified titles/DOIs from your library"
          />

          <Textarea
            label="Research opportunity"
            rows={2}
            value={researchOpportunity}
            onChange={(e) => setResearchOpportunity(e.target.value)}
          />

          <Textarea
            label="Possible research question"
            rows={2}
            value={possibleResearchQuestion}
            onChange={(e) => setPossibleResearchQuestion(e.target.value)}
          />

          <Textarea
            label="Suggested research direction"
            rows={2}
            value={suggestedDirection}
            onChange={(e) => setSuggestedDirection(e.target.value)}
          />

          <Input
            label="Evidence basis label"
            value={evidenceBasis}
            onChange={(e) => setEvidenceBasis(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DCE3EC]">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : initial ? 'Save Changes' : 'Save Gap'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
