import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, CircleCheck, Eye, HandCoins, Target, TriangleAlert } from 'lucide-react';
import { PageHeader, stagger } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { ProgressBar, Skeleton } from '@/components/ui/Display';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState } from '@/components/feedback/States';
import { CategoryIcon } from '@/components/domain/CategoryIcon';
import { RemittanceStatusBadge } from '@/components/domain/StatusBadges';
import { CountryTag } from '@/components/domain/CountryTag';
import { useCashPosition } from '@/hooks/useCashPosition';
import { useFormat } from '@/hooks/useHousehold';
import { useGoals } from '@/features/goals/hooks';
import { isPending } from '@/lib/finance/ledger';
import { baselineAssumption, projectScenario } from '@/lib/finance/scenario';
import { goalProgress } from '@/lib/finance/goals';
import { cn } from '@/lib/cn';

type Delay = '0' | '7' | '14';
type Share = '100' | '90' | '75';

/**
 * Read-only preview of what a family member abroad would see (blueprint §2 user roles).
 * Shows household needs around their next transfer, without individual transaction details.
 */
export function SenderViewPage() {
  const cash = useCashPosition();
  const goals = useGoals();
  const fmt = useFormat();
  const senders = useMemo(() => (cash.ready ? cash.household.household.members.filter((m) => m.role === 'sender') : []), [cash]);
  const [senderName, setSenderName] = useState<string | null>(null);
  const [delay, setDelay] = useState<Delay>('0');
  const [share, setShare] = useState<Share>('100');
  const sender = senders.find((s) => s.name === senderName) ?? senders[0];

  const view = useMemo(() => {
    if (!cash.ready || !sender) return null;
    const next = cash.remittances.filter((r) => isPending(r) && r.senderLabel === sender.name).sort((a, b) => (a.expectedDate < b.expectedDate ? -1 : 1))[0];
    const inputs = cash.inputsFor(30);
    const base = next ? baselineAssumption(next) : null;
    const baseline = projectScenario(inputs, base);
    const scenario = base ? projectScenario(inputs, { ...base, delayDays: Number(delay), sentAmountMinor: Math.round((base.sentAmountMinor * Number(share)) / 100) }) : baseline;
    const needs = scenario.events.filter((e) => e.type !== 'inflow');
    return { next, baseline, scenario, needs, before: needs.filter((e) => next && e.date < scenario.transferDate), after: needs.filter((e) => !next || e.date >= scenario.transferDate) };
  }, [cash, sender, delay, share]);

  const total = view?.needs.reduce((s, e) => s + e.amountMinor, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Family member abroad view"
        description="A preview of what a sender sees: the household’s upcoming needs around their transfer, and how a different amount or date would affect them. No individual transactions or balances history are shown."
        meta={
          <>
            <TrustLabel>Read-only preview</TrustLabel>
            <TrustLabel>Sharing with senders arrives with real accounts</TrustLabel>
          </>
        }
        actions={
          senders.length > 1 ? (
            <Segmented label="Sender" size="md" value={sender?.name ?? ''} onChange={setSenderName} options={senders.map((s) => ({ value: s.name, label: s.name.split(' ')[0] }))} />
          ) : null
        }
      />
      {cash.isError ? (
        <Card>
          <ErrorState message="The household summary could not be loaded." onRetry={() => window.location.reload()} />
        </Card>
      ) : !view || !sender ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : (
        <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <motion.div variants={stagger.item} className="min-w-0 space-y-5">
            <Card className="overflow-hidden">
              <div className="bg-[linear-gradient(140deg,#16337f_0%,#0d2152_70%)] p-5 text-white sm:p-6 dark:bg-[linear-gradient(140deg,#15275a_0%,#0e1a3a_70%)]">
                <p className="flex items-center gap-2 text-[13px] text-white/75">
                  <Eye className="size-4" aria-hidden /> Viewing as {sender.name} · {sender.location}
                </p>
                <p className="mt-3 font-display text-2xl font-bold leading-tight">
                  The household needs {fmt.base(total)} over the next 30 days
                </p>
                <p className="mt-1.5 text-[13px] text-white/70">
                  {view.needs.length} planned payments, including rent, school fees and groceries. {view.next ? 'Your next transfer is shown below.' : 'No transfer from you is expected right now.'}
                </p>
              </div>
              {view.next && (
                <CardBody className="flex flex-wrap items-center justify-between gap-4 pt-5">
                  <div className="flex items-center gap-3">
                    <CountryTag code={view.next.sendingCountry} />
                    <div>
                      <p className="text-sm font-semibold text-fg">Your next transfer · {fmt.money(view.next.sent)}</p>
                      <p className="text-xs text-fg-subtle">
                        Estimated {fmt.date(view.next.expectedDate)} · household receives about {fmt.base(view.baseline.transferNetMinor)}
                      </p>
                    </div>
                  </div>
                  <RemittanceStatusBadge status={view.next.status} />
                </CardBody>
              )}
            </Card>

            <Card>
              <CardHeader icon={<CalendarClock />} title="Household needs around your transfer" description="Grouped by whether they fall before or after the money arrives" />
              <CardBody className="space-y-5 pt-4">
                {view.needs.length === 0 ? (
                  <EmptyState compact icon={<CalendarClock />} title="No planned payments in the next 30 days" />
                ) : (
                  [
                    { key: 'before', title: 'Due before your transfer arrives', items: view.before },
                    { key: 'after', title: view.next ? 'Due after it arrives' : 'Upcoming', items: view.after },
                  ]
                    .filter((g) => g.items.length > 0)
                    .map((g) => (
                      <div key={g.key}>
                        <p className="mb-2 flex items-center justify-between text-xs font-semibold text-fg-muted">
                          {g.title}
                          <span className="tabular">{fmt.base(g.items.reduce((s, e) => s + e.amountMinor, 0))}</span>
                        </p>
                        <ul className="divide-y divide-line rounded-2xl border border-line">
                          {g.items.map((e) => (
                            <li key={e.id} className="flex items-center gap-3 px-3.5 py-2.5">
                              {e.category && <CategoryIcon category={e.category} size="sm" />}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-medium text-fg">{e.label}</span>
                                <span className="block text-xs text-fg-subtle">Due {fmt.date(e.scheduledDate, 'day')}</span>
                              </span>
                              <span className="tabular text-[13px] font-semibold text-fg">{fmt.base(e.amountMinor)}</span>
                              {e.type === 'obligation' &&
                                (e.covered ? (
                                  <CircleCheck className="size-4 shrink-0 text-positive" aria-label="Covered on time" />
                                ) : (
                                  <TriangleAlert className="size-4 shrink-0 text-caution" aria-label="Not covered on time" />
                                ))}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                )}
              </CardBody>
            </Card>
          </motion.div>

          <motion.div variants={stagger.item} className="space-y-5">
            {view.next && (
              <Card>
                <CardHeader icon={<HandCoins />} title="If you send differently" description="A quick what-if — the full simulator is on the planner’s side" />
                <CardBody className="space-y-4 pt-4">
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium text-fg">Timing</p>
                    <Segmented<Delay>
                      fullWidth
                      size="md"
                      label="Transfer timing"
                      value={delay}
                      onChange={setDelay}
                      options={[
                        { value: '0', label: 'On time' },
                        { value: '7', label: '1 week late' },
                        { value: '14', label: '2 weeks late' },
                      ]}
                    />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium text-fg">Amount</p>
                    <Segmented<Share>
                      fullWidth
                      size="md"
                      label="Transfer amount"
                      value={share}
                      onChange={setShare}
                      options={[
                        { value: '100', label: 'Usual' },
                        { value: '90', label: '90%' },
                        { value: '75', label: '75%' },
                      ]}
                    />
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${delay}-${share}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={cn('rounded-2xl border p-4', view.scenario.shortfallMinor > 0 ? 'border-caution/30 bg-caution-soft' : 'border-positive/25 bg-positive-soft')}
                      role="status"
                    >
                      <p className="text-sm font-semibold text-fg">
                        {view.scenario.shortfallMinor > 0
                          ? `${view.scenario.obligationsTotal - view.scenario.obligationsCovered} payment${view.scenario.obligationsTotal - view.scenario.obligationsCovered === 1 ? '' : 's'} could not be made on time`
                          : 'Every planned payment can still be made on time'}
                      </p>
                      <p className="mt-1 text-[13px] leading-5 text-fg-muted">
                        {view.scenario.shortfallMinor > 0
                          ? `The household would be short by up to ${fmt.base(view.scenario.shortfallMinor)} before the money arrives on ${fmt.date(view.scenario.transferDate)}.`
                          : `Arriving ${fmt.date(view.scenario.transferDate)}, the household receives about ${fmt.base(view.scenario.transferNetMinor)}.`}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                  <p className="text-xs leading-5 text-fg-subtle">Hypothetical scenario using an illustrative rate. It is not a prediction of when money will arrive.</p>
                </CardBody>
              </Card>
            )}
            <Card>
              <CardHeader icon={<Target />} title="What the household is saving for" />
              <CardBody className="space-y-4 pt-4">
                {(goals.data ?? [])
                  .filter((g) => g.status === 'active')
                  .map((g) => {
                    const p = goalProgress(g, fmt.today);
                    return (
                      <div key={g.id}>
                        <div className="flex justify-between gap-3 text-[13px]">
                          <span className="font-medium text-fg">{g.name}</span>
                          <span className="tabular text-fg-muted">{Math.round(p.percent)}%</span>
                        </div>
                        <ProgressBar className="mt-1.5" value={p.percentVisual} tone={p.health === 'achieved' ? 'positive' : 'primary'} label={`${g.name}: ${Math.round(p.percent)}%`} size="sm" />
                      </div>
                    );
                  })}
                {goals.data?.filter((g) => g.status === 'active').length === 0 && <p className="text-[13px] text-fg-muted">No active savings goals.</p>}
              </CardBody>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
