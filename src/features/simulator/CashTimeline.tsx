import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownLeft, CalendarRange, PiggyBank } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Segmented } from '@/components/ui/Segmented';
import { CategoryIcon } from '@/components/domain/CategoryIcon';
import { EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import type { ScenarioResult, TimelineEntry } from '@/lib/finance/scenario';
import { cn } from '@/lib/cn';

/** Chronological incoming funds and obligations, with the running balance after each. */
export function CashTimeline({ baseline, scenario, isModified }: { baseline: ScenarioResult; scenario: ScenarioResult; isModified: boolean }) {
  const { base, date } = useFormat();
  const [which, setWhich] = useState<'scenario' | 'baseline'>('scenario');
  const r = which === 'scenario' || !isModified ? scenario : baseline;
  const beforeIds = new Set(r.dueBeforeTransfer.map((e) => e.id));

  return (
    <Card>
      <CardHeader
        icon={<CalendarRange />}
        title="Day by day: money in and bills out"
        description="Each line shows what happens on that day and how much money is left after it. Late bills are shown as due today."
        action={
          isModified ? (
            <Segmented
              label="Timeline to show"
              value={which}
              onChange={setWhich}
              options={[
                { value: 'scenario', label: 'What if' },
                { value: 'baseline', label: 'Normal plan' },
              ]}
            />
          ) : null
        }
      />
      {r.events.length === 0 ? (
        <EmptyState compact icon={<CalendarRange />} title="Nothing scheduled in this window" description="No unpaid obligations or pending transfers fall in the selected period." />
      ) : (
        <ol className="relative mt-3 px-5 pb-5 sm:px-6" aria-label={`${which === 'scenario' && isModified ? 'What if' : 'Normal plan'}: day by day`}>
          <span className="absolute bottom-6 left-[38px] top-2 w-px bg-line sm:left-[42px]" aria-hidden />
          {r.events.map((e, i) => (
            <TimelineRow key={e.id} e={e} i={i} beforeTransfer={beforeIds.has(e.id) && r.transferInHorizon} fmtMoney={base} fmtDate={(d) => date(d, 'day')} />
          ))}
          {!r.transferInHorizon && r.targetLabel && (
            <li className="relative flex items-center gap-3 pt-3">
              <span className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full border border-dashed border-line-strong bg-surface text-fg-subtle" aria-hidden>
                <ArrowDownLeft className="size-4" />
              </span>
              <p className="text-[13px] text-fg-muted">
                Transfer from {r.targetLabel} assumed on <strong className="text-fg">{date(r.transferDate)}</strong> — after this window, so not counted here.
              </p>
            </li>
          )}
        </ol>
      )}
    </Card>
  );
}

function TimelineRow({ e, i, beforeTransfer, fmtMoney, fmtDate }: { e: TimelineEntry; i: number; beforeTransfer: boolean; fmtMoney: (n: number) => string; fmtDate: (d: string) => string }) {
  const inflow = e.type === 'inflow';
  const short = e.type === 'obligation' && !e.covered;
  const partialSavings = e.type === 'savings' && !e.covered;
  return (
    <motion.li
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(i, 12) * 0.03, duration: 0.25 }}
      className={cn('relative flex items-center gap-3 rounded-xl py-2.5', e.isTargetTransfer && '-mx-2 bg-primary-soft px-2')}
    >
      <span className="w-12 shrink-0 text-right text-xs font-medium text-fg-subtle tabular">{fmtDate(e.date)}</span>
      <span className="relative z-10">
        {inflow ? (
          <span className="grid size-9 place-items-center rounded-[11px] bg-positive-soft text-positive" aria-hidden>
            <ArrowDownLeft className="size-4" />
          </span>
        ) : e.type === 'savings' ? (
          <span className="grid size-9 place-items-center rounded-[11px] bg-caution-soft text-caution" aria-hidden>
            <PiggyBank className="size-4" />
          </span>
        ) : e.category ? (
          <CategoryIcon category={e.category} size="sm" />
        ) : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium text-fg">{inflow ? `Transfer from ${e.label}` : e.label}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          {e.scheduledDate < e.date && !inflow && <span className="text-[11px] font-medium text-negative">Overdue since {fmtDate(e.scheduledDate)}</span>}
          {e.isTargetTransfer && <Badge tone="primary" className="h-5">The transfer you are testing</Badge>}
          {beforeTransfer && !inflow && <Badge tone="info" className="h-5">Due before the money arrives</Badge>}
          {short && <Badge tone="caution" className="h-5">Short by {fmtMoney(e.amountMinor - e.coveredMinor)}</Badge>}
          {partialSavings && (
            <Badge tone="caution" className="h-5">
              {e.coveredMinor === 0 ? `Postponed · ${fmtMoney(e.amountMinor)} planned` : `Only ${fmtMoney(e.coveredMinor)} of ${fmtMoney(e.amountMinor)}`}
            </Badge>
          )}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className={cn('tabular text-[13px] font-semibold', inflow ? 'text-positive' : 'text-fg')}>
          {inflow ? '+' : '−'}
          {fmtMoney(e.type === 'savings' ? e.coveredMinor : e.amountMinor)}
        </p>
        <p className={cn('tabular text-[11px]', e.balanceAfterMinor < 0 ? 'font-semibold text-negative' : 'text-fg-subtle')}>Bal. {fmtMoney(e.balanceAfterMinor)}</p>
      </div>
    </motion.li>
  );
}
