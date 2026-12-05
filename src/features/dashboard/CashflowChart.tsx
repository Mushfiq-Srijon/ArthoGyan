import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartColumn } from 'lucide-react';
import type { MonthlyCashflowPoint } from '@/lib/finance/ledger';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { ChartTooltipCard, LegendDot, useChartColors } from '@/components/charts/chartTheme';
import { EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';

type Range = '3' | '6' | '12';

export function CashflowChart({ data }: { data: MonthlyCashflowPoint[] }) {
  const [range, setRange] = useState<Range>('6');
  const colors = useChartColors();
  const { base, month, currency } = useFormat();
  const monthsWithData = data.filter((p) => p.income > 0 || p.expenses > 0).length;
  const points = data.slice(-Number(range));
  const totalIn = points.reduce((s, p) => s + p.income, 0);
  const totalOut = points.reduce((s, p) => s + p.expenses, 0);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        icon={<ChartColumn />}
        title="Money in and out"
        id="cashflow-title"
        description={`Money received (green) and bills paid (blue) each month · ${currency} · last ${range} months`}
        action={
          <Segmented
            label="Chart period"
            value={range}
            onChange={setRange}
            options={[
              { value: '3', label: '3M' },
              { value: '6', label: '6M', disabled: monthsWithData < 6, title: monthsWithData < 6 ? 'Needs six months of data' : undefined },
              { value: '12', label: '12M', disabled: monthsWithData < 12, title: monthsWithData < 12 ? 'Needs twelve months of data' : undefined },
            ]}
          />
        }
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pt-3 sm:px-6">
        <LegendDot color={colors.income} label={`Money in ${base(totalIn, { compact: true })}`} />
        <LegendDot color={colors.expense} label={`Money out ${base(totalOut, { compact: true })}`} />
        <span className={`text-xs font-semibold ${totalIn - totalOut >= 0 ? 'text-positive' : 'text-negative'}`}>
          Net {totalIn - totalOut >= 0 ? '+' : '−'}
          {base(Math.abs(totalIn - totalOut), { compact: true })}
        </span>
      </div>
      {monthsWithData === 0 ? (
        <EmptyState compact icon={<ChartColumn />} title="No cash flow yet" description="Record a received transfer or a paid expense to see monthly trends." />
      ) : (
        <div className="h-64 px-2 pb-4 pt-2 sm:h-72 sm:px-4" role="img" aria-labelledby="cashflow-title" aria-describedby="cashflow-summary">
          <p id="cashflow-summary" className="sr-only">
            {points.map((p) => `${month(p.month)}: income ${base(p.income)}, expenses ${base(p.expenses)}.`).join(' ')}
          </p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} barGap={4} barCategoryGap={range === '12' ? '22%' : '32%'} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={colors.grid} />
              <XAxis
                dataKey="month"
                tickFormatter={(m: string) => month(m, 'short')}
                tick={{ fill: colors.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={range === '12' ? -35 : 0}
                textAnchor={range === '12' ? 'end' : 'middle'}
                height={range === '12' ? 44 : 28}
              />
              <YAxis
                tickFormatter={(v: number) => base(v, { compact: true })}
                tick={{ fill: colors.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={56}
              />
              <Tooltip
                cursor={{ fill: colors.grid, opacity: 0.5 }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <ChartTooltipCard
                      title={month(String(label))}
                      rows={[
                        { label: 'Income received', value: base(Number(payload[0]?.value ?? 0)), color: colors.income },
                        { label: 'Expenses paid', value: base(Number(payload[1]?.value ?? 0)), color: colors.expense },
                      ]}
                      footer={`Net ${base(Number(payload[0]?.value ?? 0) - Number(payload[1]?.value ?? 0), { signed: true })}`}
                    />
                  ) : null
                }
              />
              <Bar dataKey="income" name="Income" fill={colors.income} radius={[6, 6, 2, 2]} maxBarSize={28} animationDuration={900} />
              <Bar dataKey="expenses" name="Expenses" fill={colors.expense} radius={[6, 6, 2, 2]} maxBarSize={28} animationDuration={900} animationBegin={120} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
