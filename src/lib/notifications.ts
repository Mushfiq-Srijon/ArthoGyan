import type { AppSettings, Expense, ISODate, Remittance, SavingsGoal } from '@/types/domain';
import { daysBetween } from './dates';
import { isPaid } from './finance/ledger';
import { goalProgress } from './finance/goals';

export type NotificationTone = 'negative' | 'caution' | 'info' | 'positive';
export type NotificationKind = 'overdue' | 'due-soon' | 'delayed' | 'arriving' | 'received' | 'goal';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  tone: NotificationTone;
  title: string;
  body: string;
  date: ISODate;
  href: string;
}

interface Fmt {
  money: (m: { amountMinor: number; currency: Remittance['sent']['currency'] }) => string;
  date: (d: ISODate) => string;
}

/**
 * In-app notifications derived deterministically from household records.
 * Round 1 has no push/email channel; preferences control which kinds appear.
 */
export function deriveNotifications(
  today: ISODate,
  remittances: Remittance[],
  expenses: Expense[],
  goals: SavingsGoal[],
  prefs: AppSettings['notifications'],
  f: Fmt,
): AppNotification[] {
  const out: AppNotification[] = [];

  if (prefs.overdueBills || prefs.upcomingBills) {
    for (const e of expenses) {
      if (isPaid(e)) continue;
      const diff = daysBetween(today, e.dueDate);
      if (diff < 0 && prefs.overdueBills) {
        out.push({
          id: `overdue-${e.id}`,
          kind: 'overdue',
          tone: 'negative',
          title: `${e.title} is overdue`,
          body: `${f.money(e.amount)} was due ${f.date(e.dueDate)}.`,
          date: e.dueDate,
          href: '/expenses',
        });
      } else if (diff >= 0 && diff <= 3 && prefs.upcomingBills) {
        out.push({
          id: `due-${e.id}`,
          kind: 'due-soon',
          tone: 'caution',
          title: `${e.title} due ${diff === 0 ? 'today' : diff === 1 ? 'tomorrow' : `in ${diff} days`}`,
          body: `${f.money(e.amount)} due ${f.date(e.dueDate)}.`,
          date: e.dueDate,
          href: '/expenses',
        });
      }
    }
  }

  if (prefs.remittanceUpdates) {
    for (const r of remittances) {
      if (r.status === 'delayed') {
        out.push({
          id: `delayed-${r.id}-${r.expectedDate}`,
          kind: 'delayed',
          tone: 'caution',
          title: `Transfer from ${r.senderLabel} is delayed`,
          body: `Now estimated ${f.date(r.expectedDate)}${r.originalExpectedDate ? ` (was ${f.date(r.originalExpectedDate)})` : ''}. Not counted as cash until it arrives.`,
          date: r.originalExpectedDate ?? r.expectedDate,
          href: `/remittances?view=${r.id}`,
        });
      } else if (r.status === 'expected') {
        const diff = daysBetween(today, r.expectedDate);
        if (diff >= 0 && diff <= 3)
          out.push({
            id: `arriving-${r.id}-${r.expectedDate}`,
            kind: 'arriving',
            tone: 'info',
            title: `Transfer expected ${diff === 0 ? 'today' : `in ${diff} day${diff === 1 ? '' : 's'}`}`,
            body: `${f.money(r.sent)} from ${r.senderLabel}, estimated ${f.date(r.expectedDate)}.`,
            date: r.expectedDate,
            href: `/remittances?view=${r.id}`,
          });
      } else if (r.status === 'received' && r.receivedDate && r.received) {
        const diff = daysBetween(r.receivedDate, today);
        if (diff >= 0 && diff <= 3)
          out.push({
            id: `received-${r.id}`,
            kind: 'received',
            tone: 'positive',
            title: `Received ${f.money(r.received)}`,
            body: `Transfer from ${r.senderLabel} arrived ${f.date(r.receivedDate)}.`,
            date: r.receivedDate,
            href: `/remittances?view=${r.id}`,
          });
      }
    }
  }

  if (prefs.goalReminders) {
    for (const g of goals) {
      const p = goalProgress(g, today);
      if (p.health === 'needs-adjustment')
        out.push({
          id: `goal-${g.id}-${g.plannedContribution.amountMinor}-${g.targetDate}`,
          kind: 'goal',
          tone: 'info',
          title: `${g.name} needs a plan adjustment`,
          body: `About ${f.money({ amountMinor: p.requiredMonthlyMinor, currency: g.target.currency })}/month is needed to reach it on time.`,
          date: today,
          href: '/goals',
        });
    }
  }

  const rank: Record<NotificationTone, number> = { negative: 0, caution: 1, info: 2, positive: 3 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone] || b.date.localeCompare(a.date));
}
