import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { LandingPage } from '@/features/landing/LandingPage';
import { DemoEntryPage } from '@/features/auth/DemoEntryPage';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { RouteFallback } from './RouteFallback';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const RemittancesPage = lazy(() => import('@/features/remittances/RemittancesPage').then((m) => ({ default: m.RemittancesPage })));
const ExpensesPage = lazy(() => import('@/features/expenses/ExpensesPage').then((m) => ({ default: m.ExpensesPage })));
const BudgetPage = lazy(() => import('@/features/budget/BudgetPage').then((m) => ({ default: m.BudgetPage })));
const SimulatorPage = lazy(() => import('@/features/simulator/SimulatorPage').then((m) => ({ default: m.SimulatorPage })));
const GoalsPage = lazy(() => import('@/features/goals/GoalsPage').then((m) => ({ default: m.GoalsPage })));
const AssistantPage = lazy(() => import('@/features/assistant/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SenderViewPage = lazy(() => import('@/features/sender/SenderViewPage').then((m) => ({ default: m.SenderViewPage })));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const page = (el: ReactNode) => <Suspense fallback={<RouteFallback />}>{el}</Suspense>;

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <DemoEntryPage /> },
  {
    element: <AppLayout />,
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
  { path: '*', element: <NotFoundPage /> },
]);
