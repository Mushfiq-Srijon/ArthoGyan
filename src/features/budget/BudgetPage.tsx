import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarPlus, ClipboardList, FlaskConical, RotateCcw, Save, TriangleAlert, Wand } from 'lucide-react';
import type { Budget, CurrencyCode, Expense, MonthKey, Remittance } from '@/types/domain';
import { PageHeader, stagger } from '@/components/layout/PageHeader';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Badge, TrustLabel } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Display';
import { MonthStepper } from '@/components/ui/MonthStepper';
import { MoneyField } from '@/components/ui/MoneyInput';
import { EmptyState, ErrorState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import { useRemittances } from '@/features/remittances/hooks';
import { useExpenses } from '@/features/expenses/hooks';
import { allocationOf, summarizeBudget, type BudgetAllocation } from '@/lib/finance/budget';
import { shiftMonth } from '@/lib/dates';
import { minorToInput } from '@/lib/money';
import { cn } from '@/lib/cn';
import { useBudget, useSaveBudget } from './hooks';
import { ALLOCATION_KINDS, actualsFor, parseDraft, planFromRecords, sameAllocation, toDraft, ZERO_PLAN, type AllocationDraft, type AllocationKey } from './allocation';
import { AllocationBar, BudgetLegend, IncomeCoverage, ProjectionCard, SpendBar } from './BudgetPanels';

export function BudgetPage() {
  const fmt = useFormat();
  const [period, setPeriod] = useState<MonthKey>(fmt.thisMonth);
  const budget = useBudget(period);
  const rem = useRemittances();
  const exp = useExpenses();
  const prevBudget = useBudget(shiftMonth(period, -1));

  const loading = budget.isLoading || rem.isLoading || exp.isLoading;
  const error = budget.isError || rem.isError || exp.isError;

  return (
    <>
      <PageHeader
        title="Budget planner"
        description="Plan the month: how much income to expect, and how to split it between essentials, flexible spending and savings. Totals update as you type."
        meta={<TrustLabel>Figures in {fmt.currency} · planning only, no money is moved</TrustLabel>}
        actions={<MonthStepper value={period} onChange={setPeriod} min={shiftMonth(fmt.thisMonth, -11)} max={shiftMonth(fmt.thisMonth, 3)} />}
      />
      {error ? (
        <Card>
          <ErrorState
            message="The budget could not be loaded."
            onRetry={() => {
              budget.refetch();
              rem.refetch();
              exp.refetch();
            }}
          />
        </Card>
      ) : loading || budget.data === undefined ? (
        <BudgetSkeleton />
      ) : (
        <BudgetWorkspace
          key={`${period}:${budget.dataUpdatedAt}`}
          period={period}
          saved={budget.data}
          previous={prevBudget.data ?? null}
          currency={fmt.currency}
          remittances={rem.data!}
          expenses={exp.data!}
        />
      )}
    </>
  );
}

interface WorkspaceProps {
  period: MonthKey;
  saved: Budget | null;
  previous: Budget | null;
  currency: CurrencyCode;
  remittances: Remittance[];
  expenses: Expense[];
}

function BudgetWorkspace({ period, saved, previous, currency, remittances, expenses }: WorkspaceProps) {
  const { base, month, date } = useFormat();
  const save = useSaveBudget();
  const savedPlan = saved ? allocationOf(saved) : null;
  const [draft, setDraft] = useState<AllocationDraft | null>(savedPlan ? toDraft(savedPlan, currency) : null);

  const recorded = useMemo(() => summarizeBudget(period, currency, ZERO_PLAN, remittances, expenses), [period, currency, remittances, expenses]);
  const parsed = useMemo(() => (draft ? parseDraft(draft, currency) : null), [draft, currency]);
  const plan = parsed?.plan ?? ZERO_PLAN;
  const summary = useMemo(() => summarizeBudget(period, currency, plan, remittances, expenses), [period, currency, plan, remittances, expenses]);
  const dirty = Boolean(parsed && (!savedPlan || !sameAllocation(parsed.plan, savedPlan)));

  const start = (p: BudgetAllocation) => setDraft(toDraft(p, currency));
  const set = (key: AllocationKey) => (v: string) => setDraft((d) => (d ? { ...d, [key]: v } : d));

  if (!draft) {
    return (
      <Card>
        <EmptyState
          icon={<ClipboardList />}
          title={`No plan for ${month(period)} yet`}
          description="Start from last month’s allocations, from what is already recorded for this month, or from a blank plan. Nothing is saved until you choose Save plan."
          action={
            <>
              {previous && (
                <Button leftIcon={<CalendarPlus className="size-4" />} onClick={() => start(allocationOf(previous))}>
                  Copy {month(previous.period)}
                </Button>
              )}
              <Button variant="secondary" leftIcon={<Wand className="size-4" />} onClick={() => start(planFromRecords(recorded))}>
                Use recorded figures
              </Button>
              <Button variant="ghost" onClick={() => start(ZERO_PLAN)}>
                Blank plan
              </Button>
            </>
          }
        />
      </Card>
    );
  }

  const overBy = summary.overAllocatedBy;

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <motion.div variants={stagger.item} className="min-w-0">
        <Card>
          <CardHeader
            icon={<ClipboardList />}
            title={`Plan for ${month(period)}`}
            description={saved ? `Last saved ${date(saved.updatedAt.slice(0, 10))}` : 'New plan — not saved yet'}
            action={dirty ? <Badge tone="caution">Unsaved changes</Badge> : saved ? <Badge tone="positive">Saved</Badge> : null}
          />
          <CardBody className="space-y-6">
            <section aria-labelledby="income-h" className="space-y-3">
              <h3 id="income-h" className="text-[13px] font-semibold text-fg">
                Planning income <TrustLabel className="ml-1">Planned</TrustLabel>
              </h3>
              <MoneyField
                label="Income you plan around this month"
                currency={currency}
                value={draft.plannedIncome}
                onChange={set('plannedIncome')}
                hint="Usually the expected transfer(s) plus any local income. Expected money is still not counted as cash until it arrives."
                labelAction={
                  <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => set('plannedIncome')(minorToInput(recorded.projectedIncome, currency))}>
                    Use recorded ({base(recorded.projectedIncome, { compact: true })})
                  </button>
                }
              />
              <IncomeCoverage summary={summary} />
            </section>

            <section aria-labelledby="alloc-h" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="alloc-h" className="text-[13px] font-semibold text-fg">
                  Allocations
                </h3>
                <span className="text-xs text-fg-subtle">
                  Allocated <span className="tabular font-semibold text-fg">{base(summary.allocated)}</span> of {base(plan.plannedIncome)}
                </span>
              </div>
              <AllocationBar plan={plan} />

              <AnimatePresence initial={false}>
                {overBy > 0 && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-3 rounded-2xl border border-caution/30 bg-caution-soft p-3.5">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-caution" aria-hidden />
                      <p className="text-[13px] leading-5 text-fg">
                        Allocations exceed planned income by <strong className="tabular">{base(overBy)}</strong>. ArthoGyan has not changed any values — reduce an allocation or
                        raise planned income if more money is genuinely expected.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <ul className="divide-y divide-line rounded-2xl border border-line">
                {ALLOCATION_KINDS.map((k) => {
                  const a = actualsFor(k.kind, summary);
                  const planned = plan[k.key];
                  const used = a.spent + a.committed;
                  const over = planned > 0 && used > planned;
                  return (
                    <li key={k.key} className="grid gap-4 p-4 md:grid-cols-[minmax(0,240px)_1fr] md:items-start">
                      <MoneyField label={k.label} currency={currency} value={draft[k.key]} onChange={set(k.key)} hint={k.categories} />
                      <div className="md:pt-7">
                        <SpendBar
                          planned={planned}
                          spent={a.spent}
                          committed={a.committed}
                          color={k.color}
                          label={`${k.label}: paid ${base(a.spent)}, still due ${base(a.committed)}, planned ${base(planned)}`}
                        />
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
                          <span>
                            Paid <span className="tabular font-medium text-fg">{base(a.spent)}</span> <span className="text-fg-subtle">(actual)</span>
                          </span>
                          <span>
                            Still due <span className="tabular font-medium text-fg">{base(a.committed)}</span> <span className="text-fg-subtle">(planned)</span>
                          </span>
                          <span className={cn('ml-auto font-medium', over ? 'text-caution' : 'text-fg-muted')}>
                            {planned === 0 ? 'No allocation' : over ? `${base(used - planned)} over allocation` : `${base(planned - used)} left`}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </CardBody>
          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Button variant="ghost" size="sm" leftIcon={<Wand className="size-3.5" />} onClick={() => start(planFromRecords(recorded))}>
              Fill from recorded figures
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="secondary"
                leftIcon={<RotateCcw className="size-4" />}
                disabled={!dirty || save.isPending}
                onClick={() => setDraft(savedPlan ? toDraft(savedPlan, currency) : null)}
              >
                Discard changes
              </Button>
              <Button
                leftIcon={<Save className="size-4" />}
                disabled={!dirty || !parsed?.valid}
                loading={save.isPending}
                onClick={() => parsed?.valid && save.mutate({ period, input: parsed.plan })}
              >
                Save plan
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      <motion.div variants={stagger.item} className="space-y-5">
        <ProjectionCard summary={summary} />
        <Card className="p-5">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-fg">
            <FlaskConical className="size-4 text-primary" aria-hidden /> Worried about timing?
          </p>
          <p className="mt-1.5 text-xs leading-5 text-fg-muted">
            A month can balance on paper and still run short for a few days if a transfer arrives after rent is due. Test a late or smaller transfer in the simulator.
          </p>
          <ButtonLink to="/simulator" variant="soft" size="sm" className="mt-3">
            Open simulator
          </ButtonLink>
        </Card>
        <BudgetLegend />
      </motion.div>
    </motion.div>
  );
}

function BudgetSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]" aria-busy="true" aria-label="Loading budget">
      <Card className="space-y-5 p-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-48 w-full" />
      </Card>
      <Card className="space-y-4 p-6">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-40 w-full" />
      </Card>
    </div>
  );
}
