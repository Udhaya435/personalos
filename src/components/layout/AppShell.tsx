import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { NotificationDrawer } from './NotificationDrawer';
import { ShortcutsModal } from './ShortcutsModal';
import { AccessKeyGate } from './AccessKeyGate';
import { CommandPalette } from '@/components/tasks/CommandPalette';
import { QuickCreateModal } from '@/components/tasks/QuickCreateModal';
import { TaskDetailDrawer } from '@/components/tasks/TaskDetailDrawer';
import { GlobalInboxWidget } from '@/components/os/GlobalInboxWidget';
import { MobileBottomNav } from './MobileBottomNav';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

export function AppShell() {
  useKeyboardShortcuts();

  return (
    <div className="flex h-full w-full overflow-hidden bg-canvas text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24 md:px-6 md:py-5 md:pb-6">
          <div className="mx-auto max-w-[1380px]">
            <Outlet />
          </div>
        </main>
      </div>

      <MobileBottomNav />

      {/* Global Overlays */}
      <CommandPalette />
      <QuickCreateModal />
      <TaskDetailDrawer />
      <NotificationDrawer />
      <ShortcutsModal />
      <AccessKeyGate />
      <GlobalInboxWidget />
    </div>
  );
}
