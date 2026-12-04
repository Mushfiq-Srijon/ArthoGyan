import { motion } from 'motion/react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartColumn, ChartPie } from 'lucide-react';
import type { CategoryTotal, MonthlyCashflowPoint } from '@/lib/finance/ledger';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ChartTooltipCard, LegendDot, useChartColors } from '@/components/charts/chartTheme';
import { EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import { CATEGORIES } from '@/lib/categories';

export function TrendChart({ data, rangeLabel }: { data: MonthlyCashflowPoint[]; rangeLabel: string }) {
  const colors = useChartColors();
  const { base, month, currency } = useFormat();
  const empty = data.every((d) => d.income === 0 && d.expenses === 0);
  return (
    <Card className="print-break">
      <CardHeader icon={<ChartColumn />} title="Monthly income vs expenses" id="trend-title" description={`Received income, paid expenses and net · ${currency} · ${rangeLabel}`} />
      <div className="flex flex-wrap gap-x-5 gap-y-1 px-5 pt-3 sm:px-6">
        <LegendDot color={colors.income} label="Income received" />
        <LegendDot color={colors.expense} label="Expenses paid" />
        <LegendDot color={colors.scenario} label="Net" />
      </div>
      {empty ? (
        <EmptyState compact icon={<ChartColumn />} title="No activity in this period" />
      ) : (
        <div className="h-72 px-2 pb-4 pt-2 sm:px-4" role="img" aria-labelledby="trend-title" aria-describedby="trend-desc">
          <p id="trend-desc" className="sr-only">
            {data.map((p) => `${month(p.month)}: income ${base(p.income)}, expenses ${base(p.expenses)}, net ${base(p.net)}.`).join(' ')}
          </p>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={3}>
              <CartesianGrid vertical={false} stroke={colors.grid} />
              <XAxis dataKey="month" tickFormatter={(m: string) => month(m, 'short')} tick={{ fill: colors.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v: number) => base(v, { compact: true })} tick={{ fill: colors.axis, fontSize: 11 }} axisLine={false} tickLine={false} width={58} />
              <Tooltip
                cursor={{ fill: colors.grid, opacity: 0.5 }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <ChartTooltipCard
                      title={month(String(label))}
                      rows={[
                        { label: 'Income received', value: base(Number(payload.find((p) => p.dataKey === 'income')?.value ?? 0)), color: colors.income },
                        { label: 'Expenses paid', value: base(Number(payload.find((p) => p.dataKey === 'expenses')?.value ?? 0)), color: colors.expense },
                        { label: 'Net', value: base(Number(payload.find((p) => p.dataKey === 'net')?.value ?? 0), { signed: true }), color: colors.scenario },
                      ]}
                    />
                  ) : null
                }
              />
              <Bar dataKey="income" fill={colors.income} radius={[5, 5, 2, 2]} maxBarSize={24} animationDuration={800} />
              <Bar dataKey="expenses" fill={colors.expense} radius={[5, 5, 2, 2]} maxBarSize={24} animationDuration={800} animationBegin={100} />
              <Line type="monotone" dataKey="net" stroke={colors.scenario} strokeWidth={2} dot={{ r: 3, fill: colors.scenario }} animationDuration={900} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export function CategoryBars({ totals }: { totals: CategoryTotal[] }) {
  const { base, currency } = useFormat();
  const sum = totals.reduce((s, t) => s + t.amountMinor, 0);
  const max = Math.max(...totals.map((t) => t.amountMinor), 1);
  return (
    <Card className="print-break h-full">
      <CardHeader icon={<ChartPie />} title="Spending by category" description={`Paid expenses in the period · ${currency}`} />
      <CardBody className="pt-4">
        {totals.length === 0 ? (
          <EmptyState compact icon={<ChartPie />} title="No paid expenses in this period" />
        ) : (
          <ul className="space-y-3">
            {totals.map((t, i) => {
              const meta = CATEGORIES[t.category];
              return (
                <li key={t.category}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="flex items-center gap-2 font-medium text-fg">
                      <span className="size-2.5 rounded-full" style={{ background: meta.color }} aria-hidden />
                      {meta.label}
                      <span className="text-xs font-normal text-fg-subtle">{t.count} payments</span>
                    </span>
                    <span className="tabular text-fg">
                      {base(t.amountMinor)} <span className="text-xs text-fg-subtle">· {Math.round((t.amountMinor / sum) * 100)}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-3" aria-hidden>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: meta.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${(t.amountMinor / max) * 100}%` }}
                      transition={{ duration: 0.8, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
