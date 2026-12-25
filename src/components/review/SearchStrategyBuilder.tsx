import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { Input } from '../ui/Input.tsx';
import { Select } from '../ui/Select.tsx';
import { useToast } from '../ui/Toast.tsx';
import {
  buildBooleanSearchQuery,
  type BooleanOperator,
  type SearchQueryClause,
  type SearchStrategyField,
} from '../../utils/prismaCalculator.ts';
import type { ReviewSearchLog } from '../../types/index.ts';

interface SearchStrategyBuilderProps {
  defaultDatabase: string;
  logs: ReviewSearchLog[];
  saving: boolean;
  onSaveLog: (payload: {
    databaseName: string;
    queryString: string;
    clauses: SearchQueryClause[];
    searchDate: string;
    recordsFound: number;
    notes: string;
  }) => Promise<void>;
  onDeleteLog: (logId: number) => Promise<void>;
}

const FIELDS: Array<{ value: SearchStrategyField; label: string }> = [
  { value: 'ALL', label: 'All fields' },
  { value: 'TITLE', label: 'Title' },
  { value: 'ABSTRACT', label: 'Abstract' },
  { value: 'AUTHOR', label: 'Author' },
  { value: 'KEYWORD', label: 'Keyword' },
  { value: 'JOURNAL', label: 'Journal' },
  { value: 'DOI', label: 'DOI' },
  { value: 'YEAR', label: 'Year' },
];

const OPERATORS: Array<{ value: BooleanOperator; label: string }> = [
  { value: 'AND', label: 'AND' },
  { value: 'OR', label: 'OR' },
  { value: 'NOT', label: 'NOT' },
];

export function SearchStrategyBuilder({
  defaultDatabase,
  logs,
  saving,
  onSaveLog,
  onDeleteLog,
}: SearchStrategyBuilderProps) {
  const { showToast } = useToast();
  const [databaseName, setDatabaseName] = useState(defaultDatabase || 'Crossref');
  const [searchDate, setSearchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recordsFound, setRecordsFound] = useState('0');
  const [notes, setNotes] = useState('');
  const [clauses, setClauses] = useState<SearchQueryClause[]>([
    {
      operator: 'AND',
      field: 'TITLE',
      term: '',
      exactPhrase: true,
      openParen: false,
      closeParen: false,
    },
  ]);

  const built = useMemo(() => buildBooleanSearchQuery(clauses), [clauses]);

  const updateClause = (idx: number, patch: Partial<SearchQueryClause>) => {
    setClauses((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const addClause = () => {
    setClauses((prev) => [
      ...prev,
      {
        operator: 'AND',
        field: 'ABSTRACT',
        term: '',
        exactPhrase: false,
        openParen: false,
        closeParen: false,
      },
    ]);
  };

  const removeClause = (idx: number) => {
    setClauses((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)));
  };

  const handleCopy = async () => {
    if (!built.query) return;
    try {
      await navigator.clipboard.writeText(built.query);
      showToast('Search string copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy automatically. Select the query text manually.', 'error');
    }
  };

  const handleSave = async () => {
    if (!built.query.trim()) {
      showToast('Add at least one search term before saving.', 'error');
      return;
    }
    if (!built.balancedParens) {
      showToast('Balance parentheses before saving this search string.', 'error');
      return;
    }
    await onSaveLog({
      databaseName: databaseName.trim() || 'Crossref',
      queryString: built.query,
      clauses: clauses.filter((c) => c.term.trim().length > 0),
      searchDate,
      recordsFound: Math.max(0, Number(recordsFound) || 0),
      notes: notes.trim(),
    });
    setNotes('');
    setRecordsFound('0');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#DCE3EC] bg-white p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#10253F]">Boolean Search Strategy Builder</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Combine AND, OR, NOT, exact phrases, parentheses, and field qualifiers, then log each
              database run with date and hit count.
            </p>
          </div>
          <Link
            to="/literature"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E7474] hover:text-[#10253F]"
          >
            Open Literature Discovery
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Clauses */}
        <div className="space-y-2.5">
          {clauses.map((clause, idx) => (
            <div
              key={idx}
              className="grid gap-2 sm:grid-cols-12 items-end border-b border-[#E8EDF3] pb-3 sm:border-b-0 sm:pb-0"
            >
              <div className="sm:col-span-2">
                {idx === 0 ? (
                  <Select
                    label="Prefix"
                    value={clause.operator === 'NOT' ? 'NOT' : 'AND'}
                    onChange={(e) =>
                      updateClause(idx, { operator: e.target.value as BooleanOperator })
                    }
                    options={[
                      { value: 'AND', label: '(Start)' },
                      { value: 'NOT', label: 'NOT' },
                    ]}
                  />
                ) : (
                  <Select
                    label="Operator"
                    value={clause.operator}
                    onChange={(e) =>
                      updateClause(idx, { operator: e.target.value as BooleanOperator })
                    }
                    options={OPERATORS}
                  />
                )}
              </div>

              <div className="sm:col-span-2">
                <Select
                  label="Field"
                  value={clause.field}
                  onChange={(e) =>
                    updateClause(idx, { field: e.target.value as SearchStrategyField })
                  }
                  options={FIELDS}
                />
              </div>

              <div className="sm:col-span-4">
                <Input
                  label="Search term"
                  value={clause.term}
                  onChange={(e) => updateClause(idx, { term: e.target.value })}
                  placeholder="e.g., blended learning"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center gap-3 min-h-[42px] text-xs text-[#334155]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={clause.exactPhrase}
                    onChange={(e) => updateClause(idx, { exactPhrase: e.target.checked })}
                  />
                  Phrase
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer font-mono">
                  <input
                    type="checkbox"
                    checked={clause.openParen}
                    onChange={(e) => updateClause(idx, { openParen: e.target.checked })}
                  />
                  (
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer font-mono">
                  <input
                    type="checkbox"
                    checked={clause.closeParen}
                    onChange={(e) => updateClause(idx, { closeParen: e.target.checked })}
                  />
                  )
                </label>
              </div>

              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label="Remove clause"
                  disabled={clauses.length === 1}
                  onClick={() => removeClause(idx)}
                >
                  <Trash2 className="w-4 h-4 text-[#64748B]" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <Button type="button" size="sm" variant="secondary" onClick={addClause}>
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add Condition
        </Button>

        {/* Live query preview */}
        <div className="rounded-md border border-[#DCE3EC] bg-[#F5F7FA] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#10253F]">Generated query string</span>
            <Button type="button" size="sm" variant="secondary" onClick={() => void handleCopy()}>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Copy
            </Button>
          </div>
          <p className="font-mono text-xs text-[#202B3C] break-words">
            {built.query || 'Enter terms above to preview your Boolean search string...'}
          </p>
          {built.warnings.map((w, i) => (
            <p key={i} className="text-xs text-[#B91C1C]">
              {w}
            </p>
          ))}
        </div>

        {/* Save metadata */}
        <div className="grid gap-4 sm:grid-cols-4 pt-3 border-t border-[#DCE3EC]">
          <Input
            label="Database"
            value={databaseName}
            onChange={(e) => setDatabaseName(e.target.value)}
            placeholder="Crossref / OpenAlex / PubMed"
          />
          <Input
            label="Search date"
            type="date"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
          />
          <Input
            label="Records found"
            type="number"
            min={0}
            value={recordsFound}
            onChange={(e) => setRecordsFound(e.target.value)}
          />
          <Input
            label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional filters or limits"
          />
        </div>

        <div className="flex justify-end">
          <Button type="button" disabled={saving || !built.query || !built.balancedParens} onClick={() => void handleSave()}>
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save to Search History'}
          </Button>
        </div>
      </div>

      {/* Saved Search History */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold text-[#10253F]">
          Search History (<span className="font-mono tabular-nums">{logs.length}</span>)
        </h3>
        {logs.length === 0 ? (
          <div className="rounded-lg border border-[#DCE3EC] bg-white p-6 text-center text-xs text-[#64748B]">
            No search runs logged yet. Save your first query above to establish a reproducible audit trail.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE3EC] rounded-lg border border-[#DCE3EC] bg-white">
            {logs.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#10253F]">{log.databaseName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{log.searchDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#244C75]">
                      {log.recordsFound} results
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[#202B3C] break-words">{log.queryString}</p>
                  {log.notes ? <p className="text-xs text-[#64748B]">{log.notes}</p> : null}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="Reload query"
                    onClick={() => {
                      setDatabaseName(log.databaseName);
                      setSearchDate(log.searchDate);
                      setRecordsFound(String(log.recordsFound));
                      setNotes(log.notes ?? '');
                      if (log.clauses.length > 0) setClauses(log.clauses);
                    }}
                  >
                    Reload
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="Delete search log"
                    onClick={() => void onDeleteLog(log.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
