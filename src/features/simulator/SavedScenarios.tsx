import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Download, GitCompareArrows, Save, Trash } from 'lucide-react';
import type { Remittance, Scenario } from '@/types/domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, TrustLabel } from '@/components/ui/Badge';
import { Field, Input } from '@/components/ui/Form';
import { ConfirmDialog, EmptyState } from '@/components/feedback/States';
import { useFormat } from '@/hooks/useHousehold';
import { formatRate, timeAgo } from '@/lib/format';
import { cn } from '@/lib/cn';
import { toSnapshot, type ScenarioResult, type TransferAssumption } from '@/lib/finance/scenario';
import { useDeleteScenario, useSaveScenario, useScenarios } from './hooks';

interface Props {
  transfer: Remittance;
  assumption: TransferAssumption;
  base: TransferAssumption;
  baseline: ScenarioResult;
  scenario: ScenarioResult;
  horizon: number;
  isModified: boolean;
  onLoad: (s: Scenario) => boolean;
}

export function suggestName(t: Remittance, a: TransferAssumption, b: TransferAssumption) {
  const parts: string[] = [];
  if (a.delayDays) parts.push(`${a.delayDays} days late`);
  if (a.sentAmountMinor !== b.sentAmountMinor) parts.push(`${Math.round((a.sentAmountMinor / b.sentAmountMinor) * 100)}% amount`);
  if (a.feeMinor !== b.feeMinor) parts.push('changed fee');
  if (a.exchangeRate !== b.exchangeRate) parts.push(`rate ${formatRate(a.exchangeRate)}`);
  return `${t.senderLabel.split(' ')[0]} · ${parts.join(', ') || 'baseline'}`;
}

export function SavedScenarios({ transfer, assumption, base, baseline, scenario, horizon, isModified, onLoad }: Props) {
  const { base: fmt, date } = useFormat();
  const list = useScenarios();
  const save = useSaveScenario();
  const del = useDeleteScenario();
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [toDelete, setToDelete] = useState<Scenario | null>(null);

  const suggestion = suggestName(transfer, assumption, base);
  useEffect(() => {
    if (!touched) setName(suggestion);
  }, [suggestion, touched]);

  const nameError = name.trim().length < 2 ? 'Give the scenario a short name' : name.length > 60 ? 'Keep it under 60 characters' : undefined;
  const scenarios = useMemo(() => list.data ?? [], [list.data]);
  const compared = scenarios.filter((s) => selected.includes(s.id));

  function onSave() {
    if (nameError) return;
    save.mutate(
      {
        name: name.trim(),
        assumptions: { ...assumption, horizonDays: horizon },
        result: toSnapshot(scenario),
        baseline: toSnapshot(baseline),
      },
      {
        onSuccess: (s) => {
          setTouched(false);
          setSelected((sel) => [...sel.slice(-2), s.id]);
        },
      },
    );
  }

  const toggle = (id: string) => setSelected((sel) => (sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id].slice(-3)));

  return (
    <>
      <Card>
        <CardHeader icon={<Bookmark />} title="Saved scenarios" description="Save the current assumptions to compare them later. Stored only in this browser." />
        <CardBody className="space-y-5">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              onSave();
            }}
          >
            <Field label="Scenario name" error={touched ? nameError : undefined} className="flex-1">
              {(p) => (
                <Input
                  {...p}
                  value={name}
                  maxLength={80}
                  onChange={(e) => {
                    setTouched(true);
                    setName(e.target.value);
                  }}
                />
              )}
            </Field>
            <Button type="submit" leftIcon={<Save className="size-4" />} loading={save.isPending} disabled={Boolean(nameError)}>
              Save {isModified ? 'scenario' : 'baseline'}
            </Button>
          </form>

          {list.isLoading ? null : scenarios.length === 0 ? (
            <EmptyState compact icon={<Bookmark />} title="No saved scenarios yet" description="Try “2 weeks late”, save it, then try “Late and smaller” and save again to compare." />
          ) : (
            <ul className="space-y-2" aria-label="Saved scenarios">
              <AnimatePresence initial={false}>
                {scenarios.map((s) => {
                  const a = s.assumptions;
                  const checked = selected.includes(s.id);
                  return (
                    <motion.li
                      key={s.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className={cn('rounded-[14px] border p-3.5 transition-colors', checked ? 'border-primary bg-primary-soft/50' : 'border-line')}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(s.id)}
                          aria-label={`Compare ${s.name}`}
                          className="mt-1 size-4 shrink-0 cursor-pointer accent-[var(--primary)]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-fg">{s.name}</p>
                          <p className="mt-0.5 text-xs text-fg-subtle">
                            Saved {timeAgo(s.createdAt)} · {a.horizonDays}-day window
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {a.delayDays > 0 && <Badge tone="caution" className="h-5">+{a.delayDays} days</Badge>}
                            <Badge tone="neutral" className="h-5">
                              Net {fmt(s.result.transferNetMinor)}
                            </Badge>
                            <Badge tone={s.result.shortfallMinor > 0 ? 'caution' : 'positive'} className="h-5">
                              {s.result.shortfallMinor > 0 ? `Short ${fmt(s.result.shortfallMinor)}` : 'No shortfall'}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Load ${s.name} into the simulator`}
                            title="Load these assumptions"
                            onClick={() => onLoad(s)}
                          >
                            <Download className="size-4" />
                          </Button>
                          <Button size="icon-sm" variant="ghost" aria-label={`Delete ${s.name}`} title="Delete" onClick={() => setToDelete(s)}>
                            <Trash className="size-4" />
                          </Button>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
          {scenarios.length > 0 && compared.length < 2 && (
            <p className="text-xs text-fg-subtle">Tick two or three saved scenarios to compare them side by side.</p>
          )}
        </CardBody>
      </Card>

      <AnimatePresence>
        {compared.length >= 2 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <Card>
              <CardHeader
                icon={<GitCompareArrows />}
                title="Scenario comparison"
                description={<TrustLabel>Figures as saved · recalculate by loading a scenario</TrustLabel>}
                action={
                  <Button size="xs" variant="ghost" onClick={() => setSelected([])}>
                    Clear
                  </Button>
                }
              />
              <div className="scrollbar-thin overflow-x-auto px-5 pb-5 pt-4 sm:px-6">
                <table className="w-full min-w-[520px] text-left text-[13px]">
                  <caption className="sr-only">Comparison of saved scenarios</caption>
                  <thead>
                    <tr className="border-b border-line text-xs text-fg-subtle">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Measure
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium">
                        Baseline (now)
                      </th>
                      {compared.map((s) => (
                        <th key={s.id} scope="col" className="max-w-40 truncate py-2 pr-3 font-semibold text-fg">
                          {s.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {[
                      { label: 'Transfer date', get: (r: Scenario['result']) => date(r.transferDate) },
                      { label: 'Net received', get: (r: Scenario['result']) => fmt(r.transferNetMinor) },
                      { label: 'Obligations on time', get: (r: Scenario['result']) => `${r.obligationsCovered} / ${r.obligationsTotal}` },
                      { label: 'Lowest balance', get: (r: Scenario['result']) => fmt(r.lowestBalanceMinor) },
                      { label: 'Shortfall', get: (r: Scenario['result']) => (r.shortfallMinor ? fmt(r.shortfallMinor) : 'None'), flag: (r: Scenario['result']) => r.shortfallMinor > 0 },
                      { label: 'Savings on schedule', get: (r: Scenario['result']) => `${fmt(r.savingsCoveredMinor)} / ${fmt(r.savingsPlannedMinor)}` },
                      { label: 'End balance', get: (r: Scenario['result']) => fmt(r.projectedEndMinor) },
                    ].map((row) => (
                      <tr key={row.label}>
                        <th scope="row" className="py-2.5 pr-3 font-medium text-fg-muted">
                          {row.label}
                        </th>
                        <td className="tabular py-2.5 pr-3 text-fg-muted">{row.get(toSnapshot(baseline))}</td>
                        {compared.map((s) => (
                          <td key={s.id} className={cn('tabular py-2.5 pr-3 font-semibold', row.flag?.(s.result) ? 'text-caution' : 'text-fg')}>
                            {row.get(s.result)}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <th scope="row" className="py-2.5 pr-3 font-medium text-fg-muted">
                        Delay assumed
                      </th>
                      <td className="tabular py-2.5 pr-3 text-fg-muted">None</td>
                      {compared.map((s) => (
                        <td key={s.id} className="tabular py-2.5 pr-3 text-fg">
                          {s.assumptions.delayDays ? `+${s.assumptions.delayDays} days` : 'None'}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this scenario?"
        loading={del.isPending}
        description={
          toDelete && (
            <>
              The saved scenario <strong className="text-fg">{toDelete.name}</strong> will be removed. Your household records are not affected.
            </>
          )
        }
        onConfirm={() =>
          toDelete &&
          del.mutate(toDelete.id, {
            onSuccess: () => {
              setSelected((sel) => sel.filter((x) => x !== toDelete.id));
              setToDelete(null);
            },
          })
        }
      />
    </>
  );
}
