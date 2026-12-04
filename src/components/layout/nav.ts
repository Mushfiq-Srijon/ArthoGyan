import type { LucideIcon } from 'lucide-react';
import { ClipboardList, Eye, FileText, FlaskConical, LayoutDashboard, Receipt, Send, Settings, Sparkles, Target } from 'lucide-react';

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
  { to: '/budget', label: 'Budget', icon: ClipboardList, description: 'Monthly plan and allocations', group: 'Plan' },
  { to: '/simulator', label: 'Simulator', icon: FlaskConical, description: 'Test late or smaller transfers', group: 'Plan', mobilePrimary: true },
  { to: '/goals', label: 'Savings goals', icon: Target, description: 'Targets, progress and feasibility', group: 'Plan' },
  { to: '/remittances', label: 'Remittances', icon: Send, description: 'Received and expected transfers', group: 'Records', mobilePrimary: true },
  { to: '/expenses', label: 'Expenses', icon: Receipt, description: 'Bills, obligations and spending', group: 'Records', mobilePrimary: true },
  { to: '/assistant', label: 'AI assistant', icon: Sparkles, description: 'Plain-language explanations (demo)', group: 'Insights' },
  { to: '/reports', label: 'Reports', icon: FileText, description: 'Trends, history and export', group: 'Insights' },
  { to: '/sender-view', label: 'Sender view', icon: Eye, description: 'What a family member abroad sees', group: 'Insights' },
  { to: '/settings', label: 'Settings', icon: Settings, description: 'Profile, preferences and data', group: 'Account' },
];

export const NAV_GROUPS: NavItem['group'][] = ['Plan', 'Records', 'Insights', 'Account'];

export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((n) => pathname === n.to || pathname.startsWith(`${n.to}/`));
}
