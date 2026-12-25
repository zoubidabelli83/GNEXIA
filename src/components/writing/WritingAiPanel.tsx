import { useState } from 'react';
import { Check, Copy, Sparkles, X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Select } from '../ui/Select.tsx';
import { Textarea } from '../ui/Input.tsx';
import { ErrorBanner } from '../ui/ErrorBanner.tsx';
import { authenticatedRequest } from '../../lib/apiClient.ts';
import { AI_ACTION_GROUPS, ALL_AI_ACTIONS } from './writingLabels.ts';
import type {
  AcademicDocumentType,
  SupportedLocale,
  WritingAiAction,
  WritingAiResponse,
} from '../../types/index.ts';

interface WritingAiPanelProps {
  open: boolean;
  docType: AcademicDocumentType;
  documentTitle: string;
  documentLanguage: SupportedLocale;
  getSelectedText: () => string;
  getFullPlainText: () => string;
  onApplyInsertBelow: (text: string) => void;
  onApplyReplaceSelection: (text: string) => void;
  onApplyReplaceDocument: (text: string) => void;
  onClose: () => void;
}

export function WritingAiPanel({
  open,
  docType,
  documentTitle,
  documentLanguage,
  getSelectedText,
  getFullPlainText,
  onApplyInsertBelow,
  onApplyReplaceSelection,
  onApplyReplaceDocument,
  onClose,
}: WritingAiPanelProps) {
  const [action, setAction] = useState<WritingAiAction>('improve_style');
  const [scope, setScope] = useState<'selection' | 'document'>('selection');
  const [targetLanguage, setTargetLanguage] = useState<SupportedLocale>(documentLanguage);
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<WritingAiResponse | null>(null);
  const [editableOutput, setEditableOutput] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const activeMeta = ALL_AI_ACTIONS.find((a) => a.value === action);

  const handleRun = async () => {
    const selected = getSelectedText().trim();
    const full = getFullPlainText().trim();
    const textToSend =
      scope === 'selection' && selected
        ? selected
        : action === 'generate_outline'
          ? full || `${documentTitle} (${docType.replace(/_/g, ' ')})`
          : full;

    if (!textToSend || textToSend.length < 3) {
      setError(
        scope === 'selection'
          ? 'Highlight text in the editor or switch scope to "Full document".'
          : 'Add some text to the document before running this action.',
      );
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await authenticatedRequest<{ data: WritingAiResponse }>('/writing/ai-assist', {
        method: 'POST',
        body: JSON.stringify({
          action,
          text: textToSend.slice(0, 19500),
          docType,
          documentTitle,
          sourceLanguage: documentLanguage,
          targetLanguage: action === 'translate' ? targetLanguage : documentLanguage,
          additionalInstructions: instructions.trim() || undefined,
        }),
      });
      setResponse(res.data);
      setEditableOutput(res.data.resultText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI writing assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!editableOutput.trim()) return;
    await navigator.clipboard.writeText(editableOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-[#EDF1F6] pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#10253F] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#18A6A6]" aria-hidden="true" />
            <span>AI Writing Assistant</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Suggestions never overwrite your draft automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[#64748B] hover:text-[#10253F] rounded cursor-pointer"
          aria-label="Close AI panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ai-action-select" className="text-xs font-medium text-[#10253F]">
            Writing task (14 actions)
          </label>
          <select
            id="ai-action-select"
            value={action}
            onChange={(e) => setAction(e.target.value as WritingAiAction)}
            className="w-full min-h-[40px] rounded-md border border-[#DCE3EC] bg-white px-3 py-2 text-sm text-[#202B3C] focus:outline-none focus:border-[#18A6A6]"
          >
            {AI_ACTION_GROUPS.map((group) => (
              <optgroup key={group.groupLabel} label={group.groupLabel}>
                {group.actions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {activeMeta ? (
            <p className="text-xs text-[#64748B]">{activeMeta.hint}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md">
          <button
            type="button"
            onClick={() => setScope('selection')}
            className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer ${
              scope === 'selection' ? 'bg-white text-[#10253F] shadow-sm' : 'text-[#64748B]'
            }`}
          >
            Selection
          </button>
          <button
            type="button"
            onClick={() => setScope('document')}
            className={`flex-1 py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer ${
              scope === 'document' ? 'bg-white text-[#10253F] shadow-sm' : 'text-[#64748B]'
            }`}
          >
            Full document
          </button>
        </div>

        {action === 'translate' ? (
          <Select
            label="Target language"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value as SupportedLocale)}
            options={[
              { value: 'en', label: 'English' },
              { value: 'fr', label: 'French (Français)' },
              { value: 'ar', label: 'Arabic (العربية)' },
            ]}
          />
        ) : null}

        <Textarea
          label="Guidance (optional)"
          rows={2}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="e.g., Keep concise for IEEE audience"
        />

        <Button onClick={handleRun} disabled={loading} className="w-full" size="sm">
          {loading ? 'Processing...' : 'Generate suggestion'}
        </Button>
      </div>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {response ? (
        <div className="space-y-3 pt-3 border-t border-[#EDF1F6]">
          <Textarea
            label="Editable suggestion"
            rows={8}
            value={editableOutput}
            onChange={(e) => setEditableOutput(e.target.value)}
          />

          <p className="text-xs text-[#4B5B70] leading-relaxed">{response.notes}</p>
          <p className="text-[11px] text-[#64748B] leading-relaxed rounded-md border border-[#DCE3EC] bg-[#F8FAFC] p-2.5">
            {response.epistemicNotice}
          </p>

          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onApplyInsertBelow(editableOutput)}
              disabled={!editableOutput.trim()}
            >
              Insert below
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onApplyReplaceSelection(editableOutput)}
              disabled={!editableOutput.trim()}
            >
              Replace selection
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onApplyReplaceDocument(editableOutput)}
              disabled={!editableOutput.trim()}
            >
              Replace all
            </Button>
            <Button size="sm" variant="ghost" onClick={handleCopy} disabled={!editableOutput.trim()}>
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 me-1" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 me-1" />
                  Copy
                </>
              )}
            </Button>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
