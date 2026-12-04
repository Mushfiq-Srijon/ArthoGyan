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
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
