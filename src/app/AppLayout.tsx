import { AppShell } from '@/components/layout/AppShell';
import { NewMenu } from '@/components/layout/NewMenu';
import { NotificationCenter } from '@/components/layout/NotificationCenter';
import { QuickActionsProvider } from './QuickActions';

/** Authenticated-area layout. Round 1 has no real authentication; every visitor uses the demo household. */
export function AppLayout() {
  return (
    <QuickActionsProvider>
      <AppShell
        topbarActions={
          <>
            <NewMenu />
            <NotificationCenter />
          </>
        }
      />
    </QuickActionsProvider>
  );
}
