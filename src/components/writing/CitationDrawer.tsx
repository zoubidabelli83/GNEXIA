import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, Plus, Search, X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Select } from '../ui/Select.tsx';
import { formatCitation, formatInTextCitation, toCitableRecord } from '../../utils/citations.ts';
import { CITATION_STYLE_OPTIONS } from './writingLabels.ts';
import type { CitationStyle, ManagedReference } from '../../types/index.ts';

interface CitationDrawerProps {
  open: boolean;
  references: ManagedReference[];
  citedReferenceIds: number[];
  citationStyle: CitationStyle;
  onChangeStyle: (style: CitationStyle) => void;
  onInsertInText: (ref: ManagedReference, formattedInText: string) => void;
  onInsertBibliography: (refs: ManagedReference[]) => void;
  onClose: () => void;
}

export function CitationDrawer({
  open,
  references,
  citedReferenceIds,
  citationStyle,
  onChangeStyle,
  onInsertInText,
  onInsertBibliography,
  onClose,
}: CitationDrawerProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return references;
    return references.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.authors ?? '').toLowerCase().includes(q) ||
        String(r.year ?? '').includes(q) ||
        (r.doi ?? '').toLowerCase().includes(q),
    );
  }, [references, query]);

  const citedRefs = useMemo(
    () => references.filter((r) => citedReferenceIds.includes(r.id)),
    [references, citedReferenceIds],
  );

  if (!open) return null;

  return (
    <aside className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-[#EDF1F6] pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#10253F] flex items-center gap-1.5">
            <BookMarked className="w-4 h-4 text-[#244C75]" aria-hidden="true" />
            <span>Saved References</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Insert citations strictly from your verified reference library.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-[#64748B] hover:text-[#10253F] rounded cursor-pointer"
          aria-label="Close citation drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <Select
        label="Citation style"
        value={citationStyle}
        onChange={(e) => onChangeStyle(e.target.value as CitationStyle)}
        options={CITATION_STYLE_OPTIONS}
      />

      <div className="relative">
        <Search className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search saved library..."
          className="w-full min-h-[38px] rounded-md border border-[#DCE3EC] bg-white ps-9 pe-3 py-1.5 text-sm text-[#202B3C] focus:outline-none focus:border-[#18A6A6]"
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
        <span className="tabular-nums">{citedRefs.length} cited in document</span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onInsertBibliography(citedRefs.length > 0 ? citedRefs : filtered.slice(0, 20))}
          disabled={references.length === 0}
        >
          {citedRefs.length > 0 ? 'Insert cited bibliography' : 'Insert library bibliography'}
        </Button>
      </div>

      {references.length === 0 ? (
        <div className="rounded-md border border-[#EDF1F6] bg-[#F8FAFC] p-4 text-center space-y-2">
          <p className="text-sm text-[#4B5B70]">No saved references yet.</p>
          <Link
            to="/references"
            className="inline-block text-xs font-medium text-[#18A6A6] hover:underline"
          >
            Add references in Reference Manager
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-[#64748B] py-4 text-center">No matching references.</p>
      ) : (
        <ul className="divide-y divide-[#EDF1F6] max-h-[420px] overflow-y-auto pe-1">
          {filtered.map((ref, idx) => {
            const citable = toCitableRecord(ref);
            const numericIdx = citedReferenceIds.indexOf(ref.id) >= 0
              ? citedReferenceIds.indexOf(ref.id) + 1
              : citedReferenceIds.length + idx + 1;
            const inText = formatInTextCitation(citable, citationStyle, numericIdx);
            const isCited = citedReferenceIds.includes(ref.id);
            return (
              <li key={ref.id} className="py-3 space-y-1.5">
                <p className="text-sm font-medium text-[#10253F] leading-snug">{ref.title}</p>
                <p className="text-xs text-[#64748B]">
                  {ref.authors || 'Authors not listed'}
                  {ref.year ? ` · ${ref.year}` : ''}
                  {isCited ? ' · Cited' : ''}
                </p>
                <p className="text-[11px] text-[#4B5B70] leading-relaxed line-clamp-2">
                  {formatCitation(citable, citationStyle)}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onInsertInText(ref, inText)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#10253F] hover:text-[#18A6A6] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Insert {inText}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
