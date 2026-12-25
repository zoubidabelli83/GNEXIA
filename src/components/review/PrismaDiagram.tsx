import { ArrowDown, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { PrismaStats } from '../../utils/prismaCalculator.ts';

interface PrismaDiagramProps {
  stats: PrismaStats;
}

export function PrismaDiagram({ stats }: PrismaDiagramProps) {
  const allBalanced =
    stats.checks.identificationBalances &&
    stats.checks.screeningBalances &&
    stats.checks.outcomeBalances;

  const dbEntries = Object.entries(stats.byDatabase);
  const exclusionReasons = Object.entries(stats.fullTextExclusionReasons);

  return (
    <div className="space-y-6">
      {/* Verification strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DCE3EC] bg-white px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          {allBalanced ? (
            <CheckCircle2 className="w-4 h-4 text-[#0E7474] shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
          )}
          <span className="text-[#10253F] font-medium">
            {allBalanced
              ? 'All PRISMA counts reconcile exactly with recorded screening rows.'
              : 'Check pending records: count reconciliation warning detected.'}
          </span>
        </div>
        <span className="text-[#64748B] font-mono tabular-nums">
          n = {stats.identifiedTotal} recorded · {stats.awaitingDecision} awaiting decision
        </span>
      </div>

      {/* PRISMA Flow Grid */}
      <div className="space-y-4">
        {/* IDENTIFICATION */}
        <div className="grid gap-4 md:grid-cols-[120px_1fr_auto_1fr] items-center">
          <div className="text-xs font-semibold text-[#244C75]">Identification</div>
          <div className="rounded-lg border border-[#244C75]/35 bg-white p-4">
            <p className="text-xs text-[#64748B]">Records identified from databases &amp; sources</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.identifiedTotal}
            </p>
            {dbEntries.length > 0 ? (
              <ul className="mt-2 space-y-0.5 text-[11px] text-[#475569]">
                {dbEntries.map(([db, cnt]) => (
                  <li key={db} className="flex justify-between gap-2">
                    <span className="truncate">{db}</span>
                    <span className="font-mono tabular-nums">{cnt}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-[#64748B]">No records imported yet.</p>
            )}
          </div>
          <ArrowRight className="hidden md:block w-5 h-5 text-[#64748B]" aria-hidden="true" />
          <div className="rounded-lg border border-[#DCE3EC] bg-[#F5F7FA] p-4">
            <p className="text-xs text-[#64748B]">Records removed before screening</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.duplicatesRemoved}
            </p>
            <p className="text-[11px] text-[#475569] mt-1">Duplicate records identified</p>
          </div>
        </div>

        <div className="grid md:grid-cols-[120px_1fr_auto_1fr]">
          <div />
          <div className="flex justify-center">
            <ArrowDown className="w-5 h-5 text-[#64748B]" aria-hidden="true" />
          </div>
        </div>

        {/* SCREENING */}
        <div className="grid gap-4 md:grid-cols-[120px_1fr_auto_1fr] items-center">
          <div className="text-xs font-semibold text-[#244C75]">Screening</div>
          <div className="rounded-lg border border-[#244C75]/35 bg-white p-4">
            <p className="text-xs text-[#64748B]">Records screened (title &amp; abstract)</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.recordsScreened}
            </p>
            <p className="text-[11px] text-[#475569] mt-1 font-mono tabular-nums">
              {stats.titlePending + stats.titleMaybe} at title · {stats.abstractScreened} reached
              abstract
            </p>
          </div>
          <ArrowRight className="hidden md:block w-5 h-5 text-[#64748B]" aria-hidden="true" />
          <div className="rounded-lg border border-[#DCE3EC] bg-[#F5F7FA] p-4">
            <p className="text-xs text-[#64748B]">Records excluded at screening</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.recordsExcludedAtScreening}
            </p>
            <p className="text-[11px] text-[#475569] mt-1 font-mono tabular-nums">
              {stats.titleExcluded} at title · {stats.abstractExcluded} at abstract
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-[120px_1fr_auto_1fr]">
          <div />
          <div className="flex justify-center">
            <ArrowDown className="w-5 h-5 text-[#64748B]" aria-hidden="true" />
          </div>
        </div>

        {/* ELIGIBILITY */}
        <div className="grid gap-4 md:grid-cols-[120px_1fr_auto_1fr] items-center">
          <div className="text-xs font-semibold text-[#244C75]">Eligibility</div>
          <div className="rounded-lg border border-[#244C75]/35 bg-white p-4">
            <p className="text-xs text-[#64748B]">Reports assessed for full-text eligibility</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.fullTextAssessed}
            </p>
            <p className="text-[11px] text-[#475569] mt-1 font-mono tabular-nums">
              {stats.fullTextPending + stats.fullTextMaybe} pending / maybe
            </p>
          </div>
          <ArrowRight className="hidden md:block w-5 h-5 text-[#64748B]" aria-hidden="true" />
          <div className="rounded-lg border border-[#DCE3EC] bg-[#F5F7FA] p-4">
            <p className="text-xs text-[#64748B]">Reports excluded at full text</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.fullTextExcluded}
            </p>
            {exclusionReasons.length > 0 ? (
              <ul className="mt-2 space-y-0.5 text-[11px] text-[#475569]">
                {exclusionReasons.map(([reason, count]) => (
                  <li key={reason} className="flex justify-between gap-2">
                    <span className="truncate">{reason}</span>
                    <span className="font-mono tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-[#64748B] mt-1">No full-text exclusions recorded.</p>
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-[120px_1fr_auto_1fr]">
          <div />
          <div className="flex justify-center">
            <ArrowDown className="w-5 h-5 text-[#64748B]" aria-hidden="true" />
          </div>
        </div>

        {/* INCLUDED */}
        <div className="grid gap-4 md:grid-cols-[120px_1fr_auto_1fr] items-center">
          <div className="text-xs font-semibold text-[#0E7474]">Included</div>
          <div className="rounded-lg border border-[#18A6A6] bg-[#E6F6F6]/60 p-4">
            <p className="text-xs text-[#0E7474] font-medium">Studies included in review</p>
            <p className="text-3xl font-bold font-mono tabular-nums text-[#10253F] mt-1">
              {stats.studiesIncluded}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
