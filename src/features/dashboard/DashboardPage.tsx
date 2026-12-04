import { useMemo } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, CircleCheck, FlaskConical, Plus, Receipt, Send, Target } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useQuickActions } from '@/app/QuickActions';
import { useMarkPaid } from '@/features/expenses/hooks';
import { PageHeader, stagger } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Display';
import { ErrorState } from '@/components/feedback/States';
import { useFormat, useHouseholdContext } from '@/hooks/useHousehold';
import { useCashPosition } from '@/hooks/useCashPosition';
import { obligationState } from '@/lib/finance/ledger';
import { useDashboard } from './hooks';
import { SummaryCards, SummaryCardsSkeleton } from './SummaryCards';
import { CashflowChart } from './CashflowChart';
import { ActivityCard, InsightCard, PendingTransfersCard, QuickActionStrip, UpcomingObligationsCard } from './Panels';
import { buildPlanningInsight } from './insight';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const fmt = useFormat();
  const { data: ctx } = useHouseholdContext();
  const dashboard = useDashboard(fmt.thisMonth);
  const cash = useCashPosition();
  const navigate = useNavigate();
  const { openRemittance, openExpense, openGoal } = useQuickActions();
  const markPaid = useMarkPaid();

  const insight = useMemo(() => {
    if (!cash.ready) return null;
    return buildPlanningInsight(cash.inputsFor(30), cash.remittances, { money: (m) => fmt.base(m), date: (d) => fmt.date(d, 'day') });
  }, [cash, fmt]);

  const alerts = useMemo(() => {
    if (!dashboard.data) return [];
    const list: { id: string; tone: 'negative' | 'caution' | 'info'; text: string }[] = [];
    const overdue = dashboard.data.upcoming.filter((e) => obligationState(e, fmt.today) === 'overdue');
    if (overdue.length) list.push({ id: 'overdue', tone: 'negative', text: `${overdue.length} overdue: ${overdue.map((e) => e.title).join(', ')}` });
    const delayed = dashboard.data.pendingTransfers.filter((r) => r.status === 'delayed');
    if (delayed.length) list.push({ id: 'delayed', tone: 'caution', text: `${delayed.length} delayed transfer${delayed.length > 1 ? 's' : ''} — not counted as cash yet` });
    return list;
  }, [dashboard.data, fmt.today]);

  const firstName = ctx?.user.displayName.split(' ')[0];

  return (
    <>
      <PageHeader
        title={firstName ? `${greeting()}, ${firstName}` : 'Overview'}
        description="Your household’s money position: what has arrived, what is still expected, and what is due next."
        meta={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-fg-muted">
            <CalendarDays className="size-3.5" aria-hidden />
            {fmt.date(fmt.today, 'long')} · figures in {fmt.currency}
          </span>
        }
      />

      {dashboard.isError ? (
        <Card>
          <ErrorState message="The dashboard summary could not be loaded." onRetry={() => dashboard.refetch()} />
        </Card>
      ) : !dashboard.data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-5">
          <SummaryCards data={dashboard.data} />
          <QuickActionStrip
            actions={[
              { id: 'transfer', label: 'Add transfer', description: 'Received or expected money', icon: <Send />, onSelect: () => openRemittance() },
              { id: 'expense', label: 'Add expense', description: 'A bill or purchase', icon: <Receipt />, onSelect: () => openExpense() },
              { id: 'goal', label: 'Create goal', description: 'Target, date, monthly amount', icon: <Target />, onSelect: () => openGoal() },
              { id: 'sim', label: 'Open simulator', description: 'Test a late or smaller transfer', icon: <FlaskConical />, onSelect: () => navigate('/simulator') },
            ]}
          />
          <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <motion.div variants={stagger.item} className="xl:col-span-8">
              <CashflowChart data={dashboard.data.cashflow} />
            </motion.div>
            <motion.div variants={stagger.item} className="xl:col-span-4">
              {insight ? (
                <InsightCard
                  insight={insight}
                  alerts={alerts}
                  action={
                    <ButtonLink
                      to={insight.transferId ? `/simulator?transfer=${insight.transferId}` : '/simulator'}
                      variant="soft"
                      size="sm"
                      className="w-full"
                      leftIcon={<FlaskConical className="size-4" />}
                    >
                      Test this in the simulator
                    </ButtonLink>
                  }
                />
              ) : (
                <Card className="h-full p-6">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="mt-4 h-16 w-full" />
                </Card>
              )}
            </motion.div>
            <motion.div variants={stagger.item} className="xl:col-span-7">
              <UpcomingObligationsCard
                items={dashboard.data.upcoming}
                action={<ButtonLink to="/expenses" variant="ghost" size="xs" rightIcon={<ArrowRight className="size-3.5" />}>View all</ButtonLink>}
                renderRowAction={(e) => (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Mark ${e.title} as paid`}
                    title="Mark as paid today"
                    loading={markPaid.isPending && markPaid.variables?.expense.id === e.id}
                    onClick={() => markPaid.mutate({ expense: e, date: fmt.today })}
                  >
                    <CircleCheck className="size-4" />
                  </Button>
                )}
              />
            </motion.div>
            <motion.div variants={stagger.item} className="xl:col-span-5">
              <PendingTransfersCard
                items={dashboard.data.pendingTransfers}
                action={
                  <Button size="xs" variant="ghost" leftIcon={<Plus className="size-3.5" />} onClick={() => openRemittance()}>
                    Add
                  </Button>
                }
              />
            </motion.div>
            <motion.div variants={stagger.item} className="xl:col-span-12">
              <ActivityCard
                items={dashboard.data.recent}
                action={<ButtonLink to="/remittances" variant="ghost" size="xs" rightIcon={<ArrowRight className="size-3.5" />}>View all</ButtonLink>}
                onSelect={(a) => navigate(a.kind === 'remittance' ? `/remittances?view=${a.refId}` : '/expenses')}
              />
            </motion.div>
          </motion.div>
        </div>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
      <SummaryCardsSkeleton />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="h-80 p-6 xl:col-span-8">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-6 h-56 w-full" />
        </Card>
        <Card className="h-80 p-6 xl:col-span-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-4 h-24 w-full" />
        </Card>
      </div>
    </div>
  );
}
