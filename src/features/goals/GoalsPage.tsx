import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CircleCheck, Info, PiggyBank, Plus, Target, TrendingUp } from 'lucide-react';
import type { SavingsGoal } from '@/types/domain';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Display';
import { ChipFilter } from '@/components/ui/Segmented';
import { StatGrid, StatTile } from '@/components/ui/StatTile';
import { ConfirmDialog, EmptyState, ErrorState } from '@/components/feedback/States';
import { useQuickActions } from '@/app/QuickActions';
import { useFormat } from '@/hooks/useHousehold';
import { useBudget } from '@/features/budget/hooks';
import { goalProgress } from '@/lib/finance/goals';
import { useArchiveGoal, useDeleteGoal, useGoals, usePatchGoal } from './hooks';
import { GoalCard } from './GoalCard';
import { ContributionDialog } from './ContributionDialog';

type View = 'active' | 'achieved' | 'archived';

export function GoalsPage() {
  const fmt = useFormat();
  const { data, isLoading, isError, refetch } = useGoals();
  const budget = useBudget(fmt.thisMonth);
  const { openGoal } = useQuickActions();
  const archive = useArchiveGoal();
  const del = useDeleteGoal();
  const patch = usePatchGoal();
  const [view, setView] = useState<View>('active');
  const [contributeTo, setContributeTo] = useState<SavingsGoal | null>(null);
  const [toDelete, setToDelete] = useState<SavingsGoal | null>(null);

  const rows = useMemo(() => (data ?? []).map((g) => ({ goal: g, progress: goalProgress(g, fmt.today) })), [data, fmt.today]);
  const groups = useMemo(
    () => ({
      active: rows.filter((r) => r.goal.status === 'active' && r.progress.health !== 'achieved'),
      achieved: rows.filter((r) => r.goal.status === 'active' && r.progress.health === 'achieved'),
      archived: rows.filter((r) => r.goal.status === 'archived'),
    }),
    [rows],
  );

  const stats = useMemo(() => {
    const live = rows.filter((r) => r.goal.status === 'active' && r.goal.target.currency === fmt.currency);
    return {
      saved: live.reduce((s, r) => s + r.goal.current.amountMinor, 0),
      target: live.reduce((s, r) => s + r.goal.target.amountMinor, 0),
      planned: live.filter((r) => r.progress.health !== 'achieved').reduce((s, r) => s + r.goal.plannedContribution.amountMinor, 0),
      needs: live.filter((r) => r.progress.health === 'needs-adjustment' || r.progress.health === 'past-due').length,
    };
  }, [rows, fmt.currency]);

  const budgetSavings = budget.data?.plannedSavings ?? null;
  const shown = groups[view];

  return (
    <>
      <PageHeader
        title="Savings goals"
        description="Save for things that matter. Set a target, a date and how much to save each month — ArthoGyan shows if that is enough. It does not keep your money."
        help="goals"
        actions={
          <Button leftIcon={<Plus className="size-4" />} onClick={() => openGoal()}>
            New goal
          </Button>
        }
      />

      {isError ? (
        <Card>
          <ErrorState message="Savings goals could not be loaded." onRetry={() => refetch()} />
        </Card>
      ) : isLoading ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[84px] rounded-card" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-card" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <StatGrid>
            <StatTile icon={<PiggyBank />} tone="positive" label="Saved across active goals" value={fmt.base(stats.saved)} sub={`of ${fmt.base(stats.target)} in targets`} />
            <StatTile icon={<Target />} tone="primary" label="Still to save" value={fmt.base(Math.max(0, stats.target - stats.saved))} sub={`${groups.active.length} goal${groups.active.length === 1 ? '' : 's'} in progress`} />
            <StatTile
              icon={<TrendingUp />}
              tone="info"
              label="Planned contributions"
              value={`${fmt.base(stats.planned)}/mo`}
              sub={budgetSavings !== null ? `Budget sets aside ${fmt.base(budgetSavings)} in ${fmt.month(fmt.thisMonth)}` : 'No budget saved for this month'}
            />
            <StatTile
              icon={<CircleCheck />}
              tone={stats.needs ? 'caution' : 'positive'}
              label="Plan health"
              value={stats.needs ? `${stats.needs} need${stats.needs === 1 ? 's' : ''} attention` : 'All on track'}
              sub={`${groups.achieved.length} reached · ${groups.archived.length} archived`}
            />
          </StatGrid>

          {budgetSavings !== null && stats.planned > budgetSavings && (
            <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <Info className="size-5 shrink-0 text-info" aria-hidden />
              <p className="flex-1 text-[13px] leading-5 text-fg-muted">
                Goals plan <strong className="tabular text-fg">{fmt.base(stats.planned)}</strong> a month, but this month’s budget sets aside{' '}
                <strong className="tabular text-fg">{fmt.base(budgetSavings)}</strong>. Either raise the savings allocation or stretch a goal’s date — ArthoGyan won’t change either for you.
              </p>
              <ButtonLink to="/budget" variant="secondary" size="sm">
                Review budget
              </ButtonLink>
            </Card>
          )}

          <ChipFilter<View>
            label="Show goals"
            value={view}
            onChange={setView}
            options={[
              { value: 'active', label: 'In progress', count: groups.active.length },
              { value: 'achieved', label: 'Reached', count: groups.achieved.length },
              { value: 'archived', label: 'Archived', count: groups.archived.length },
            ]}
          />

          {shown.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Target />}
                title={view === 'active' ? 'No goals in progress' : view === 'achieved' ? 'No goals reached yet' : 'No archived goals'}
                description={view === 'active' ? 'Create a goal for an emergency fund, school fees or a festival.' : 'Goals appear here as their status changes.'}
                action={
                  view === 'active' ? (
                    <Button leftIcon={<Plus className="size-4" />} onClick={() => openGoal()}>
                      Create a goal
                    </Button>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <motion.ul layout className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {shown.map(({ goal, progress }, i) => (
                  <motion.li
                    key={goal.id}
                    layout
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: i * 0.05 } }}
                    exit={{ opacity: 0, scale: 0.96 }}
                  >
                    <GoalCard
                      goal={goal}
                      progress={progress}
                      applying={patch.isPending}
                      onContribute={() => setContributeTo(goal)}
                      onEdit={() => openGoal(goal)}
                      onArchive={(archived) => archive.mutate({ goal, archived })}
                      onDelete={() => setToDelete(goal)}
                      onApply={(p, message) => patch.mutate({ goal, patch: p, message })}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      )}

      <ContributionDialog goal={contributeTo} onOpenChange={(o) => !o && setContributeTo(null)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this goal?"
        loading={del.isPending}
        description={
          toDelete && (
            <>
              <strong className="text-fg">{toDelete.name}</strong> and its recorded progress ({fmt.money(toDelete.current)}) will be removed. If you only want to hide it, archive it
              instead. This cannot be undone.
            </>
          )
        }
        onConfirm={() => toDelete && del.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })}
      />
    </>
  );
}
