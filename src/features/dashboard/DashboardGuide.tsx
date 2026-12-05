import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ClipboardList,
  Eye,
  FileText,
  FlaskConical,
  LifeBuoy,
  Receipt,
  Send,
  Settings,
  Sparkles,
  Sun,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { DashboardSummary } from '@/types/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Display';
import { useQuickActions } from '@/app/QuickActions';
import { useFormat } from '@/hooks/useHousehold';
import { obligationState } from '@/lib/finance/ledger';
import { daysBetween } from '@/lib/dates';
import { cn } from '@/lib/cn';
import { useGettingStarted } from './gettingStarted';

/** The family’s situation in two or three plain sentences — the first thing a user reads. */
export function TodaySummary({ data }: { data: DashboardSummary }) {
  const { base, date, today } = useFormat();
  const next = data.pendingTransfers[0];
  const dueWeek = data.upcoming.filter((e) => {
    const d = daysBetween(today, e.dueDate);
    return d >= 0 && d <= 7;
  });
  const late = data.upcoming.filter((e) => obligationState(e, today) === 'overdue');
  const dueTotal = dueWeek.reduce((s, e) => s + e.amount.amountMinor, 0);

  return (
    <Card className="flex flex-col gap-4 border-primary/20 bg-primary-soft/40 p-5 sm:flex-row sm:items-start">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface text-caution-strong shadow-xs" aria-hidden>
        <Sun className="size-6" />
      </span>
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold text-fg">Your family today</h2>
        <p className="mt-1 text-[16px] leading-7 text-fg">
          You have <strong className="tabular">{base(data.availableBalance.amountMinor)}</strong> available now.{' '}
          {next ? (
            <>
              <strong className="tabular">{base(next.received?.amountMinor ?? 0)}</strong> from {next.senderLabel} is still coming
              {next.status === 'delayed' ? <> — it is <strong className="text-caution">late</strong>, now expected {date(next.expectedDate, 'day')}</> : <>, expected {date(next.expectedDate, 'day')}</>}.{' '}
            </>
          ) : (
            'No money from abroad is expected right now. '
          )}
          {dueWeek.length > 0 ? (
            <>
              <strong>
                {dueWeek.length} bill{dueWeek.length === 1 ? '' : 's'}
              </strong>{' '}
              ({base(dueTotal)}) {dueWeek.length === 1 ? 'is' : 'are'} due in the next 7 days
            </>
          ) : (
            'No bills are due in the next 7 days'
          )}
          {late.length > 0 ? (
            <>
              , and <strong className="text-negative">{late.length} {late.length === 1 ? 'is' : 'are'} late</strong>.
            </>
          ) : (
            '.'
          )}
        </p>
      </div>
    </Card>
  );
}

interface Service {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  run: () => void;
}

/** bKash-style service grid: big, labelled actions for everyday tasks, smaller tiles for the rest. */
export function ServicesGrid() {
  const navigate = useNavigate();
  const { openRemittance, openExpense, openGoal } = useQuickActions();
  const { markDone } = useGettingStarted();

  const primary: Service[] = [
    { id: 'money', label: 'Add money from abroad', hint: 'Received or still coming', icon: Send, run: () => (markDone('money'), openRemittance()) },
    { id: 'bill', label: 'Add a bill', hint: 'Rent, school, groceries…', icon: Receipt, run: () => (markDone('bill'), openExpense()) },
    { id: 'whatif', label: 'Check what if', hint: 'Money late or smaller?', icon: FlaskConical, run: () => (markDone('whatif'), navigate('/simulator')) },
    { id: 'goal', label: 'Save for a goal', hint: 'Eid, college, emergency', icon: Target, run: () => openGoal() },
  ];
  const more: Service[] = [
    { id: 'plan', label: 'Monthly plan', hint: 'Plan this month', icon: ClipboardList, run: () => navigate('/budget') },
    { id: 'ask', label: 'Ask the assistant', hint: 'Simple answers', icon: Sparkles, run: () => navigate('/assistant') },
    { id: 'reports', label: 'Reports', hint: 'Print or save', icon: FileText, run: () => navigate('/reports') },
    { id: 'family', label: 'Family abroad view', hint: 'What they see', icon: Eye, run: () => navigate('/sender-view') },
    { id: 'settings', label: 'Settings', hint: 'Text size, colours', icon: Settings, run: () => navigate('/settings') },
    { id: 'help', label: 'Help & guide', hint: 'Step by step', icon: LifeBuoy, run: () => (markDone('guide'), navigate('/help')) },
  ];

  return (
    <section aria-labelledby="services-h">
      <h2 id="services-h" className="mb-3 text-lg font-semibold text-fg">
        What do you want to do?
      </h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {primary.map((s, i) => (
          <motion.li key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <motion.button
              type="button"
              onClick={s.run}
              whileTap={{ scale: 0.97 }}
              className="group flex h-full w-full flex-col items-center gap-2.5 rounded-card border border-line bg-surface px-3 py-5 text-center shadow-xs transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-sm 2xl:flex-row 2xl:px-4 2xl:text-left"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-fg shadow-sm transition-transform group-hover:scale-105" aria-hidden>
                <s.icon className="size-6" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-5 text-fg">{s.label}</span>
                <span className="mt-0.5 block text-[13px] text-fg-muted">{s.hint}</span>
              </span>
            </motion.button>
          </motion.li>
        ))}
      </ul>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="More services">
        {more.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={s.run}
              title={s.hint}
              className="flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border border-transparent px-1 py-3 text-center transition-colors hover:border-line hover:bg-surface"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary" aria-hidden>
                <s.icon className="size-5" />
              </span>
              <span className="text-[13px] font-medium leading-4 text-fg">{s.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** First-visit checklist that teaches the main tasks by doing them. */
export function GettingStarted() {
  const navigate = useNavigate();
  const { openRemittance, openExpense } = useQuickActions();
  const { done, hidden, markDone, setHidden } = useGettingStarted();

  const steps = [
    { id: 'look', label: 'Look at your money today', detail: 'You are doing it now — the cards below show your money.', action: null as null | (() => void), cta: '' },
    { id: 'money', label: 'Record money from abroad', detail: 'Add a transfer that arrived or is still coming.', action: () => openRemittance(), cta: 'Add money' },
    { id: 'bill', label: 'Add a bill', detail: 'For example rent, school fees or electricity.', action: () => openExpense(), cta: 'Add a bill' },
    { id: 'whatif', label: 'Check what happens if money is late', detail: 'Try “2 weeks late” in the What-if check.', action: () => navigate('/simulator'), cta: 'Try it' },
    { id: 'guide', label: 'Read the user guide', detail: 'Short, step-by-step instructions for every page.', action: () => navigate('/help'), cta: 'Open guide' },
  ];
  const isDone = (id: string) => id === 'look' || done.includes(id);
  const count = steps.filter((s) => isDone(s.id)).length;

  return (
    <AnimatePresence initial={false}>
      {!hidden && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-fg">
                  <BookOpen className="size-5 text-primary" aria-hidden /> New here? Start with these steps
                </h2>
                <p className="mt-0.5 text-[14px] text-fg-muted">
                  {count} of {steps.length} done. Each step takes less than a minute.
                </p>
              </div>
              <Button variant="ghost" size="sm" leftIcon={<X className="size-4" />} onClick={() => setHidden(true)}>
                Hide
              </Button>
            </div>
            <ProgressBar className="mt-3" value={(count / steps.length) * 100} tone="positive" label={`${count} of ${steps.length} steps done`} size="sm" />
            <ol className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-5">
              {steps.map((s, i) => {
                const ok = isDone(s.id);
                return (
                  <li key={s.id} className={cn('flex flex-col rounded-2xl border p-3.5', ok ? 'border-positive/25 bg-positive-soft/60' : 'border-line bg-surface-2/40')}>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn('grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold', ok ? 'bg-positive-strong text-white dark:text-[#04201c]' : 'bg-surface-3 text-fg-muted')}
                        aria-hidden
                      >
                        {ok ? <Check className="size-4" /> : i + 1}
                      </span>
                      <span className="text-[14px] font-semibold leading-5 text-fg">
                        {s.label}
                        <span className="sr-only">{ok ? ' (done)' : ' (not done yet)'}</span>
                      </span>
                    </div>
                    <p className="mt-1.5 flex-1 text-[13px] leading-5 text-fg-muted">{s.detail}</p>
                    {s.action && !ok && (
                      <Button
                        size="sm"
                        variant="soft"
                        className="mt-2.5 w-full"
                        onClick={() => {
                          markDone(s.id);
                          s.action?.();
                        }}
                      >
                        {s.cta}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ol>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
