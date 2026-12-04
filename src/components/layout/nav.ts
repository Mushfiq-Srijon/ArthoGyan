import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard } from 'lucide-react';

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
];

export const NAV_GROUPS: NavItem['group'][] = ['Plan', 'Records', 'Insights', 'Account'];

export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
}
