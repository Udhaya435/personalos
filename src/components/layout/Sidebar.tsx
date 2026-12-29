import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Columns3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Settings,
  Tags,
  Terminal,
  Wallet,
  Zap,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { useCategories, useProjects } from '@/hooks/useApi';
import { CategoryDot } from '@/components/shared/Glyphs';

const PRIMARY = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, chord: 'G D' },
  { label: 'Tasks', path: '/tasks', icon: ListTodo, chord: 'G T' },
  { label: 'Board', path: '/kanban', icon: Columns3, chord: 'G K' },
  { label: 'Projects', path: '/projects', icon: FolderKanban, chord: 'G P' },
  { label: 'Calendar', path: '/calendar', icon: Calendar, chord: 'G C' },
  { label: 'Finance', path: '/finance', icon: Wallet, chord: 'G F' },
  { label: 'Analytics', path: '/analytics', icon: BarChart3, chord: 'G A' },
];

const SECONDARY = [
  { label: 'Notes', path: '/notes', icon: FileText },
  { label: 'Automations', path: '/automations', icon: Zap },
  { label: 'Categories', path: '/categories', icon: Tags },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore();
  const { data: projects } = useProjects(false);
  const { data: categories } = useCategories();

  return (
    <aside
      className={cn(
        'hidden md:flex h-full shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-150',
        sidebarCollapsed ? 'w-[64px]' : 'w-[228px]'
      )}
    >
      {/* Brand Header — matches 52px TopBar */}
      <div className="flex h-[52px] items-center justify-between border-b border-border px-3.5">
        <NavLink
          to="/"
          className={cn(
            'flex items-center gap-2.5 overflow-hidden',
            sidebarCollapsed && 'mx-auto'
          )}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <Terminal className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          {!sidebarCollapsed && (
            <span className="truncate text-[14px] font-semibold tracking-tight text-foreground">
              TaskFlow
            </span>
          )}
        </NavLink>
        {!sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Collapse sidebar"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-muted hover:bg-hover hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Expand sidebar"
            className="mx-auto mb-3 flex h-7 w-7 items-center justify-center rounded-[6px] border border-border text-muted hover:bg-hover hover:text-foreground"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        )}

        <div className="space-y-0.5">
          {PRIMARY.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                title={sidebarCollapsed ? `${item.label} (${item.chord})` : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors duration-120',
                    sidebarCollapsed && 'justify-center px-0',
                    isActive
                      ? 'bg-accent-muted text-foreground'
                      : 'text-foreground-secondary hover:bg-hover hover:text-foreground'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Crisp 2px left Signal Emerald active bar */}
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent" />
                    )}
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-accent' : 'text-muted group-hover:text-foreground-secondary'
                      )}
                      strokeWidth={1.6}
                    />
                    {!sidebarCollapsed && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="font-mono text-[9.5px] text-muted opacity-0 transition-opacity group-hover:opacity-100">
                          {item.chord}
                        </span>
                      </>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Active Projects Quick Jump */}
        {!sidebarCollapsed && projects && projects.length > 0 && (
          <div className="mt-6">
            <div className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted">
              Projects
            </div>
            <div className="space-y-0.5">
              {projects.slice(0, 5).map((proj) => (
                <NavLink
                  key={proj.id}
                  to={`/projects/${proj.id}`}
                  className={({ isActive }) =>
                    cn(
                      'relative flex h-7 items-center gap-2.5 rounded-lg px-2.5 text-[12px] transition-colors',
                      isActive
                        ? 'bg-accent-muted text-foreground font-medium'
                        : 'text-foreground-secondary hover:bg-hover hover:text-foreground'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent" />
                      )}
                      <CategoryDot color={proj.color} />
                      <span className="flex-1 truncate">{proj.name}</span>
                      <span className="font-mono text-[10px] text-muted tabular-nums">
                        {proj.stats?.progress ?? 0}%
                      </span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {/* Spaces */}
        {!sidebarCollapsed && categories && categories.length > 0 && (
          <div className="mt-6">
            <div className="px-2.5 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted">
              Spaces
            </div>
            <div className="space-y-0.5">
              {categories.slice(0, 6).map((cat) => (
                <NavLink
                  key={cat.id}
                  to={`/tasks?category=${cat.slug}`}
                  className="flex h-7 items-center gap-2.5 rounded-lg px-2.5 text-[12px] text-foreground-secondary transition-colors hover:bg-hover hover:text-foreground"
                >
                  <CategoryDot color={cat.color} />
                  <span className="flex-1 truncate">{cat.name}</span>
                  <span className="font-mono text-[10px] text-muted tabular-nums">
                    {cat.openCount ?? 0}
                  </span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Secondary Nav */}
      <div className="border-t border-border px-2.5 py-2.5 space-y-0.5">
        {SECONDARY.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={sidebarCollapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'relative flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors',
                  sidebarCollapsed && 'justify-center px-0',
                  isActive
                    ? 'bg-accent-muted text-foreground'
                    : 'text-foreground-secondary hover:bg-hover hover:text-foreground'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-accent" />
                  )}
                  <Icon
                    className={cn('h-4 w-4 shrink-0', isActive ? 'text-accent' : 'text-muted')}
                    strokeWidth={1.6}
                  />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </aside>
  );
}
