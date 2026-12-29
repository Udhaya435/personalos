import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Calendar,
  Columns3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Lock,
  Menu,
  Settings,
  Sparkles,
  Tags,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

const MORE_ITEMS = [
  { label: 'Board', path: '/kanban', icon: Columns3 },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Calendar', path: '/calendar', icon: Calendar },
  { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  { label: 'Notes', path: '/notes', icon: FileText },
  { label: 'Automations', path: '/automations', icon: Zap },
  { label: 'Categories', path: '/categories', icon: Tags },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function MobileBottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  const { setAccessKey, setAccessKeyRequired } = useAppStore();

  const toggleInbox = () => {
    window.dispatchEvent(new CustomEvent('taskflow:toggle-inbox'));
  };

  const handleLock = () => {
    sessionStorage.removeItem('taskflow-session-key');
    setAccessKey('');
    setAccessKeyRequired(true);
    setMoreOpen(false);
  };

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 flex items-stretch justify-around border-t border-border bg-sidebar/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {[
          { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
          { label: 'Tasks', to: '/tasks', icon: ListTodo },
          { label: 'Finance', to: '/finance', icon: Wallet },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors',
                  isActive ? 'text-accent' : 'text-muted'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 left-3 right-3 h-[2px] rounded-full bg-accent" />
                  )}
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.65} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={toggleInbox}
          className="flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium text-accent active:scale-95 transition-transform"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-muted border border-accent-border">
            <Sparkles className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <span className="leading-none">Inbox</span>
        </button>

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted active:text-foreground"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.65} />
          <span>More</span>
        </button>
      </nav>

      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 z-50 bg-black/55 md:hidden"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-[14px] border-t border-border-strong bg-surface p-4 md:hidden"
              style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
                  More Views
                </span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-hover"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MORE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] font-medium',
                          isActive
                            ? 'border-accent-border bg-accent-muted text-foreground'
                            : 'border-border bg-canvas text-foreground-secondary'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 text-accent" strokeWidth={1.6} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleLock}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-elevated py-2 text-[12.5px] font-medium text-muted hover:text-foreground"
              >
                <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
                Lock App
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
