import { motion } from 'motion/react';
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DashboardSummary } from '@/types/api';
import { AnimatedNumber, Skeleton } from '@/components/ui/Display';
import { Card } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { stagger } from '@/components/layout/PageHeader';
import { useFormat } from '@/hooks/useHousehold';
import { cn } from '@/lib/cn';

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const w = 96;
  const h = 32;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - ((v - min) / (max - min || 1)) * (h - 4) - 2]);
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-24" aria-hidden>
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.1, ease: 'easeOut', delay: 0.2 }}
      />
    </svg>
  );
}

interface MetricProps {
  label: string;
  period: string;
  value: number;
  icon: LucideIcon;
  tone: 'income' | 'expense' | 'savings';
  footer: ReactNode;
  spark?: number[];
}

function Metric({ label, period, value, icon: Icon, tone, footer, spark }: MetricProps) {
  const { base } = useFormat();
  const toneCls = {
    income: 'bg-positive-soft text-positive',
    expense: 'bg-primary-soft text-primary',
    savings: 'bg-caution-soft text-caution',
  }[tone];
  const sparkColor = { income: 'var(--chart-income)', expense: 'var(--chart-expense)', savings: 'var(--caution-strong)' }[tone];
  return (
    <motion.div variants={stagger.item} className="h-full">
      <Card className="group flex h-full flex-col p-5 transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-fg">{label}</p>
            <p className="mt-0.5 text-xs text-fg-subtle">{period}</p>
          </div>
          <span className={cn('grid size-9 place-items-center rounded-[11px] transition-transform group-hover:scale-105', toneCls)} aria-hidden>
            <Icon className="size-[18px]" />
          </span>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <AnimatedNumber value={value} format={(n) => base(n)} className="font-display text-[26px] font-bold leading-none tracking-tight text-fg" />
          {spark && <Sparkline values={spark} color={sparkColor} />}
        </div>
        <div className="mt-3 border-t border-line pt-3 text-xs leading-5 text-fg-muted">{footer}</div>
      </Card>
    </motion.div>
  );
}

export function SummaryCards({ data }: { data: DashboardSummary }) {
  const { base, month, date } = useFormat();
  const monthLabel = month(data.period);
  const incomeSpark = data.cashflow.slice(-6).map((p) => p.income);
  const expenseSpark = data.cashflow.slice(-6).map((p) => p.expenses);

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <motion.div variants={stagger.item} className="h-full">
        <div className="relative flex h-full flex-col overflow-hidden rounded-card border border-[#1b3478] bg-[linear-gradient(140deg,#16337f_0%,#0d2152_62%,#0b1a40_100%)] p-5 text-white shadow-sm dark:border-[#24396b] dark:bg-[linear-gradient(140deg,#15275a_0%,#0e1a3a_70%,#0b142c_100%)]">
          <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-[#2dd4bf]/15 blur-2xl" aria-hidden />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-[15px] font-semibold text-white/90">Money available now</p>
              <p className="mt-0.5 text-xs text-white/55">As of {date(data.asOf)}</p>
            </div>
            <span className="grid size-9 place-items-center rounded-[11px] bg-white/10 text-[#5eead4]" aria-hidden>
              <Wallet className="size-[18px]" />
            </span>
          </div>
          <AnimatedNumber value={data.availableBalance.amountMinor} format={(n) => base(n)} className="relative mt-4 font-display text-[30px] font-bold leading-none tracking-tight" />
          <p className="relative mt-3 border-t border-white/10 pt-3 text-[13px] leading-5 text-white/75">
            Money that has arrived, minus bills already paid. Money still coming ({base(data.incomeExpected.amountMinor)}) is not counted until it arrives.
          </p>
        </div>
      </motion.div>

      <Metric
        label="Received this month"
        period={monthLabel}
        value={data.incomeReceived.amountMinor}
        icon={ArrowDownLeft}
        tone="income"
        spark={incomeSpark}
        footer={
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="font-semibold text-info">+{base(data.incomeExpected.amountMinor)}</span> still coming
            <TrustLabel>Not counted yet</TrustLabel>
          </span>
        }
      />
      <Metric
        label="Paid this month"
        period={monthLabel}
        value={data.expensesPaid.amountMinor}
        icon={ArrowUpRight}
        tone="expense"
        spark={expenseSpark}
        footer={
          <span>
            <span className="font-semibold text-fg">{base(data.obligationsUnpaid.amountMinor)}</span> in bills still to pay this month
          </span>
        }
      />
      <Metric
        label="Savings this month"
        period={`From your ${monthLabel} plan`}
        value={data.plannedSavings?.amountMinor ?? 0}
        icon={PiggyBank}
        tone="savings"
        footer={
          data.plannedSavings ? (
            <span>
              <span className="font-semibold text-fg">{base(data.savingsSetAside.amountMinor)}</span> set aside so far
              {data.plannedSavings.amountMinor > 0 &&
                ` · ${Math.round((data.savingsSetAside.amountMinor / data.plannedSavings.amountMinor) * 100)}% of plan`}
            </span>
          ) : (
            <span>No monthly plan yet. Make one in “Monthly plan”.</span>
          )
        }
      />
    </motion.div>
  );
}

export function SummaryCardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-2 h-3 w-20" />
          <Skeleton className="mt-5 h-7 w-36" />
          <Skeleton className="mt-4 h-3 w-full" />
        </Card>
      ))}
    </div>
  );
}
