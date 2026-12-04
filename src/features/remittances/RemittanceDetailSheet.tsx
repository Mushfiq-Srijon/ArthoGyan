import { ArrowRight, CalendarCheck, CalendarClock, Pencil, Trash } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Remittance } from '@/types/domain';
import { Sheet } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { TrustLabel } from '@/components/ui/Badge';
import { CountryTag } from '@/components/domain/CountryTag';
import { REMITTANCE_STATUS, RemittanceStatusBadge } from '@/components/domain/StatusBadges';
import { useFormat } from '@/hooks/useHousehold';
import { countryInfo } from '@/lib/currencies';
import { formatRate } from '@/lib/format';
import { daysBetween } from '@/lib/dates';

interface Props {
  remittance: Remittance | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onEdit: (r: Remittance) => void;
  onDelete: (r: Remittance) => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-[13px] text-fg-muted">{label}</dt>
      <dd className="text-right text-[13px] font-medium text-fg">{children}</dd>
    </div>
  );
}

export function RemittanceDetailSheet({ remittance: r, open, onOpenChange, onEdit, onDelete }: Props) {
  const { money, date } = useFormat();
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={r ? `Transfer from ${r.senderLabel}` : 'Transfer'}
      description={r ? REMITTANCE_STATUS[r.status].description : undefined}
      footer={
        r && (
          <>
            <Button variant="secondary" className="flex-1" leftIcon={<Pencil className="size-4" />} onClick={() => onEdit(r)}>
              Edit
            </Button>
            <Button variant="danger-soft" className="flex-1" leftIcon={<Trash className="size-4" />} onClick={() => onDelete(r)}>
              Delete
            </Button>
          </>
        )
      }
    >
      {r && (
        <div className="space-y-6 p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm text-fg-muted">
              <CountryTag code={r.sendingCountry} /> {countryInfo(r.sendingCountry)?.name ?? r.sendingCountry}
            </span>
            <RemittanceStatusBadge status={r.status} />
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-line bg-surface-2/60 p-4">
            <div>
              <p className="text-xs text-fg-subtle">Sent</p>
              <p className="tabular mt-1 font-display text-lg font-bold text-fg">{money(r.sent)}</p>
              {r.fee && <p className="text-xs text-fg-subtle">Fee {money(r.fee)}</p>}
            </div>
            <ArrowRight className="size-4 text-fg-subtle" aria-hidden />
            <div className="text-right">
              <p className="text-xs text-fg-subtle">{r.status === 'received' ? 'Received' : r.status === 'cancelled' ? 'Received' : 'Est. to receive'}</p>
              <p className="tabular mt-1 font-display text-lg font-bold text-fg">{r.received ? money(r.received) : '—'}</p>
              {r.exchangeRate && <p className="text-xs text-fg-subtle">@ {formatRate(r.exchangeRate)}</p>}
            </div>
          </div>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">Timeline</h3>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {r.originalExpectedDate && (
                <li className="relative">
                  <span className="absolute -left-[26px] top-0.5 grid size-3 place-items-center rounded-full border-2 border-surface bg-line-strong" aria-hidden />
                  <p className="text-[13px] font-medium text-fg">Originally expected</p>
                  <p className="text-xs text-fg-subtle line-through">{date(r.originalExpectedDate)}</p>
                </li>
              )}
              <li className="relative">
                <span className="absolute -left-[26px] top-0.5 grid size-3 place-items-center rounded-full border-2 border-surface bg-info" aria-hidden />
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
                  <CalendarClock className="size-3.5 text-fg-subtle" aria-hidden /> {r.status === 'delayed' ? 'New expected date' : 'Expected'}
                </p>
                <p className="text-xs text-fg-subtle">
                  {date(r.expectedDate)}
                  {r.originalExpectedDate && ` · ${daysBetween(r.originalExpectedDate, r.expectedDate)} days later than planned`}
                </p>
              </li>
              {r.receivedDate && (
                <li className="relative">
                  <span className="absolute -left-[26px] top-0.5 grid size-3 place-items-center rounded-full border-2 border-surface bg-positive-strong" aria-hidden />
                  <p className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
                    <CalendarCheck className="size-3.5 text-fg-subtle" aria-hidden /> Received
                  </p>
                  <p className="text-xs text-fg-subtle">{date(r.receivedDate)}</p>
                </li>
              )}
            </ol>
          </section>

          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Details</h3>
            <dl className="divide-y divide-line">
              <Row label="Sender">{r.senderLabel}</Row>
              <Row label="Source currency">{r.sent.currency}</Row>
              <Row label="Destination currency">{r.received?.currency ?? '—'}</Row>
              <Row label="Exchange rate">
                {r.exchangeRate ? (
                  <span className="flex flex-col items-end gap-1">
                    {formatRate(r.exchangeRate)}
                    <TrustLabel>
                      {r.rateSource === 'sample' ? 'Illustrative sample rate' : 'User-entered'}
                      {r.rateDate ? ` · ${date(r.rateDate)}` : ''}
                    </TrustLabel>
                  </span>
                ) : (
                  'Not recorded'
                )}
              </Row>
              <Row label="Reference">{r.reference ?? '—'}</Row>
            </dl>
          </section>

          {r.note && (
            <section className="rounded-xl bg-surface-2 p-3.5">
              <h3 className="text-xs font-semibold text-fg-subtle">Note</h3>
              <p className="mt-1 text-[13px] leading-5 text-fg">{r.note}</p>
            </section>
          )}
        </div>
      )}
    </Sheet>
  );
}
