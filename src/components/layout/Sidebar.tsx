import { Link, NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpLeft, FlaskConical, House, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Logo, LogoMark } from './Logo';
import { NAV_GROUPS, NAV_ITEMS, navItemFor, type NavItem } from './nav';
import { useHouseholdContext } from '@/hooks/useHousehold';
import { cn } from '@/lib/cn';

interface NavListProps {
  collapsed?: boolean;
  onNavigate?: () => void;
  layoutGroup: string;
  /** Show the one-line description under each label (phone menu). */
  detailed?: boolean;
}

export function NavList({ collapsed, onNavigate, layoutGroup, detailed }: NavListProps) {
  const { pathname } = useLocation();
  const active = navItemFor(pathname);
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => {
        const items = NAV_ITEMS.filter((n) => n.group === group);
        if (items.length === 0) return null;
        return (
          <div key={group}>
            {!collapsed && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">{group}</p>}
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => (
                <li key={item.to}>
                  <NavEntry item={item} active={active?.to === item.to} collapsed={collapsed} onNavigate={onNavigate} layoutGroup={layoutGroup} detailed={detailed} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function NavEntry({
  item,
  active,
  collapsed,
  onNavigate,
  layoutGroup,
  detailed,
}: {
  item: NavItem;
  active: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
  layoutGroup: string;
  detailed?: boolean;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      title={collapsed ? item.label : item.description}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-[11px] text-[14.5px] font-medium transition-colors',
        detailed ? 'min-h-14 py-2' : 'h-11',
        collapsed ? 'justify-center px-0' : 'px-3',
        active ? 'text-primary' : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
      )}
    >
      {active && (
        <motion.span
          layoutId={`nav-active-${layoutGroup}`}
          className="absolute inset-0 rounded-[11px] bg-primary-soft"
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      )}
      {active && !collapsed && (
        <motion.span layoutId={`nav-bar-${layoutGroup}`} className="absolute -left-3 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" />
      )}
      <Icon className="relative size-[18px] shrink-0 transition-transform group-hover:scale-105" aria-hidden />
      {!collapsed && (
        <span className="relative min-w-0">
          <span className="block truncate">{item.label}</span>
          {detailed && <span className="block truncate text-xs font-normal text-fg-subtle">{item.description}</span>}
        </span>
      )}
    </NavLink>
  );
}

/** Link back to the public Home page — deliberately different from the Dashboard. */
export function HomeLink({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      title="Go to the Home page"
      aria-label={collapsed ? 'Home page' : undefined}
      className={cn(
        'flex h-11 items-center gap-3 rounded-[11px] border border-line bg-surface text-[14.5px] font-medium text-fg shadow-xs transition-colors hover:border-primary/40 hover:text-primary',
        collapsed ? 'justify-center' : 'px-3',
      )}
    >
      <House className="size-[18px] shrink-0" aria-hidden />
      {!collapsed && (
        <span className="flex flex-1 items-center justify-between">
          Home page <ArrowUpLeft className="size-4 text-fg-subtle" aria-hidden />
        </span>
      )}
    </Link>
  );
}

export function HouseholdCard({ collapsed }: { collapsed?: boolean }) {
  const { data } = useHouseholdContext();
  const name = data?.household.name ?? 'Household';
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  if (collapsed) {
    return (
      <div className="mx-auto grid size-10 place-items-center rounded-xl bg-navy font-display text-xs font-bold text-white" title={name}>
        {initials}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface-2/60 p-2.5">
      <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-navy font-display text-xs font-bold text-white dark:bg-primary-soft dark:text-primary">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-fg">{name}</p>
        <p className="truncate text-xs text-fg-subtle">
          {data ? `${data.household.city} · ${data.household.baseCurrency}` : 'Loading…'}
        </p>
      </div>
    </div>
  );
}

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 264 }}
      transition={{ type: 'spring', stiffness: 380, damping: 40 }}
      className="no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface lg:flex"
    >
      <div className={cn('flex h-16 items-center', collapsed ? 'justify-center' : 'px-5')}>
        <NavLink to="/dashboard" aria-label="ArthoGyan overview">
          {collapsed ? <LogoMark /> : <Logo />}
        </NavLink>
      </div>
      <div className={cn('space-y-2 pb-4', collapsed ? 'px-3' : 'px-4')}>
        <HouseholdCard collapsed={collapsed} />
        <HomeLink collapsed={collapsed} />
      </div>
      <div className={cn('scrollbar-thin min-h-0 flex-1 overflow-y-auto pb-4', collapsed ? 'px-3' : 'px-4')}>
        <NavList collapsed={collapsed} layoutGroup="desktop" />
      </div>
      <div className={cn('border-t border-line py-3', collapsed ? 'px-3' : 'px-4')}>
        {!collapsed && (
          <div className="mb-3 rounded-[14px] bg-caution-soft p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-caution">
              <FlaskConical className="size-3.5" aria-hidden /> Demo workspace
            </p>
            <p className="mt-1 text-xs leading-4 text-fg-muted">A sample family with made-up figures. Nothing here is real money.</p>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            'flex h-9 w-full items-center gap-2.5 rounded-[10px] text-[13px] font-medium text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg',
            collapsed ? 'justify-center' : 'px-3',
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          {!collapsed && 'Collapse'}
        </button>
      </div>
    </motion.aside>
  );
}
