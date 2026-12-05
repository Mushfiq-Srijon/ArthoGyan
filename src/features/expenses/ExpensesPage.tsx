import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, CircleCheck, CircleExclamationPoint, Ellipsis, Pencil, Plus, Receipt, Repeat, Trash, Wallet } from 'lucide-react';
import type { Expense, ExpenseCategory } from '@/types/domain';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Display';
import { StatGrid, StatTile } from '@/components/ui/StatTile';
import { ChipFilter } from '@/components/ui/Segmented';
import { CompactSelect, SearchInput } from '@/components/ui/Toolbar';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { ConfirmDialog, EmptyState, ErrorState } from '@/components/feedback/States';
import { CategoryIcon } from '@/components/domain/CategoryIcon';
import { ObligationBadge } from '@/components/domain/StatusBadges';
import { useQuickActions } from '@/app/QuickActions';
import { useFormat } from '@/hooks/useHousehold';
import { CATEGORIES, CATEGORY_LIST } from '@/lib/categories';
import { monthKey } from '@/lib/dates';
import { relativeDay } from '@/lib/format';
import { categoryTotals, expenseMonth, isPaid, monthRangeOf, obligationState, paidExpenses, recurringMonthlyCommitment, unpaidObligations } from '@/lib/finance/ledger';
import { useDeleteExpense, useExpenses, useMarkPaid } from './hooks';
import { CategoryBreakdown } from './CategoryBreakdown';
import { RECURRENCE_LABEL } from './schema';

type StatusFilter = 'all' | 'unpaid' | 'overdue' | 'paid';

export function ExpensesPage() {
  const { money, date, base, currency, thisMonth, month, today } = useFormat();
  const { data, isLoading, isError, refetch } = useExpenses();
  const { openExpense } = useQuickActions();
  const del = useDeleteExpense();
  const markPaid = useMarkPaid();
  const [toDelete, setToDelete] = useState<Expense | null>(null);

  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<string>(thisMonth);
  const [category, setCategory] = useState<ExpenseCategory | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [recurringOnly, setRecurringOnly] = useState(false);

  const list = useMemo(() => data ?? [], [data]);
  const months = useMemo(() => [...new Set(list.map(expenseMonth))].sort().reverse(), [list]);

  const inPeriod = useMemo(() => list.filter((e) => period === 'all' || expenseMonth(e) === period), [list, period]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inPeriod
      .filter((e) => category === 'all' || e.category === category)
      .filter((e) => {
        const s = obligationState(e, today);
        if (status === 'paid') return s === 'paid';
        if (status === 'unpaid') return s !== 'paid';
        if (status === 'overdue') return s === 'overdue';
        return true;
      })
      .filter((e) => !recurringOnly || e.isRecurring)
      .filter((e) => !q || [e.title, CATEGORIES[e.category].label, e.note].some((s) => s?.toLowerCase().includes(q)))
      .sort((a, b) => {
        // Unpaid first (earliest due), then paid (most recent first)
        const pa = isPaid(a);
        const pb = isPaid(b);
        if (pa !== pb) return pa ? 1 : -1;
        return pa ? b.paidDate!.localeCompare(a.paidDate!) : a.dueDate.localeCompare(b.dueDate);
      });
  }, [inPeriod, category, status, recurringOnly, search, today]);

  const stats = useMemo(() => {
    const range = monthRangeOf(thisMonth);
    const overdue = list.filter((e) => obligationState(e, today) === 'overdue');
    return {
      paid: paidExpenses(list, range, currency).amountMinor,
      paidCount: list.filter((e) => isPaid(e) && monthKey(e.paidDate!) === thisMonth).length,
      unpaid: unpaidObligations(list, range, currency).amountMinor,
      unpaidCount: list.filter((e) => !isPaid(e) && monthKey(e.dueDate) === thisMonth).length,
      overdueTotal: overdue.reduce((s, e) => s + e.amount.amountMinor, 0),
      overdueCount: overdue.length,
      recurring: recurringMonthlyCommitment(list, currency, thisMonth).amountMinor,
    };
  }, [list, thisMonth, currency, today]);

  const totals = useMemo(() => {
    if (period === 'all') {
      const start = list.reduce((m, e) => (e.dueDate < m ? e.dueDate : m), '9999-12-31');
      const end = list.reduce((m, e) => (e.dueDate > m ? e.dueDate : m), '0000-01-01');
      return categoryTotals(list, { start, end }, currency);
    }
    return categoryTotals(list, monthRangeOf(period), currency);
  }, [list, period, currency]);

  const counts = useMemo(() => {
    const c = { all: inPeriod.length, unpaid: 0, overdue: 0, paid: 0 };
    for (const e of inPeriod) {
      const s = obligationState(e, today);
      if (s === 'paid') c.paid += 1;
      else c.unpaid += 1;
      if (s === 'overdue') c.overdue += 1;
    }
    return c;
  }, [inPeriod, today]);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setStatus('all');
    setRecurringOnly(false);
  };

  return (
    <>
      <PageHeader
        title="Bills & expenses"
        description="Bills already paid and bills still to pay. Only paid bills reduce the money available now."
        help="bills"
        actions={
          <Button size="lg" leftIcon={<Plus className="size-4" />} onClick={() => openExpense()}>
            Add a bill or expense
          </Button>
        }
      />

      {isError ? (
        <Card>
          <ErrorState message="Expenses could not be loaded." onRetry={() => refetch()} />
        </Card>
      ) : (
        <div className="space-y-5">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[84px] rounded-card" />
              ))}
            </div>
          ) : (
            <StatGrid>
              <StatTile icon={<CircleCheck />} tone="positive" label={`Paid · ${month(thisMonth)}`} value={base(stats.paid)} sub={`${stats.paidCount} payment${stats.paidCount === 1 ? '' : 's'} made`} />
              <StatTile icon={<CalendarClock />} tone="info" label="Still to pay this month" value={base(stats.unpaid)} sub={`${stats.unpaidCount} bill${stats.unpaidCount === 1 ? '' : 's'} not paid yet`} />
              <StatTile
                icon={<CircleExclamationPoint />}
                tone={stats.overdueCount ? 'negative' : 'neutral'}
                label="Late bills"
                value={stats.overdueCount ? base(stats.overdueTotal) : 'None'}
                sub={stats.overdueCount ? `${stats.overdueCount} item${stats.overdueCount > 1 ? 's' : ''} past due date` : 'Everything due is paid'}
              />
              <StatTile icon={<Repeat />} tone="primary" label="Regular monthly bills" value={base(stats.recurring)} sub={`Scheduled in ${month(thisMonth)}`} />
            </StatGrid>
          )}

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Card className="min-w-0">
              <CardHeader icon={<Receipt />} title={period === 'all' ? 'All expenses' : month(period)} description="Bills still to pay come first (earliest first), then bills already paid" />
              <div className="mt-4 flex flex-col gap-3 border-b border-line px-4 pb-4 sm:px-5">
                <div className="flex flex-col gap-3 md:flex-row">
                  <SearchInput value={search} onChange={setSearch} placeholder="Search expenses" label="Search expenses" className="md:flex-1" />
                  <div className="grid grid-cols-2 gap-3 md:flex">
                    <CompactSelect
                      label="Filter by month"
                      value={period}
                      onChange={setPeriod}
                      options={[...months.map((m) => ({ value: m, label: month(m) })), { value: 'all', label: 'All months' }]}
                      className="md:w-40"
                    />
                    <CompactSelect<ExpenseCategory | 'all'>
                      label="Filter by category"
                      value={category}
                      onChange={setCategory}
                      options={[{ value: 'all', label: 'All categories' }, ...CATEGORY_LIST.map((c) => ({ value: c.id, label: c.label }))]}
                      className="md:w-44"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <ChipFilter<StatusFilter>
                    label="Filter by payment status"
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: 'all', label: 'All', count: counts.all },
                      { value: 'unpaid', label: 'Unpaid', count: counts.unpaid },
                      { value: 'overdue', label: 'Overdue', count: counts.overdue },
                      { value: 'paid', label: 'Paid', count: counts.paid },
                    ]}
                  />
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-fg-muted">
                    <input type="checkbox" checked={recurringOnly} onChange={(e) => setRecurringOnly(e.target.checked)} className="size-4 accent-[var(--primary)]" />
                    Recurring only
                  </label>
                </div>
              </div>

              {isLoading ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={<Receipt />}
                  title={list.length === 0 ? 'No bills yet' : 'Nothing matches your search'}
                  description={list.length === 0 ? 'Press “Add a bill or expense” to add rent, groceries or a school fee.' : 'Try another month or category, or press “Clear filters”.'}
                  action={
                    list.length === 0 ? (
                      <Button leftIcon={<Plus className="size-4" />} onClick={() => openExpense()}>
                        Add a bill or expense
                      </Button>
                    ) : (
                      <Button variant="secondary" onClick={resetFilters}>
                        Clear filters
                      </Button>
                    )
                  }
                />
              ) : (
                <>
                  <p className="sr-only" aria-live="polite">
                    {filtered.length} expenses shown
                  </p>
                  <ul className="divide-y divide-line">
                    <AnimatePresence initial={false}>
                      {filtered.map((e) => {
                        const state = obligationState(e, today);
                        return (
                          <motion.li
                            key={e.id}
                            layout="position"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, height: 0 }}
                            className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
                          >
                            <CategoryIcon category={e.category} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-fg">{e.title}</p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-fg-subtle">
                                <span>{CATEGORIES[e.category].label}</span>
                                <span aria-hidden>·</span>
                                <span>
                                  {isPaid(e) ? `Paid ${date(e.paidDate!)}` : `Due ${date(e.dueDate)}`}
                                  {!isPaid(e) && <span className={state === 'overdue' ? 'font-medium text-negative' : ''}> ({relativeDay(e.dueDate, today)})</span>}
                                </span>
                                {e.isRecurring && e.recurrence && (
                                  <Badge tone="neutral" icon={<Repeat />} className="h-5">
                                    {RECURRENCE_LABEL[e.recurrence]}
                                  </Badge>
                                )}
                              </p>
                            </div>
                            <div className="hidden sm:block">
                              <ObligationBadge state={state} />
                            </div>
                            <div className="flex w-24 flex-col items-end gap-1 sm:w-28">
                              <span className="tabular text-sm font-semibold text-fg">{money(e.amount)}</span>
                              <span className="sm:hidden">
                                <ObligationBadge state={state} />
                              </span>
                            </div>
                            {!isPaid(e) && (
                              <Button
                                size="xs"
                                variant="soft"
                                className="hidden md:inline-flex"
                                loading={markPaid.isPending && markPaid.variables?.expense.id === e.id}
                                onClick={() => markPaid.mutate({ expense: e, date: today })}
                              >
                                Mark paid
                              </Button>
                            )}
                            <Menu>
                              <MenuTrigger className="grid size-8 place-items-center rounded-lg text-fg-subtle hover:bg-surface-3 hover:text-fg" aria-label={`Actions for ${e.title}`}>
                                <Ellipsis className="size-4" />
                              </MenuTrigger>
                              <MenuContent className="w-48">
                                {!isPaid(e) && (
                                  <MenuItem icon={<CircleCheck />} onSelect={() => markPaid.mutate({ expense: e, date: today })}>
                                    Mark as paid today
                                  </MenuItem>
                                )}
                                <MenuItem icon={<Pencil />} onSelect={() => openExpense(e)}>
                                  Edit
                                </MenuItem>
                                <MenuSeparator />
                                <MenuItem icon={<Trash />} tone="danger" onSelect={() => setToDelete(e)}>
                                  Delete
                                </MenuItem>
                              </MenuContent>
                            </Menu>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-xs text-fg-subtle">
                    <span>
                      Showing {filtered.length} of {inPeriod.length} in {period === 'all' ? 'all months' : month(period)}
                    </span>
                    <span className="tabular font-medium text-fg-muted">
                      Total shown: {base(filtered.reduce((s, e) => s + e.amount.amountMinor, 0))}
                    </span>
                  </div>
                </>
              )}
            </Card>

            <div className="space-y-5">
              <CategoryBreakdown totals={totals} periodLabel={period === 'all' ? 'all months' : month(period)} activeCategory={category} onSelectCategory={setCategory} />
              <Card className="p-5">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-fg">
                  <Wallet className="size-4 text-primary" aria-hidden /> How totals work
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-5 text-fg-muted">
                  <li>• A bill marked paid is taken off the money available now.</li>
                  <li>• Bills not paid yet are only planned — they are used in the Monthly plan and the What-if check.</li>
                  <li>• Every amount is in taka ({currency}).</li>
                </ul>
              </Card>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this bill?"
        loading={del.isPending}
        description={
          toDelete && (
            <>
              <strong className="text-fg">{toDelete.title}</strong> ({money(toDelete.amount)}, {isPaid(toDelete) ? `paid ${date(toDelete.paidDate!)}` : `due ${date(toDelete.dueDate)}`}) will be
              removed and all totals recalculated. This cannot be undone.
            </>
          )
        }
        onConfirm={() => toDelete && del.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
      />
    </>
  );
}
