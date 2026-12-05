import { Ban, CalendarClock, CalendarDays, CircleCheck, CircleExclamationPoint, Clock, Hourglass } from 'lucide-react';
import { Badge, type Tone } from '@/components/ui/Badge';
import type { ObligationState, RemittanceStatus } from '@/types/domain';
import type { ReactNode } from 'react';

/** Status is conveyed by icon + text + colour, never colour alone. */
export const REMITTANCE_STATUS: Record<RemittanceStatus, { label: string; tone: Tone; icon: ReactNode; description: string }> = {
  received: { label: 'Received', tone: 'positive', icon: <CircleCheck aria-hidden />, description: 'The money has arrived. It is counted as money you have.' },
  expected: { label: 'Expected', tone: 'info', icon: <Clock aria-hidden />, description: 'Not arrived yet. It is not counted as money you have until it arrives.' },
  delayed: { label: 'Delayed', tone: 'caution', icon: <Hourglass aria-hidden />, description: 'Later than first expected. It is not counted until it arrives.' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: <Ban aria-hidden />, description: 'It will not arrive. It is left out of all totals.' },
};

export function RemittanceStatusBadge({ status }: { status: RemittanceStatus }) {
  const s = REMITTANCE_STATUS[status];
  return (
    <Badge tone={s.tone} icon={s.icon}>
      {s.label}
    </Badge>
  );
}

export const OBLIGATION_STATE: Record<ObligationState, { label: string; tone: Tone; icon: ReactNode }> = {
  paid: { label: 'Paid', tone: 'positive', icon: <CircleCheck aria-hidden /> },
  overdue: { label: 'Late', tone: 'negative', icon: <CircleExclamationPoint aria-hidden /> },
  'due-soon': { label: 'Due soon', tone: 'caution', icon: <CalendarClock aria-hidden /> },
  upcoming: { label: 'Upcoming', tone: 'neutral', icon: <CalendarDays aria-hidden /> },
};

export function ObligationBadge({ state }: { state: ObligationState }) {
  const s = OBLIGATION_STATE[state];
  return (
    <Badge tone={s.tone} icon={s.icon}>
      {s.label}
    </Badge>
  );
}
