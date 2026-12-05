import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FlaskConical } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileDrawer, MobileTabBar } from './MobileNav';

const COLLAPSE_KEY = 'arthogyan-sidebar-collapsed';

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Persistent label: Round 1 runs on fictional sample data only (blueprint §3). */
export function DemoBanner() {
  return (
    <div className="no-print relative z-40 bg-navy text-white">
      <div className="mx-auto flex max-w-[1360px] items-center justify-center gap-2 px-4 py-1.5 text-center text-xs sm:px-6">
        <FlaskConical className="size-3.5 shrink-0 text-[#5eead4]" aria-hidden />
        <p>
          <span className="font-semibold">Demo</span>
          <span className="opacity-80"> · You are viewing a sample family. Nothing here is real money, and no bank or AI service is connected.</span>
        </p>
      </div>
    </div>
  );
}

export function AppShell({ topbarActions, overlays }: { topbarActions?: ReactNode; overlays?: ReactNode }) {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const outlet = useOutlet();

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-bg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-fg"
      >
        Skip to content
      </a>
      <DemoBanner />
      <div className="flex">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenMenu={() => setDrawer(true)} actions={topbarActions} />
          <main id="main" className="mx-auto w-full max-w-[1360px] flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <MobileTabBar onMore={() => setDrawer(true)} />
      <MobileDrawer open={drawer} onOpenChange={setDrawer} />
      {overlays}
    </div>
  );
}
