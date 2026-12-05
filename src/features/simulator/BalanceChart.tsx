import { useId, useMemo } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLine } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { ChartTooltipCard, LegendDot, useChartColors } from '@/components/charts/chartTheme';
import { useFormat } from '@/hooks/useHousehold';
import type { ScenarioResult } from '@/lib/finance/scenario';

/** Day-by-day projected cash: scenario (filled) vs baseline (dashed), with the zero line and transfer dates marked. */
export function BalanceChart({ baseline, scenario, isModified }: { baseline: ScenarioResult; scenario: ScenarioResult; isModified: boolean }) {
  const colors = useChartColors();
  const { base, date, currency } = useFormat();
  const gradId = useId().replace(/:/g, '');

  const data = useMemo(
    () => scenario.daily.map((d, i) => ({ date: d.date, scenario: d.balanceMinor, baseline: baseline.daily[i]?.balanceMinor ?? null })),
    [scenario, baseline],
  );
  const min = Math.min(0, ...data.map((d) => Math.min(d.scenario, d.baseline ?? 0)));
  const scenColor = scenario.shortfallMinor > 0 ? colors.caution : colors.primary;

  return (
    <Card>
      <CardHeader
        icon={<ChartLine />}
        title="Money on hand, day by day"
        id="balance-title"
        description={`Cash on hand after each transfer and payment · ${currency}`}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pt-3 sm:px-6">
        <LegendDot color={scenColor} label={isModified ? 'What if' : 'Normal plan'} />
        {isModified && <LegendDot color={colors.muted} label="Normal plan" dashed />}
        <LegendDot color={colors.negative} label="Zero — below this line, money has run out" dashed />
      </div>
      <div className="h-64 px-2 pb-4 pt-2 sm:h-72 sm:px-4" role="img" aria-labelledby="balance-title" aria-describedby="balance-desc">
        <p id="balance-desc" className="sr-only">
          Scenario balance starts at {base(scenario.startingBalanceMinor)}, lowest {base(scenario.lowestBalanceMinor)} on {date(scenario.lowestBalanceDate)}, ends at{' '}
          {base(scenario.projectedEndMinor)}. Normal plan ends at {base(baseline.projectedEndMinor)}.
        </p>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={scenColor} stopOpacity={0.28} />
                <stop offset="100%" stopColor={scenColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="date" tickFormatter={(d: string) => date(d, 'day')} tick={{ fill: colors.axis, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={28} />
            <YAxis
              tickFormatter={(v: number) => base(v, { compact: true })}
              tick={{ fill: colors.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={60}
              domain={[Math.floor(min * 1.1), 'auto']}
            />
            <ReferenceLine y={0} stroke={colors.negative} strokeDasharray="4 4" strokeOpacity={0.8} />
            {scenario.transferInHorizon && (
              <ReferenceLine
                x={scenario.transferDate}
                stroke={scenColor}
                strokeDasharray="2 3"
                label={{ value: 'Transfer', position: 'insideTopRight', fill: colors.muted, fontSize: 11 }}
              />
            )}
            {isModified && baseline.transferInHorizon && baseline.transferDate !== scenario.transferDate && (
              <ReferenceLine x={baseline.transferDate} stroke={colors.muted} strokeDasharray="2 3" />
            )}
            <Tooltip
              cursor={{ stroke: colors.axis, strokeDasharray: '3 3' }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <ChartTooltipCard
                    title={date(String(label))}
                    rows={[
                      { label: isModified ? 'What if' : 'Normal plan', value: base(Number(payload.find((p) => p.dataKey === 'scenario')?.value ?? 0)), color: scenColor },
                      ...(isModified ? [{ label: 'Normal plan', value: base(Number(payload.find((p) => p.dataKey === 'baseline')?.value ?? 0)), color: colors.muted, dashed: true }] : []),
                    ]}
                  />
                ) : null
              }
            />
            <Area type="stepAfter" dataKey="scenario" stroke={scenColor} strokeWidth={2.25} fill={`url(#${gradId})`} animationDuration={700} />
            {isModified && <Line type="stepAfter" dataKey="baseline" stroke={colors.muted} strokeWidth={1.5} strokeDasharray="5 4" dot={false} animationDuration={700} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
