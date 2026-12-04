import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartPie } from 'lucide-react';
import type { ExpenseCategory } from '@/types/domain';
import type { CategoryTotal } from '@/lib/finance/ledger';
import { CATEGORIES } from '@/lib/categories';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartTooltipCard } from '@/components/charts/chartTheme';
import { EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import { cn } from '@/lib/cn';

interface Props {
  totals: CategoryTotal[];
  periodLabel: string;
  activeCategory: ExpenseCategory | 'all';
  onSelectCategory: (c: ExpenseCategory | 'all') => void;
}

export function CategoryBreakdown({ totals, periodLabel, activeCategory, onSelectCategory }: Props) {
  const { base, currency } = useFormat();
  const [hover, setHover] = useState<number | null>(null);
  const sum = totals.reduce((s, t) => s + t.amountMinor, 0);
  const data = totals.map((t) => ({ ...t, name: CATEGORIES[t.category].label, color: CATEGORIES[t.category].color }));
  const focus = hover !== null ? data[hover] : null;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader icon={<ChartPie />} title="By category" id="cat-title" description={`Paid and planned · ${periodLabel} · ${currency}`} />
      {sum === 0 ? (
        <EmptyState compact icon={<ChartPie />} title="No expenses in this period" description="Add an expense or choose another month." />
      ) : (
        <div className="flex flex-1 flex-col gap-4 p-5 pt-3 sm:flex-row sm:items-center xl:flex-col xl:items-stretch">
          <div className="relative mx-auto h-48 w-48 shrink-0" role="img" aria-labelledby="cat-title" aria-describedby="cat-desc">
            <p id="cat-desc" className="sr-only">
              {data.map((d) => `${d.name}: ${base(d.amountMinor)}`).join('; ')}
            </p>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="amountMinor"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={88}
                  paddingAngle={2}
                  stroke="none"
                  animationDuration={900}
                  onMouseEnter={(_, i) => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onClick={(d) => onSelectCategory((d as unknown as CategoryTotal).category)}
                  cursor="pointer"
                >
                  {data.map((d, i) => (
                    <Cell key={d.category} fill={d.color} opacity={activeCategory === 'all' || activeCategory === d.category ? (hover === null || hover === i ? 1 : 0.45) : 0.25} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <ChartTooltipCard
                        title={String(payload[0].name)}
                        rows={[
                          { label: 'Total', value: base(Number(payload[0].value)), color: (payload[0].payload as { color: string }).color },
                          { label: 'Share', value: `${Math.round((Number(payload[0].value) / sum) * 100)}%` },
                        ]}
                      />
                    ) : null
                  }
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="text-[11px] text-fg-subtle">{focus ? focus.name : 'Total'}</p>
                <p className="tabular font-display text-base font-bold text-fg">{base(focus ? focus.amountMinor : sum, { compact: true })}</p>
              </div>
            </div>
          </div>
          <ul className="min-w-0 flex-1 space-y-0.5">
            {data.map((d, i) => {
              const active = activeCategory === d.category;
              return (
                <li key={d.category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(active ? 'all' : d.category)}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    aria-pressed={active}
                    className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-surface-2', active && 'bg-primary-soft')}
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.color }} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-fg">{d.name}</span>
                    <span className="tabular text-fg-subtle">{Math.round((d.amountMinor / sum) * 100)}%</span>
                    <span className="tabular w-20 text-right font-medium text-fg">{base(d.amountMinor, { compact: true })}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
