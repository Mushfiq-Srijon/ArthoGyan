import { useMemo } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, FlaskConical, Plus } from 'lucide-react';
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
import { ActivityCard, InsightCard, PendingTransfersCard, UpcomingObligationsCard } from './Panels';
import { GettingStarted, ServicesGrid, TodaySummary } from './DashboardGuide';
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
  const { openRemittance } = useQuickActions();
  const markPaid = useMarkPaid();

  const insight = useMemo(() => {
    if (!cash.ready) return null;
    return buildPlanningInsight(cash.inputsFor(30), cash.remittances, { money: (m) => fmt.base(m), date: (d) => fmt.date(d, 'day') });
  }, [cash, fmt]);

  const alerts = useMemo(() => {
    if (!dashboard.data) return [];
    const list: { id: string; tone: 'negative' | 'caution' | 'info'; text: string }[] = [];
    const overdue = dashboard.data.upcoming.filter((e) => obligationState(e, fmt.today) === 'overdue');
    if (overdue.length) list.push({ id: 'overdue', tone: 'negative', text: `Late: ${overdue.map((e) => e.title).join(', ')}` });
    const delayed = dashboard.data.pendingTransfers.filter((r) => r.status === 'delayed');
    if (delayed.length) list.push({ id: 'delayed', tone: 'caution', text: `${delayed.length} transfer${delayed.length > 1 ? 's are' : ' is'} late — not counted as money available yet` });
    return list;
  }, [dashboard.data, fmt.today]);

  const firstName = ctx?.user.displayName.split(' ')[0];

  return (
    <>
      <PageHeader
        title={firstName ? `${greeting()}, ${firstName}` : 'Dashboard'}
        description="Your family’s money today: what has arrived, what is still coming, and which bills are due next."
        help="dashboard"
        meta={
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[13px] font-medium text-fg-muted">
            <CalendarDays className="size-4" aria-hidden />
            {fmt.date(fmt.today, 'long')} · amounts in taka ({fmt.currency})
          </span>
        }
      />

      {dashboard.isError ? (
        <Card>
          <ErrorState message="Your dashboard could not be loaded. Your data is safe — please try again." onRetry={() => dashboard.refetch()} />
        </Card>
      ) : !dashboard.data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <TodaySummary data={dashboard.data} />
          <GettingStarted />
          <ServicesGrid />
          <SummaryCards data={dashboard.data} />
          <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <motion.div variants={stagger.item} className="xl:col-span-7">
              <UpcomingObligationsCard
                items={dashboard.data.upcoming}
                action={
                  <ButtonLink to="/expenses" variant="ghost" size="sm" rightIcon={<ArrowRight className="size-3.5" />}>
                    All bills
                  </ButtonLink>
                }
                renderRowAction={(e) => (
                  <Button
                    size="sm"
                    variant="soft"
                    aria-label={`Mark ${e.title} as paid today`}
                    title="Mark as paid today"
                    leftIcon={<Check className="size-4" />}
                    loading={markPaid.isPending && markPaid.variables?.expense.id === e.id}
                    onClick={() => markPaid.mutate({ expense: e, date: fmt.today })}
                    className="px-2.5"
                  >
                    <span className="hidden sm:inline">Paid</span>
                  </Button>
                )}
              />
            </motion.div>
            <motion.div variants={stagger.item} className="xl:col-span-5">
              <PendingTransfersCard
                items={dashboard.data.pendingTransfers}
                action={
                  <Button size="sm" variant="ghost" leftIcon={<Plus className="size-3.5" />} onClick={() => openRemittance()}>
                    Add
                  </Button>
                }
              />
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
                      className="w-full"
                      leftIcon={<FlaskConical className="size-4" />}
                    >
                      Check what if the money is late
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
            <motion.div variants={stagger.item} className="xl:col-span-8">
              <CashflowChart data={dashboard.data.cashflow} />
            </motion.div>
            <motion.div variants={stagger.item} className="xl:col-span-12">
              <ActivityCard
                items={dashboard.data.recent}
                action={
                  <ButtonLink to="/remittances" variant="ghost" size="sm" rightIcon={<ArrowRight className="size-3.5" />}>
                    All money received
                  </ButtonLink>
                }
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
      <Skeleton className="h-24 rounded-card" />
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
