import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ellipsis, Eye, Hourglass, Pencil, Plus, Receipt, Send, Trash, Wallet, ArrowDownLeft } from 'lucide-react';
import type { Remittance, RemittanceStatus } from '@/types/domain';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TrustLabel } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Display';
import { StatGrid, StatTile } from '@/components/ui/StatTile';
import { ChipFilter } from '@/components/ui/Segmented';
import { CompactSelect, SearchInput } from '@/components/ui/Toolbar';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { ConfirmDialog, EmptyState, ErrorState } from '@/components/feedback/States';
import { CountryTag } from '@/components/domain/CountryTag';
import { RemittanceStatusBadge } from '@/components/domain/StatusBadges';
import { useQuickActions } from '@/app/QuickActions';
import { useFormat } from '@/hooks/useHousehold';
import { useViewParam } from '@/hooks/useViewParam';
import { countryInfo } from '@/lib/currencies';
import { formatRate } from '@/lib/format';
import { monthKey } from '@/lib/dates';
import { monthRangeOf, receivedIncome } from '@/lib/finance/ledger';
import { useDeleteRemittance, useRemittances } from './hooks';
import { RemittanceDetailSheet } from './RemittanceDetailSheet';

type StatusFilter = 'all' | RemittanceStatus;
type Sort = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

/** The date that matters for a transfer: when it arrived, otherwise when it is expected. */
const keyDate = (r: Remittance) => r.receivedDate ?? r.expectedDate;

export function RemittancesPage() {
  const { money, date, base, currency, thisMonth, month } = useFormat();
  const { data, isLoading, isError, refetch } = useRemittances();
  const { openRemittance } = useQuickActions();
  const del = useDeleteRemittance();
  const { viewId, open: openView, close: closeView } = useViewParam();
  const [toDelete, setToDelete] = useState<Remittance | null>(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [period, setPeriod] = useState<string>('all');
  const [sort, setSort] = useState<Sort>('date-desc');

  const list = useMemo(() => data ?? [], [data]);
  const months = useMemo(() => [...new Set(list.map((r) => monthKey(keyDate(r))))].sort().reverse(), [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => period === 'all' || monthKey(keyDate(r)) === period)
      .filter(
        (r) =>
          !q ||
          [r.senderLabel, countryInfo(r.sendingCountry)?.name, r.reference, r.note, r.sent.currency].some((s) => s?.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        switch (sort) {
          case 'date-asc':
            return keyDate(a).localeCompare(keyDate(b));
          case 'amount-desc':
            return (b.received?.amountMinor ?? 0) - (a.received?.amountMinor ?? 0);
          case 'amount-asc':
            return (a.received?.amountMinor ?? 0) - (b.received?.amountMinor ?? 0);
          default:
            return keyDate(b).localeCompare(keyDate(a));
        }
      });
  }, [list, search, status, period, sort]);

  const stats = useMemo(() => {
    const range = monthRangeOf(thisMonth);
    const pending = list.filter((r) => r.status === 'expected' || r.status === 'delayed');
    const fees = new Map<string, number>();
    for (const r of list) if (r.status === 'received' && r.fee) fees.set(r.fee.currency, (fees.get(r.fee.currency) ?? 0) + r.fee.amountMinor);
    return {
      received: receivedIncome(list, range, currency).amountMinor,
      receivedCount: list.filter((r) => r.status === 'received' && r.receivedDate && monthKey(r.receivedDate) === thisMonth).length,
      pendingTotal: pending.reduce((s, r) => s + (r.received?.amountMinor ?? 0), 0),
      pendingCount: pending.length,
      delayed: list.filter((r) => r.status === 'delayed').length,
      fees: [...fees.entries()].map(([c, v]) => money({ amountMinor: v, currency: c as Remittance['sent']['currency'] })),
    };
  }, [list, thisMonth, currency, money]);

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { all: list.length, received: 0, expected: 0, delayed: 0, cancelled: 0 };
    for (const r of list) c[r.status] += 1;
    return c;
  }, [list]);

  const selected = list.find((r) => r.id === viewId) ?? null;

  return (
    <>
      <PageHeader
        title="Money from abroad"
        description="Every transfer (remittance) sent to the family. Money that has arrived is counted; money still coming or late is shown separately until it arrives."
        help="money"
        actions={
          <Button size="lg" leftIcon={<Plus className="size-4" />} onClick={() => openRemittance()}>
            Add money from abroad
          </Button>
        }
      />

      {isError ? (
        <Card>
          <ErrorState message="Transfers could not be loaded." onRetry={() => refetch()} />
        </Card>
      ) : (
        <div className="space-y-5">
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[84px] rounded-card" />
              ))}
            </div>
          ) : (
            <StatGrid>
              <StatTile icon={<ArrowDownLeft />} tone="positive" label={`Received in ${month(thisMonth)}`} value={base(stats.received)} sub={`${stats.receivedCount} transfer${stats.receivedCount === 1 ? '' : 's'} — counted as money you have`} />
              <StatTile icon={<Wallet />} tone="info" label="Still coming" value={base(stats.pendingTotal)} sub={`${stats.pendingCount} transfer${stats.pendingCount === 1 ? '' : 's'} — not counted until it arrives`} />
              <StatTile icon={<Hourglass />} tone="caution" label="Late" value={`${stats.delayed} transfer${stats.delayed === 1 ? '' : 's'}`} sub="Later than first expected" />
              <StatTile icon={<Receipt />} tone="neutral" label="Sending fees paid" value={stats.fees[0] ?? '—'} sub={stats.fees.slice(1).join(' · ') || 'In the currency it was sent in'} />
            </StatGrid>
          )}

          <Card>
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5">
              <div className="flex flex-col gap-3 md:flex-row">
                <SearchInput value={search} onChange={setSearch} placeholder="Search by name, country or note" label="Search transfers" className="md:flex-1" />
                <div className="grid grid-cols-2 gap-3 md:flex">
                  <CompactSelect
                    label="Filter by month"
                    value={period}
                    onChange={setPeriod}
                    options={[{ value: 'all', label: 'All months' }, ...months.map((m) => ({ value: m, label: month(m) }))]}
                    className="md:w-44"
                  />
                  <CompactSelect<Sort>
                    label="Sort transfers"
                    value={sort}
                    onChange={setSort}
                    options={[
                      { value: 'date-desc', label: 'Newest first' },
                      { value: 'date-asc', label: 'Oldest first' },
                      { value: 'amount-desc', label: 'Largest amount' },
                      { value: 'amount-asc', label: 'Smallest amount' },
                    ]}
                    className="md:w-44"
                  />
                </div>
              </div>
              <ChipFilter<StatusFilter>
                label="Filter by status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'all', label: 'All', count: counts.all },
                  { value: 'received', label: 'Received', count: counts.received },
                  { value: 'expected', label: 'Expected', count: counts.expected },
                  { value: 'delayed', label: 'Delayed', count: counts.delayed },
                  { value: 'cancelled', label: 'Cancelled', count: counts.cancelled },
                ]}
              />
            </div>

            {isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<Send />}
                title={list.length === 0 ? 'No money recorded yet' : 'Nothing matches your search'}
                description={list.length === 0 ? 'Press “Add money from abroad” to record money that arrived or is still coming.' : 'Try a different word, or press “Clear filters” to see everything again.'}
                action={
                  list.length === 0 ? (
                    <Button leftIcon={<Plus className="size-4" />} onClick={() => openRemittance()}>
                      Add money from abroad
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearch('');
                        setStatus('all');
                        setPeriod('all');
                      }}
                    >
                      Clear filters
                    </Button>
                  )
                }
              />
            ) : (
              <>
                <p className="sr-only" aria-live="polite">
                  {filtered.length} transfers shown
                </p>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">Transfers with sent amount, fee, rate, received amount and status</caption>
                    <thead>
                      <tr className="border-b border-line text-xs text-fg-subtle">
                        <th scope="col" className="px-5 py-3 font-medium">Date</th>
                        <th scope="col" className="px-3 py-3 font-medium">Sender</th>
                        <th scope="col" className="px-3 py-3 text-right font-medium">Sent</th>
                        <th scope="col" className="px-3 py-3 text-right font-medium">Fee</th>
                        <th scope="col" className="px-3 py-3 text-right font-medium">Rate</th>
                        <th scope="col" className="px-3 py-3 text-right font-medium">Received ({currency})</th>
                        <th scope="col" className="px-3 py-3 font-medium">Status</th>
                        <th scope="col" className="px-5 py-3"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence initial={false}>
                        {filtered.map((r) => (
                          <motion.tr
                            key={r.id}
                            layout="position"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="group cursor-pointer border-b border-line last:border-0 hover:bg-surface-2/70"
                            onClick={() => openView(r.id)}
                          >
                            <td className="px-5 py-3.5">
                              <p className="font-medium text-fg">{date(keyDate(r))}</p>
                              <p className="text-xs text-fg-subtle">{r.receivedDate ? 'Received' : r.status === 'cancelled' ? 'Was due' : 'Expected'}</p>
                            </td>
                            <td className="px-3 py-3.5">
                              <span className="flex items-center gap-2">
                                <CountryTag code={r.sendingCountry} />
                                <button
                                  type="button"
                                  className="text-left font-medium text-fg hover:text-primary focus-visible:text-primary"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openView(r.id);
                                  }}
                                >
                                  {r.senderLabel}
                                </button>
                              </span>
                            </td>
                            <td className="tabular px-3 py-3.5 text-right text-fg">{money(r.sent)}</td>
                            <td className="tabular px-3 py-3.5 text-right text-fg-muted">{r.fee ? money(r.fee) : '—'}</td>
                            <td className="px-3 py-3.5 text-right">
                              {r.exchangeRate ? (
                                <span className="flex flex-col items-end">
                                  <span className="tabular text-fg-muted">{formatRate(r.exchangeRate)}</span>
                                  {r.rateSource === 'sample' && <span className="text-[10px] text-fg-subtle">illustrative</span>}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-3 py-3.5 text-right">
                              <span className={r.status === 'received' ? 'tabular font-semibold text-fg' : 'tabular text-fg-muted'}>
                                {r.received ? money(r.received) : '—'}
                              </span>
                              {r.received && r.status !== 'received' && <span className="block text-[10px] text-fg-subtle">estimate</span>}
                            </td>
                            <td className="px-3 py-3.5">
                              <RemittanceStatusBadge status={r.status} />
                            </td>
                            <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                              <RowMenu r={r} onView={() => openView(r.id)} onEdit={() => openRemittance(r)} onDelete={() => setToDelete(r)} />
                            </td>
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>

                {/* Phone & tablet cards */}
                <ul className="divide-y divide-line xl:hidden">
                  {filtered.map((r) => (
                    <li key={r.id} className="flex items-start gap-3 p-4">
                      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openView(r.id)}>
                        <span className="flex items-center gap-2">
                          <CountryTag code={r.sendingCountry} />
                          <span className="truncate text-sm font-semibold text-fg">{r.senderLabel}</span>
                        </span>
                        <span className="mt-1 block text-xs text-fg-subtle">
                          {r.receivedDate ? 'Received' : 'Expected'} {date(keyDate(r))} · sent {money(r.sent)}
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-2">
                          <RemittanceStatusBadge status={r.status} />
                          {r.rateSource === 'sample' && <TrustLabel>Illustrative rate</TrustLabel>}
                        </span>
                      </button>
                      <div className="flex flex-col items-end gap-1">
                        <span className="tabular text-sm font-semibold text-fg">{r.received ? money(r.received) : '—'}</span>
                        {r.received && r.status !== 'received' && <span className="text-[10px] text-fg-subtle">estimate</span>}
                        <RowMenu r={r} onView={() => openView(r.id)} onEdit={() => openRemittance(r)} onDelete={() => setToDelete(r)} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-line px-5 py-3 text-xs text-fg-subtle">
                  Showing {filtered.length} of {list.length} transfers · exchange rates marked illustrative are sample values, not live quotes.
                </p>
              </>
            )}
          </Card>
        </div>
      )}

      <RemittanceDetailSheet
        remittance={selected}
        open={Boolean(selected)}
        onOpenChange={(o) => !o && closeView()}
        onEdit={(r) => openRemittance(r)}
        onDelete={(r) => setToDelete(r)}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this transfer?"
        loading={del.isPending}
        description={
          toDelete && (
            <>
              The {toDelete.status} transfer from <strong className="text-fg">{toDelete.senderLabel}</strong> ({money(toDelete.sent)}) will be removed and every total
              will be recalculated. This cannot be undone.
            </>
          )
        }
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete.id, {
            onSuccess: () => {
              if (viewId === toDelete.id) closeView();
              setToDelete(null);
            },
          })
        }
      />
    </>
  );
}

function RowMenu({ r, onView, onEdit, onDelete }: { r: Remittance; onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <Menu>
      <MenuTrigger
        className="grid size-8 place-items-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-3 hover:text-fg"
        aria-label={`Actions for transfer from ${r.senderLabel}`}
      >
        <Ellipsis className="size-4" />
      </MenuTrigger>
      <MenuContent className="w-48">
        <MenuItem icon={<Eye />} onSelect={onView}>
          View details
        </MenuItem>
        <MenuItem icon={<Pencil />} onSelect={onEdit}>
          Edit
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<Trash />} tone="danger" onSelect={onDelete}>
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
