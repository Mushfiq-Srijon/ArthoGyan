import { motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, CalendarClock, History, Lightbulb, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ActivityItem } from '@/types/api';
import type { Expense, Remittance } from '@/types/domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Badge, TrustLabel } from '@/components/ui/Badge';
import { CategoryIcon } from '@/components/domain/CategoryIcon';
import { ObligationBadge, RemittanceStatusBadge } from '@/components/domain/StatusBadges';
import { EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import { obligationState } from '@/lib/finance/ledger';
import { relativeDay } from '@/lib/format';
import { CountryTag } from '@/components/domain/CountryTag';
import { cn } from '@/lib/cn';
import type { PlanningInsight } from './insight';

const listItem = {
  hidden: { opacity: 0, x: -6 },
  show: (i: number) => ({ opacity: 1, x: 0, transition: { delay: 0.04 * i, duration: 0.3 } }),
};

export function UpcomingObligationsCard({ items, action, renderRowAction }: { items: Expense[]; action?: ReactNode; renderRowAction?: (e: Expense) => ReactNode }) {
  const { money, date, today } = useFormat();
  return (
    <Card className="flex h-full flex-col">
      <CardHeader icon={<CalendarClock />} title="Upcoming obligations" description="Unpaid items due in the next 3 weeks, including anything overdue" action={action} />
      <CardBody className="flex-1 pt-3">
        {items.length === 0 ? (
          <EmptyState compact icon={<CalendarClock />} title="Nothing due soon" description="All obligations in the next three weeks are paid." />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((e, i) => {
              const state = obligationState(e, today);
              return (
                <motion.li key={e.id} custom={i} variants={listItem} initial="hidden" animate="show" className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <CategoryIcon category={e.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">{e.title}</p>
                    <p className="text-xs text-fg-subtle">
                      Due {date(e.dueDate)} · <span className={cn(state === 'overdue' && 'font-medium text-negative')}>{relativeDay(e.dueDate, today)}</span>
                      {e.isRecurring && ' · Recurring'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="tabular text-sm font-semibold text-fg">{money(e.amount)}</span>
                    <ObligationBadge state={state} />
                  </div>
                  {renderRowAction?.(e)}
                </motion.li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

export function PendingTransfersCard({ items, action }: { items: Remittance[]; action?: ReactNode }) {
  const { money, date, today } = useFormat();
  return (
    <Card className="flex h-full flex-col">
      <CardHeader icon={<Send />} title="Expected transfers" description="Not yet received — kept out of available cash" action={action} />
      <CardBody className="flex-1 pt-3">
        {items.length === 0 ? (
          <EmptyState compact icon={<Send />} title="No pending transfers" description="Add an expected transfer to plan around it." />
        ) : (
          <ul className="space-y-3">
            {items.map((r, i) => {
              return (
                <motion.li
                  key={r.id}
                  custom={i}
                  variants={listItem}
                  initial="hidden"
                  animate="show"
                  className={cn('rounded-[14px] border p-3.5', r.status === 'delayed' ? 'border-caution/30 bg-caution-soft/60' : 'border-line bg-surface-2/50')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                        <CountryTag code={r.sendingCountry} />
                        <span className="truncate">{r.senderLabel}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-fg-muted">
                        Est. {date(r.expectedDate)} · {relativeDay(r.expectedDate, today)}
                        {r.originalExpectedDate && r.status === 'delayed' && <> · was {date(r.originalExpectedDate, 'day')}</>}
                      </p>
                    </div>
                    <RemittanceStatusBadge status={r.status} />
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-fg-subtle">Sending</p>
                      <p className="tabular text-sm font-medium text-fg">{money(r.sent)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-fg-subtle">Est. to receive</p>
                      <p className="tabular text-sm font-semibold text-fg">{r.received ? money(r.received) : '—'}</p>
                    </div>
                  </div>
                  {r.rateSource === 'sample' && <TrustLabel className="mt-2.5">Illustrative rate</TrustLabel>}
                </motion.li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

export function ActivityCard({ items, action, onSelect }: { items: ActivityItem[]; action?: ReactNode; onSelect?: (a: ActivityItem) => void }) {
  const { money, date } = useFormat();
  return (
    <Card className="flex h-full flex-col">
      <CardHeader icon={<History />} title="Recent activity" description="Latest received transfers and paid expenses" action={action} />
      <CardBody className="flex-1 pt-3">
        {items.length === 0 ? (
          <EmptyState compact icon={<History />} title="No activity yet" />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((a, i) => {
              const Wrapper = onSelect ? 'button' : 'div';
              return (
                <motion.li key={a.id} custom={i} variants={listItem} initial="hidden" animate="show">
                  <Wrapper
                    {...(onSelect ? { type: 'button' as const, onClick: () => onSelect(a) } : {})}
                    className={cn('flex w-full items-center gap-3 py-3 text-left', onSelect && '-mx-2 rounded-xl px-2 transition-colors hover:bg-surface-2')}
                  >
                    <span
                      className={cn('grid size-9 shrink-0 place-items-center rounded-[11px]', a.direction === 'in' ? 'bg-positive-soft text-positive' : 'bg-surface-3 text-fg-muted')}
                      aria-hidden
                    >
                      {a.direction === 'in' ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-fg">{a.title}</span>
                      <span className="block text-xs text-fg-subtle">
                        {date(a.date)} · {a.subtitle}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={cn('tabular block text-sm font-semibold', a.direction === 'in' ? 'text-positive' : 'text-fg')}>
                        {a.direction === 'in' ? '+' : '−'}
                        {money(a.amount)}
                      </span>
                      <span className="block text-[11px] text-fg-subtle">{a.status}</span>
                    </span>
                  </Wrapper>
                </motion.li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

export interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon: ReactNode;
  onSelect: () => void;
}

/** Dashboard quick actions (blueprint §4.1): add transfer, add expense, create goal, open simulator. */
export function QuickActionStrip({ actions }: { actions: QuickAction[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Quick actions">
      {actions.map((a, i) => (
        <motion.li key={a.id} custom={i} variants={listItem} initial="hidden" animate="show">
          <motion.button
            type="button"
            onClick={a.onSelect}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="group flex h-full w-full items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-left shadow-xs transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-sm"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-fg [&>svg]:size-[18px]" aria-hidden>
              {a.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-fg">{a.label}</span>
              <span className="hidden truncate text-xs text-fg-subtle sm:block">{a.description}</span>
            </span>
          </motion.button>
        </motion.li>
      ))}
    </ul>
  );
}

export function InsightCard({ insight, alerts, action }: { insight: PlanningInsight; alerts: { id: string; tone: 'negative' | 'caution' | 'info'; text: string }[]; action?: ReactNode }) {
  const tones = {
    positive: 'from-positive-soft text-positive',
    caution: 'from-caution-soft text-caution',
    info: 'from-info-soft text-info',
  };
  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <div className={cn('pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent opacity-80', tones[insight.tone].split(' ')[0])} aria-hidden />
      <CardHeader
        className="relative"
        icon={<Lightbulb />}
        title="Planning insight"
        description={<TrustLabel>Rule-based · calculated by ArthoGyan, not AI</TrustLabel>}
      />
      <CardBody className="relative flex flex-1 flex-col pt-4">
        <p className={cn('font-display text-[17px] font-semibold leading-6', tones[insight.tone].split(' ')[1])}>{insight.headline}</p>
        <div className="mt-2 space-y-2 text-[13px] leading-5 text-fg-muted">
          {insight.body.map((b) => (
            <p key={b}>{b}</p>
          ))}
        </div>
        {alerts.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {alerts.map((a) => (
              <li key={a.id}>
                <Badge tone={a.tone} className="h-auto whitespace-normal py-1 leading-4">
                  {a.text}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        {action && <div className="mt-auto pt-5">{action}</div>}
      </CardBody>
    </Card>
  );
}
