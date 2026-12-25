import { useMemo, useState } from 'react';
import { BookOpen, Check, Search } from 'lucide-react';
import type { ManagedReference } from '../../types/index.ts';

interface ReferencePickerProps {
  references: ManagedReference[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  title?: string;
  helperText?: string;
}

export function ReferencePicker({
  references,
  selectedIds,
  onChange,
  title = 'Attach saved references',
  helperText = 'Selected references give Gemini verified metadata from your library instead of relying on general topic context alone.',
}: ReferencePickerProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return references.slice(0, 20);
    return references
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.authors ?? '').toLowerCase().includes(q) ||
          (r.doi ?? '').toLowerCase().includes(q),
      )
      .slice(0, 20);
  }, [references, query]);

  const toggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else if (selectedIds.length < 30) {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="space-y-3 border-t border-[#DCE3EC] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#10253F]">{title}</h3>
          <p className="text-xs text-[#64748B] mt-0.5">{helperText}</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#244C75]">
          {selectedIds.length} selected
        </span>
      </div>

      {references.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-md border border-[#DCE3EC] bg-[#F5F7FA] px-3 py-2.5 text-xs text-[#64748B]">
          <BookOpen className="w-4 h-4 shrink-0 text-[#64748B]" aria-hidden="true" />
          <span>
            No saved references yet. You can still run exploratory analysis, or save papers in
            Literature Discovery / Reference Manager first for grounded output.
          </span>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter your reference library by title, author, or DOI..."
              className="w-full rounded-md border border-[#DCE3EC] bg-white ps-9 pe-3 py-2 text-xs text-[#202B3C] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#18A6A6]"
            />
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-[#E8EDF3] rounded-md border border-[#DCE3EC] bg-white">
            {filtered.length === 0 ? (
              <p className="px-3 py-3 text-xs text-[#64748B]">No matching references found.</p>
            ) : (
              filtered.map((ref) => {
                const isSelected = selectedIds.includes(ref.id);
                return (
                  <button
                    key={ref.id}
                    type="button"
                    onClick={() => toggle(ref.id)}
                    className={`w-full text-start px-3 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#E6F6F6]/60' : 'hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isSelected
                          ? 'border-[#18A6A6] bg-[#18A6A6] text-white'
                          : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {isSelected ? <Check className="w-3 h-3" aria-hidden="true" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-[#10253F] truncate">
                        {ref.title}
                      </span>
                      <span className="block text-[11px] text-[#64748B] truncate mt-0.5">
                        {ref.authors || 'Authors not listed'}
                        {ref.year ? ` · ${ref.year}` : ''}
                        {ref.doi ? ` · ${ref.doi}` : ''}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
