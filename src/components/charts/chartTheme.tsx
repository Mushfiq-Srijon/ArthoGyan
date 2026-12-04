import { useMemo, type ReactNode } from 'react';
import { useTheme } from '@/app/providers/ThemeProvider';

export interface ChartColors {
  income: string;
  expense: string;
  scenario: string;
  grid: string;
  axis: string;
  surface: string;
  fg: string;
  muted: string;
  negative: string;
  positive: string;
  caution: string;
  primary: string;
}

/** Resolves CSS design tokens to concrete colours for SVG charts; recomputed when the theme changes. */
export function useChartColors(): ChartColors {
  const { theme } = useTheme();
  return useMemo(() => {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string) => s.getPropertyValue(name).trim();
    return {
      income: v('--chart-income'),
      expense: v('--chart-expense'),
      scenario: v('--chart-scenario'),
      grid: v('--chart-grid'),
      axis: v('--chart-axis'),
      surface: v('--surface'),
      fg: v('--fg'),
      muted: v('--fg-muted'),
      negative: v('--negative'),
      positive: v('--positive-strong'),
      caution: v('--caution-strong'),
      primary: v('--primary'),
    };
  }, [theme]);
}

interface TooltipRow {
  label: string;
  value: string;
  color?: string;
  dashed?: boolean;
}

/** Shared tooltip surface so every chart reads the same in both themes. */
export function ChartTooltipCard({ title, rows, footer }: { title: ReactNode; rows: TooltipRow[]; footer?: ReactNode }) {
  return (
    <div className="min-w-44 rounded-xl border border-line bg-surface px-3 py-2.5 shadow-md">
      <p className="mb-1.5 text-xs font-semibold text-fg">{title}</p>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-fg-muted">
              {r.color && (
                <span
                  className="size-2 rounded-full"
                  style={r.dashed ? { border: `1.5px dashed ${r.color}` } : { background: r.color }}
                  aria-hidden
                />
              )}
              {r.label}
            </span>
            <span className="tabular font-semibold text-fg">{r.value}</span>
          </li>
        ))}
      </ul>
      {footer && <div className="mt-1.5 border-t border-line pt-1.5 text-[11px] text-fg-subtle">{footer}</div>}
    </div>
  );
}

export function LegendDot({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
      <span
        className="h-2 w-3 rounded-full"
        style={dashed ? { border: `1.5px dashed ${color}`, height: 0 } : { background: color }}
        aria-hidden
      />
      {label}
    </span>
  );
}
