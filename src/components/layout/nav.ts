import type { LucideIcon } from 'lucide-react';
import { ClipboardList, Eye, FileText, FlaskConical, LayoutDashboard, LifeBuoy, Receipt, Send, Settings, Sparkles, Target } from 'lucide-react';

export type NavGroup = 'Everyday' | 'Plan ahead' | 'Understand' | 'Account';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** One plain sentence: shown under the label in menus. */
  description: string;
  group: NavGroup;
  /** Shown in the phone bottom bar. */
  mobilePrimary?: boolean;
  /** Short label for the phone bottom bar. */
  short?: string;
}

/**
 * Navigation in plain English, grouped by how often families need each page:
 * everyday tasks first, planning tools next, then understanding and account.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', short: 'Dashboard', icon: LayoutDashboard, description: 'Your family’s money today', group: 'Everyday', mobilePrimary: true },
  { to: '/remittances', label: 'Money from abroad', short: 'Money in', icon: Send, description: 'Transfers received or still coming', group: 'Everyday', mobilePrimary: true },
  { to: '/expenses', label: 'Bills & expenses', short: 'Bills', icon: Receipt, description: 'What is paid and what is due', group: 'Everyday', mobilePrimary: true },
  { to: '/simulator', label: 'What-if check', short: 'What if', icon: FlaskConical, description: 'What if money comes late or less?', group: 'Plan ahead', mobilePrimary: true },
  { to: '/budget', label: 'Monthly plan', icon: ClipboardList, description: 'Plan this month’s money', group: 'Plan ahead' },
  { to: '/goals', label: 'Savings goals', icon: Target, description: 'Save for things that matter', group: 'Plan ahead' },
  { to: '/assistant', label: 'Ask the assistant', icon: Sparkles, description: 'Questions answered simply (demo)', group: 'Understand' },
  { to: '/reports', label: 'Reports', icon: FileText, description: 'Monthly summaries to keep or print', group: 'Understand' },
  { to: '/sender-view', label: 'Family abroad view', icon: Eye, description: 'What the sender abroad sees', group: 'Understand' },
  { to: '/settings', label: 'Settings', icon: Settings, description: 'Text size, colours and data', group: 'Account' },
  { to: '/help', label: 'Help & guide', icon: LifeBuoy, description: 'Step-by-step instructions', group: 'Account' },
];

export const NAV_GROUPS: NavGroup[] = ['Everyday', 'Plan ahead', 'Understand', 'Account'];

export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
}
