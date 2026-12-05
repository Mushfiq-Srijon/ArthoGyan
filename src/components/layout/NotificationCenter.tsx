import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BellOff, CalendarClock, CircleCheck, CircleExclamationPoint, Hourglass, Send, Target, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Menu';
import { useFormat, useSettings, useUpdateSettings } from '@/hooks/useHousehold';
import { useRemittances } from '@/features/remittances/hooks';
import { useExpenses } from '@/features/expenses/hooks';
import { useGoals } from '@/features/goals/hooks';
import { deriveNotifications, type AppNotification, type NotificationKind } from '@/lib/notifications';
import { DEFAULT_SETTINGS } from '@/data/seed';
import type { SavingsGoal } from '@/types/domain';
import { cn } from '@/lib/cn';
import { NAV_ITEMS } from './nav';

const ICONS: Record<NotificationKind, typeof Bell> = {
  overdue: CircleExclamationPoint,
  'due-soon': CalendarClock,
  delayed: Hourglass,
  arriving: Send,
  received: CircleCheck,
  goal: Target,
};

const TONE_CLS = {
  negative: 'bg-negative-soft text-negative',
  caution: 'bg-caution-soft text-caution',
  info: 'bg-info-soft text-info',
  positive: 'bg-positive-soft text-positive',
};

const NO_GOALS: SavingsGoal[] = [];

export function NotificationCenter() {
  const goals = useGoals().data ?? NO_GOALS;
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { money, date, today } = useFormat();
  const settings = useSettings().data ?? DEFAULT_SETTINGS;
  const update = useUpdateSettings();
  const remittances = useRemittances().data;
  const expenses = useExpenses().data;

  const items = useMemo(() => {
    if (!remittances || !expenses) return [];
    const all = deriveNotifications(today, remittances, expenses, goals, settings.notifications, { money, date: (d) => date(d, 'day') });
    return all.filter((n) => !settings.dismissedNotificationIds.includes(n.id));
  }, [remittances, expenses, goals, settings.notifications, settings.dismissedNotificationIds, today, money, date]);

  const unread = items.filter((n) => !settings.readNotificationIds.includes(n.id)).length;
  const hasSettings = NAV_ITEMS.some((n) => n.to === '/settings');

  const markRead = (ids: string[]) => update.mutate({ readNotificationIds: [...new Set([...settings.readNotificationIds, ...ids])] });
  const dismiss = (id: string) => update.mutate({ dismissedNotificationIds: [...settings.dismissedNotificationIds, id] });

  function openItem(n: AppNotification) {
    markRead([n.id]);
    setOpen(false);
    navigate(n.href);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="relative flex h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-control text-[10px] font-semibold text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg data-[state=open]:bg-surface-2 data-[state=open]:text-fg sm:h-10"
        aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}
        title="Alerts"
      >
        <Bell className="size-[18px]" aria-hidden />
        <span className="sm:hidden" aria-hidden>
          Alerts
        </span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              key={unread}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 600, damping: 22 }}
              className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-negative px-1 text-[10px] font-bold leading-none text-white ring-2 ring-bg dark:text-[#1a0806]"
            >
              {unread}
            </motion.span>
          )}
        </AnimatePresence>
      </PopoverTrigger>
      <PopoverContent className="w-[min(380px,calc(100vw-24px))] overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-fg">Alerts</p>
            <p className="text-xs text-fg-subtle">{unread ? `${unread} unread` : 'You’re all caught up'}</p>
          </div>
          {unread > 0 && (
            <button type="button" onClick={() => markRead(items.map((n) => n.id))} className="rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary-soft">
              Mark all read
            </button>
          )}
        </div>
        <div className="scrollbar-thin max-h-[min(420px,60dvh)] overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <BellOff className="size-6 text-fg-subtle" aria-hidden />
              <p className="mt-2 text-sm font-medium text-fg">No alerts right now</p>
              <p className="mt-1 text-xs text-fg-subtle">Late bills, delayed money from abroad and goal reminders will appear here.</p>
            </div>
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {items.map((n) => {
                  const Icon = ICONS[n.kind];
                  const isUnread = !settings.readNotificationIds.includes(n.id);
                  return (
                    <motion.li
                      key={n.id}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 24, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="group relative border-b border-line last:border-0"
                    >
                      <button type="button" onClick={() => openItem(n)} className={cn('flex w-full gap-3 px-4 py-3 pr-10 text-left transition-colors hover:bg-surface-2', isUnread && 'bg-primary-soft/40')}>
                        <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', TONE_CLS[n.tone])} aria-hidden>
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-fg">
                            {isUnread && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                            {n.title}
                          </span>
                          <span className="mt-0.5 block text-xs leading-4 text-fg-muted">{n.body}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => dismiss(n.id)}
                        className="absolute right-2 top-2.5 grid size-7 place-items-center rounded-md text-fg-subtle opacity-70 transition hover:bg-surface-3 hover:text-fg group-hover:opacity-100"
                        aria-label={`Dismiss: ${n.title}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-line bg-surface-2/50 px-4 py-2.5 text-[11px] text-fg-subtle">
          <span>Shown here only · no SMS or email is sent</span>
          {hasSettings && (
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => {
                setOpen(false);
                navigate('/settings#notifications');
              }}
            >
              Preferences
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
