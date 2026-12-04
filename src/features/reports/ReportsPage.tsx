import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDownLeft, ArrowUpRight, Clock, FileText, Printer, Scale, Send, Sheet, Target } from 'lucide-react';
import { PageHeader, stagger } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { ProgressBar, Skeleton } from '@/components/ui/Display';
import { Segmented } from '@/components/ui/Segmented';
import { StatGrid, StatTile } from '@/components/ui/StatTile';
import { EmptyState, ErrorState } from '@/components/feedback/States';
import { RemittanceStatusBadge } from '@/components/domain/StatusBadges';
import { CountryTag } from '@/components/domain/CountryTag';
import type { ReportSummary } from '@/types/api';
import { services } from '@/services';
import { qk } from '@/hooks/queryKeys';
import { useFormat } from '@/hooks/useHousehold';
import { monthRange, toISODate } from '@/lib/dates';
import { formatRate } from '@/lib/format';
import { downloadFile } from '@/lib/download';
import { goalProgress } from '@/lib/finance/goals';
import { narrate, reportCsv } from './report';
import { CategoryBars, TrendChart } from './ReportCharts';

type Range = '3' | '6' | '12';

export function ReportsPage() {
  const fmt = useFormat();
  const [range, setRange] = useState<Range>('6');
  const months = useMemo(() => monthRange(fmt.thisMonth, Number(range)), [fmt.thisMonth, range]);
  const report = useQuery({ queryKey: qk.reports(months), queryFn: () => services.reports.getSummary(months) });
  const r = report.data;
  const rangeLabel = `${fmt.month(months[0])} – ${fmt.month(months[months.length - 1])}`;
  const narrative = useMemo(() => (r ? narrate(r, { money: (m) => fmt.base(m), month: (k) => fmt.month(k) }) : []), [r, fmt]);
  const generated = r
    ? `${fmt.date(toISODate(new Date(r.generatedAt)))}, ${new Date(r.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : '';

  function exportCsv() {
    if (!r) return;
    downloadFile(`arthogyan-report-${months[0]}_to_${months[months.length - 1]}.csv`, reportCsv(r, fmt.today), 'text/csv;charset=utf-8');
    toast.success('CSV downloaded', { description: 'Saved by your browser. It contains sample data only.' });
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Review income, spending, transfers and savings over time. Every figure reconciles with the dashboard and is calculated from the same records."
        meta={
          <>
            <TrustLabel>Sample data</TrustLabel>
            {r && <TrustLabel>Generated {generated}</TrustLabel>}
            <TrustLabel>Figures in {fmt.currency}</TrustLabel>
          </>
        }
        actions={
          <>
            <Segmented<Range>
              label="Report period"
              size="md"
              value={range}
              onChange={setRange}
              options={[
                { value: '3', label: '3 months' },
                { value: '6', label: '6 months' },
                { value: '12', label: '12 months' },
              ]}
            />
            <Button variant="secondary" leftIcon={<Sheet className="size-4" />} onClick={exportCsv} disabled={!r}>
              Export CSV
            </Button>
            <Button variant="secondary" leftIcon={<Printer className="size-4" />} onClick={() => window.print()} disabled={!r}>
              Print
            </Button>
          </>
        }
      />

      <div className="mb-5 hidden print:block">
        <p className="text-sm font-semibold">ArthoGyan household report · {rangeLabel}</p>
        <p className="text-xs">Sample data for demonstration · generated {generated}</p>
      </div>

      {report.isError ? (
        <Card>
          <ErrorState message="The report could not be generated." onRetry={() => report.refetch()} />
        </Card>
      ) : !r ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading report">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[84px] rounded-card" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-card" />
        </div>
      ) : (
        <motion.div variants={stagger.container} initial="hidden" animate="show" className="space-y-5">
          <StatGrid>
            <StatTile icon={<ArrowDownLeft />} tone="positive" label="Income received" value={fmt.money(r.totals.income)} sub={rangeLabel} />
            <StatTile icon={<ArrowUpRight />} tone="primary" label="Expenses paid" value={fmt.money(r.totals.expenses)} sub={rangeLabel} />
            <StatTile
              icon={<Scale />}
              tone={r.totals.net.amountMinor >= 0 ? 'positive' : 'caution'}
              label="Net"
              value={fmt.money(r.totals.net, { signed: true })}
              sub="Received minus paid"
            />
            <StatTile icon={<Clock />} tone="info" label="Still expected" value={fmt.money(r.totals.expected)} sub="Not counted as income" />
          </StatGrid>

          <motion.div variants={stagger.item}>
            <Card className="print-break">
              <CardHeader icon={<FileText />} title="Summary" description={<TrustLabel>Written by ArthoGyan from the figures below · not AI</TrustLabel>} />
              <CardBody className="space-y-2 pt-3">
                {narrative.map((l) => (
                  <p key={l} className="text-[13px] leading-6 text-fg">
                    {l}
                  </p>
                ))}
              </CardBody>
            </Card>
          </motion.div>

          <motion.div variants={stagger.item} className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <TrendChart data={r.monthly} rangeLabel={rangeLabel} />
            <CategoryBars totals={r.categories} />
          </motion.div>

          <motion.div variants={stagger.item}>
            <RemittanceHistory report={r} />
          </motion.div>

          <motion.div variants={stagger.item}>
            <Card className="print-break">
              <CardHeader icon={<Target />} title="Savings goal progress" description="Recorded amounts — ArthoGyan does not hold money" />
              <CardBody className="pt-4">
                {r.goals.length === 0 ? (
                  <EmptyState compact icon={<Target />} title="No savings goals" />
                ) : (
                  <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {r.goals.map((g) => {
                      const p = goalProgress(g, fmt.today);
                      return (
                        <li key={g.id}>
                          <div className="flex items-baseline justify-between gap-3 text-[13px]">
                            <span className="font-medium text-fg">
                              {g.name}
                              {g.status === 'archived' && <span className="ml-1.5 text-xs text-fg-subtle">(archived)</span>}
                            </span>
                            <span className="tabular text-fg-muted">
                              {fmt.money(g.current)} / {fmt.money(g.target)}
                            </span>
                          </div>
                          <ProgressBar
                            className="mt-1.5"
                            value={p.percentVisual}
                            tone={p.health === 'achieved' ? 'positive' : p.health === 'needs-adjustment' ? 'caution' : 'primary'}
                            label={`${g.name}: ${Math.round(p.percent)}% saved`}
                          />
                          <p className="mt-1 text-xs text-fg-subtle">
                            {Math.round(p.percent)}% · target {fmt.date(g.targetDate)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardBody>
            </Card>
          </motion.div>
          <p className="text-center text-xs text-fg-subtle">Exchange rates and fees shown are sample or user-entered values, not live quotes.</p>
        </motion.div>
      )}
    </>
  );
}

function RemittanceHistory({ report: r }: { report: ReportSummary }) {
  const { money, date } = useFormat();
  return (
    <Card className="print-break">
      <CardHeader
        icon={<Send />}
        title="Remittance history"
        description={`${r.remittances.length} transfer${r.remittances.length === 1 ? '' : 's'} in the period · sent and received amounts shown separately`}
      />
      {r.senders.length > 0 && (
        <div className="flex flex-wrap gap-2 px-5 pt-3 sm:px-6">
          {r.senders.map((s) => (
            <span key={`${s.label}${s.country}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs text-fg-muted">
              <CountryTag code={s.country} />
              <span className="font-medium text-fg">{s.label}</span>· {s.count} received · <span className="tabular font-semibold text-fg">{money(s.received)}</span>
            </span>
          ))}
        </div>
      )}
      {r.remittances.length === 0 ? (
        <EmptyState compact icon={<Send />} title="No transfers in this period" />
      ) : (
        <>
          <div className="scrollbar-thin mt-3 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">Remittance history</caption>
              <thead>
                <tr className="border-y border-line bg-surface-2/50 text-xs text-fg-subtle">
                  {['Date', 'Sender', 'Status', 'Sent', 'Fee', 'Rate', 'Received'].map((h, i) => (
                    <th key={h} scope="col" className={`px-4 py-2.5 font-medium ${i >= 3 ? 'text-right' : ''} first:pl-6 last:pr-6`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {r.remittances.map((x) => (
                  <tr key={x.id} className="transition-colors hover:bg-surface-2/50">
                    <td className="whitespace-nowrap px-4 py-3 pl-6 text-fg-muted">{date(x.receivedDate ?? x.expectedDate)}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2 font-medium text-fg">
                        <CountryTag code={x.sendingCountry} />
                        {x.senderLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RemittanceStatusBadge status={x.status} />
                    </td>
                    <td className="tabular px-4 py-3 text-right text-fg">{money(x.sent)}</td>
                    <td className="tabular px-4 py-3 text-right text-fg-muted">{x.fee ? money(x.fee) : '—'}</td>
                    <td className="tabular px-4 py-3 text-right text-fg-muted">{x.exchangeRate ? formatRate(x.exchangeRate) : '—'}</td>
                    <td className="tabular px-4 py-3 pr-6 text-right font-semibold text-fg">
                      {x.received ? money(x.received) : '—'}
                      {x.status !== 'received' && x.received && <span className="block text-[11px] font-normal text-fg-subtle">estimate</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-3 divide-y divide-line border-t border-line md:hidden">
            {r.remittances.map((x) => (
              <li key={x.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-fg">
                    <CountryTag code={x.sendingCountry} />
                    <span className="truncate">{x.senderLabel}</span>
                  </span>
                  <RemittanceStatusBadge status={x.status} />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="text-fg-subtle">Date</p>
                    <p className="text-fg">{date(x.receivedDate ?? x.expectedDate, 'day')}</p>
                  </div>
                  <div>
                    <p className="text-fg-subtle">Sent</p>
                    <p className="tabular text-fg">{money(x.sent)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-fg-subtle">{x.status === 'received' ? 'Received' : 'Est. receive'}</p>
                    <p className="tabular font-semibold text-fg">{x.received ? money(x.received) : '—'}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
