import { Bell, Keyboard, Moon, Plus, Search, Sparkles, Sun } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAiStatus, useReminders } from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/tasks': 'Tasks',
  '/kanban': 'Board',
  '/projects': 'Projects',
  '/calendar': 'Calendar',
  '/finance': 'Finance',
  '/analytics': 'Analytics',
  '/notes': 'Notes',
  '/automations': 'Automations',
  '/categories': 'Categories',
  '/settings': 'Settings',
};

export function TopBar() {
  const { pathname } = useLocation();
  const {
    theme,
    toggleTheme,
    setCommandPaletteOpen,
    openQuickCreate,
    setNotificationsOpen,
    setShortcutsOpen,
    chordPending,
  } = useAppStore();
  const { data: remindersData } = useReminders();
  const { data: aiStatus } = useAiStatus();

  const unread = remindersData?.unreadCount ?? 0;
  const title = pathname.startsWith('/projects/')
    ? 'Project Detail'
    : ROUTE_TITLES[pathname] ?? 'TaskFlow';

  return (
    <header className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-border bg-canvas/90 px-4 md:px-6 backdrop-blur-sm">
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="text-[15px] font-semibold tracking-tight text-foreground truncate">
          {title}
        </h1>
        {chordPending && (
          <span className="inline-flex items-center gap-1 rounded-[6px] border border-accent-border bg-accent-muted px-2 py-0.5 font-mono text-[10px] text-accent">
            G → D / T / K / P / C / F / A
          </span>
        )}
        {aiStatus && (
          <span
            className="hidden sm:inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-muted"
            title={
              aiStatus.configured
                ? `Gemini connected (${aiStatus.model})`
                : 'GEMINI_API_KEY not configured'
            }
          >
            <Sparkles
              className={`h-2.5 w-2.5 ${aiStatus.configured ? 'text-accent' : 'text-muted'}`}
              strokeWidth={1.75}
            />
            {aiStatus.configured ? aiStatus.model : 'ai standby'}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Command Palette Search Pill */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden md:flex h-8 w-[240px] items-center justify-between rounded-lg border border-border-strong bg-surface px-3 text-[12px] text-muted shadow-[var(--shadow-card)] transition-colors hover:border-accent-border hover:text-foreground-secondary"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
            Command or capture…
          </span>
          <kbd className="kbd">⌘K</kbd>
        </button>

        <Button
          size="sm"
          variant="default"
          onClick={() => openQuickCreate()}
          className="h-8 gap-1.5 px-3 text-[12.5px]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">New Task</span>
          <kbd className="ml-0.5 hidden sm:inline-flex items-center rounded bg-white/18 px-1 font-mono text-[9.5px] leading-[15px] text-white/95">
            C
          </kbd>
        </Button>

        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          title="Keyboard shortcuts (?)"
          className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-foreground transition-colors"
        >
          <Keyboard className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          title="Reminders & notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-foreground transition-colors"
        >
          <Bell className="h-4 w-4" strokeWidth={1.5} />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-semibold text-white tabular-nums">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Paper theme' : 'Switch to Warm Carbon theme'}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground-secondary hover:border-border-strong hover:text-foreground transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />
          ) : (
            <Moon className="h-3.5 w-3.5" strokeWidth={1.6} />
          )}
        </button>
      </div>
    </header>
  );
}
