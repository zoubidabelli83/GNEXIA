import { useState, type FormEvent } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import type { WritingDocumentVersion } from '../../types/index.ts';

interface VersionHistoryDrawerProps {
  open: boolean;
  versions: WritingDocumentVersion[];
  loading: boolean;
  savingSnapshot: boolean;
  onCreateSnapshot: (label: string) => Promise<void>;
  onRequestRestore: (version: WritingDocumentVersion) => void;
  onClose: () => void;
}

export function VersionHistoryDrawer({
  open,
  versions,
  loading,
  savingSnapshot,
  onCreateSnapshot,
  onRequestRestore,
  onClose,
}: VersionHistoryDrawerProps) {
  const [label, setLabel] = useState('');

  if (!open) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const clean = label.trim() || 'Manual checkpoint';
    await onCreateSnapshot(clean);
    setLabel('');
  };

  return (
    <aside className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-[#EDF1F6] pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#10253F] flex items-center gap-1.5">
            <History className="w-4 h-4 text-[#244C75]" aria-hidden="true" />
            <span>Version History</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Restoring creates a safety backup of your current draft first.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[#64748B] hover:text-[#10253F] rounded cursor-pointer"
          aria-label="Close version history"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-2">
        <Input
          label="Save named snapshot"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g., Ready for supervisor review"
        />
        <Button type="submit" size="sm" variant="secondary" className="w-full" disabled={savingSnapshot}>
          {savingSnapshot ? 'Saving snapshot...' : 'Save snapshot'}
        </Button>
      </form>

      {loading ? (
        <p className="text-xs text-[#64748B] py-4 text-center">Loading versions...</p>
      ) : versions.length === 0 ? (
        <p className="text-xs text-[#64748B] py-4 text-center">No versions recorded yet.</p>
      ) : (
        <ul className="divide-y divide-[#EDF1F6] max-h-[420px] overflow-y-auto pe-1">
          {versions.map((ver) => (
            <li key={ver.id} className="py-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-[#10253F] tabular-nums truncate">
                  v{ver.versionNumber} · {ver.label}
                </p>
              </div>
              <p className="text-xs text-[#64748B] tabular-nums">
                {new Date(ver.createdAt).toLocaleString()} · {ver.wordCount} words
                {ver.isAutosave ? ' · Autosave' : ''}
              </p>
              <button
                type="button"
                onClick={() => onRequestRestore(ver)}
                className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-[#10253F] hover:text-[#18A6A6] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore this version</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
