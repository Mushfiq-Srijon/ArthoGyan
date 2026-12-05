import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { RouteErrorPage } from '@/features/misc/RouteErrorPage';
import { RouteFallback } from './RouteFallback';

/** Lazily loads a named export so each screen ships in its own chunk. */
const lazyNamed = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const LandingPage = lazyNamed(() => import('@/features/landing/LandingPage'), 'LandingPage');
const DemoEntryPage = lazyNamed(() => import('@/features/auth/DemoEntryPage'), 'DemoEntryPage');
const HelpPage = lazyNamed(() => import('@/features/help/HelpPage'), 'HelpPage');
const AppLayout = lazyNamed(() => import('./AppLayout'), 'AppLayout');
const DashboardPage = lazyNamed(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage');
const RemittancesPage = lazyNamed(() => import('@/features/remittances/RemittancesPage'), 'RemittancesPage');
const ExpensesPage = lazyNamed(() => import('@/features/expenses/ExpensesPage'), 'ExpensesPage');
const BudgetPage = lazyNamed(() => import('@/features/budget/BudgetPage'), 'BudgetPage');
const SimulatorPage = lazyNamed(() => import('@/features/simulator/SimulatorPage'), 'SimulatorPage');
const GoalsPage = lazyNamed(() => import('@/features/goals/GoalsPage'), 'GoalsPage');
const AssistantPage = lazyNamed(() => import('@/features/assistant/AssistantPage'), 'AssistantPage');
const ReportsPage = lazyNamed(() => import('@/features/reports/ReportsPage'), 'ReportsPage');
const SenderViewPage = lazyNamed(() => import('@/features/sender/SenderViewPage'), 'SenderViewPage');
const SettingsPage = lazyNamed(() => import('@/features/settings/SettingsPage'), 'SettingsPage');

const page = (el: ReactNode) => <Suspense fallback={<RouteFallback />}>{el}</Suspense>;
const blank = (el: ReactNode) => <Suspense fallback={<div className="min-h-dvh bg-bg" />}>{el}</Suspense>;

export const router = createBrowserRouter([
  { path: '/', element: blank(<LandingPage />), errorElement: <RouteErrorPage /> },
  { path: '/login', element: blank(<DemoEntryPage />), errorElement: <RouteErrorPage /> },
  { path: '/help', element: blank(<HelpPage />), errorElement: <RouteErrorPage /> },
  {
    element: blank(<AppLayout />),
    errorElement: <RouteErrorPage />,
    children: [
      {
        // Page-level errors render inside the shell so navigation stays available.
        errorElement: <RouteErrorPage inline />,
        children: [
          { path: '/dashboard', element: page(<DashboardPage />) },
          { path: '/remittances', element: page(<RemittancesPage />) },
          { path: '/expenses', element: page(<ExpensesPage />) },
          { path: '/budget', element: page(<BudgetPage />) },
          { path: '/simulator', element: page(<SimulatorPage />) },
          { path: '/goals', element: page(<GoalsPage />) },
          { path: '/assistant', element: page(<AssistantPage />) },
          { path: '/reports', element: page(<ReportsPage />) },
          { path: '/sender-view', element: page(<SenderViewPage />) },
          { path: '/settings', element: page(<SettingsPage />) },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
