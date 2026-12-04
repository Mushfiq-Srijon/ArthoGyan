import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, Receipt, Send } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  description: string;
  group: 'Plan' | 'Records' | 'Insights' | 'Account';
  /** Shown in the phone bottom bar. */
  mobilePrimary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, description: 'Household position at a glance', group: 'Plan', mobilePrimary: true },
  { to: '/remittances', label: 'Remittances', icon: Send, description: 'Received and expected transfers', group: 'Records', mobilePrimary: true },
  { to: '/expenses', label: 'Expenses', icon: Receipt, description: 'Bills, obligations and spending', group: 'Records', mobilePrimary: true },
];

export const NAV_GROUPS: NavItem['group'][] = ['Plan', 'Records', 'Insights', 'Account'];

export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
}
