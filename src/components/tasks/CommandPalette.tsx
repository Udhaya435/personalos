import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Columns3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  Loader2,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Tags,
  Wallet,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useAiParseCapture,
  useCreateTask,
  useProjects,
  useTasks,
} from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import type { AiParsedCapture } from '@/types';
import { formatTaskCode } from '@/lib/utils';
import { StatusIcon } from '@/components/shared/Glyphs';
import { AiNotice } from '@/components/shared/AiNotice';

const NAV_COMMANDS = [
  { id: 'nav-d', label: 'Dashboard', path: '/', shortcut: 'G D', icon: LayoutDashboard },
  { id: 'nav-t', label: 'Tasks', path: '/tasks', shortcut: 'G T', icon: ListTodo },
  { id: 'nav-k', label: 'Kanban Board', path: '/kanban', shortcut: 'G K', icon: Columns3 },
  { id: 'nav-p', label: 'Projects', path: '/projects', shortcut: 'G P', icon: FolderKanban },
  { id: 'nav-c', label: 'Calendar', path: '/calendar', shortcut: 'G C', icon: Calendar },
  { id: 'nav-f', label: 'Finance', path: '/finance', shortcut: 'G F', icon: Wallet },
  { id: 'nav-a', label: 'Analytics', path: '/analytics', shortcut: 'G A', icon: BarChart3 },
  { id: 'nav-n', label: 'Notes', path: '/notes', shortcut: 'G N', icon: FileText },
  { id: 'nav-m', label: 'Automations', path: '/automations', shortcut: 'G M', icon: Zap },
  { id: 'nav-cat', label: 'Categories', path: '/categories', shortcut: '', icon: Tags },
  { id: 'nav-s', label: 'Settings', path: '/settings', shortcut: 'G S', icon: Settings },
];

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    openQuickCreate,
    openTaskDrawer,
    toggleTheme,
    theme,
  } = useAppStore();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [aiPreview, setAiPreview] = useState<AiParsedCapture | null>(null);
  const [aiError, setAiError] = useState<unknown>(null);

  const { data: tasksData } = useTasks({ limit: 80 });
  const { data: projects } = useProjects(false);
  const aiParse = useAiParseCapture();
  const createTask = useCreateTask();

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setAiPreview(null);
      setAiError(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandPaletteOpen]);

  const q = query.trim().toLowerCase();

  const matchedNav = useMemo(
    () => NAV_COMMANDS.filter((n) => !q || n.label.toLowerCase().includes(q)),
    [q]
  );

  const matchedTasks = useMemo(() => {
    const items = tasksData?.data ?? [];
    if (!q) return items.slice(0, 5);
    return items
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          formatTaskCode(t.taskNumber).toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [tasksData, q]);

  const matchedProjects = useMemo(() => {
    const items = projects ?? [];
    if (!q) return items.slice(0, 3);
    return items
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [projects, q]);

  const handleAiParse = async () => {
    if (!query.trim()) return;
    setAiError(null);
    try {
      const parsed = await aiParse.mutateAsync(query.trim());
      setAiPreview(parsed);
    } catch (err) {
      setAiError(err);
    }
  };

  const handleCommitAiTask = async () => {
    if (!aiPreview) return;
    await createTask.mutateAsync({
      title: aiPreview.title,
      type: aiPreview.type,
      priority: aiPreview.priority,
      dueDate: aiPreview.dueDate,
      dueTime: aiPreview.dueTime,
      estimatedDuration: aiPreview.estimatedDuration,
      tags: aiPreview.tags,
      categoryId: aiPreview.categoryId,
      projectId: aiPreview.projectId,
    });
    toast.success(`Created "${aiPreview.title}"`);
    setCommandPaletteOpen(false);
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="fixed left-1/2 top-[13vh] z-50 w-[calc(100%-2rem)] max-w-[600px] -translate-x-1/2 overflow-hidden rounded-[10px] border border-border-strong bg-surface shadow-modal"
          >
            {/* Input Row */}
            <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
              <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAiPreview(null);
                  setAiError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && aiPreview) {
                    e.preventDefault();
                    void handleCommitAiTask();
                  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && query.trim()) {
                    e.preventDefault();
                    void handleAiParse();
                  }
                }}
                placeholder='Search tasks, jump to page, or type "Fix JWT bug tomorrow 4pm high #auth 45m"...'
                className="flex-1 bg-transparent text-[13.5px] text-foreground placeholder:text-muted focus:outline-none"
              />
              {query.trim().length > 3 && !aiPreview && (
                <button
                  type="button"
                  onClick={() => void handleAiParse()}
                  disabled={aiParse.isPending}
                  className="inline-flex h-6 items-center gap-1 rounded border border-accent-border bg-accent-muted px-2 text-[11px] font-medium text-accent hover:brightness-110 disabled:opacity-50"
                >
                  {aiParse.isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                  )}
                  AI Parse
                </button>
              )}
              <kbd className="kbd">ESC</kbd>
            </div>

            {/* AI Error */}
            {aiError !== null && (
              <div className="border-b border-border px-3.5 py-2.5">
                <AiNotice error={aiError} />
              </div>
            )}

            {/* AI Parsed Preview Chips */}
            {aiPreview && (
              <div className="border-b border-accent-border bg-accent-muted/30 px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-accent">
                    <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                    Parsed task preview
                  </div>
                  <span className="font-mono text-[10px] text-muted">{aiPreview.model}</span>
                </div>
                <input
                  value={aiPreview.title}
                  onChange={(e) => setAiPreview({ ...aiPreview, title: e.target.value })}
                  className="mt-2 w-full rounded border border-border-strong bg-surface px-2.5 py-1.5 text-[13px] font-medium text-foreground focus:border-accent focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  <span className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-foreground-secondary">
                    type:{aiPreview.type}
                  </span>
                  <span className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-foreground-secondary">
                    pri:{aiPreview.priority}
                  </span>
                  {aiPreview.dueDate && (
                    <span className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-foreground-secondary">
                      due:{aiPreview.dueDate}
                      {aiPreview.dueTime ? ` ${aiPreview.dueTime}` : ''}
                    </span>
                  )}
                  {aiPreview.estimatedDuration && (
                    <span className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-foreground-secondary">
                      {aiPreview.estimatedDuration}m
                    </span>
                  )}
                  {aiPreview.categoryName && (
                    <span className="rounded border border-border-strong bg-surface px-1.5 py-0.5 text-foreground-secondary">
                      {aiPreview.categoryName}
                    </span>
                  )}
                  {aiPreview.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded border border-accent-border bg-accent-muted px-1.5 py-0.5 text-accent"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAiPreview(null)}
                    className="h-6 rounded px-2 text-[11px] text-muted hover:text-foreground"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCommitAiTask()}
                    disabled={createTask.isPending}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md bg-accent px-3 text-[11.5px] font-medium text-white hover:brightness-110"
                  >
                    Save to Neon
                    <kbd className="rounded bg-white/15 px-1 font-mono text-[9.5px]">↵</kbd>
                  </button>
                </div>
              </div>
            )}

            {/* Results List */}
            <div className="max-h-[380px] overflow-y-auto p-1.5">
              {/* Quick Actions */}
              <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                Actions
              </div>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  openQuickCreate();
                }}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-foreground hover:bg-hover"
              >
                <span className="flex items-center gap-2">
                  <Plus className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                  Create new task
                </span>
                <kbd className="kbd">C</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  openQuickCreate({ startInAiMode: true });
                }}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-foreground hover:bg-hover"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                  AI Natural Language Quick-Capture
                </span>
                <span className="font-mono text-[10px] text-muted">Gemini</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                  setCommandPaletteOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-foreground hover:bg-hover"
              >
                <span className="flex items-center gap-2">
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                  )}
                  Switch to {theme === 'dark' ? 'Light' : 'Dark'} mode
                </span>
              </button>

              {/* Tasks */}
              {matchedTasks.length > 0 && (
                <>
                  <div className="mt-2 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                    Tasks
                  </div>
                  {matchedTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setCommandPaletteOpen(false);
                        openTaskDrawer(task.id);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-hover"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <StatusIcon status={task.status} />
                        <span className="font-mono text-[10.5px] text-muted tabular-nums">
                          {formatTaskCode(task.taskNumber)}
                        </span>
                        <span className="truncate text-[12.5px] text-foreground">
                          {task.title}
                        </span>
                      </span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-muted" strokeWidth={1.5} />
                    </button>
                  ))}
                </>
              )}

              {/* Projects */}
              {matchedProjects.length > 0 && (
                <>
                  <div className="mt-2 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                    Projects
                  </div>
                  {matchedProjects.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        setCommandPaletteOpen(false);
                        navigate(`/projects/${proj.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-foreground hover:bg-hover"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: proj.color }}
                        />
                        <span className="font-mono text-[10.5px] text-muted">{proj.code}</span>
                        <span>{proj.name}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-muted tabular-nums">
                        {proj.stats?.progress ?? 0}%
                      </span>
                    </button>
                  ))}
                </>
              )}

              {/* Navigation */}
              {matchedNav.length > 0 && (
                <>
                  <div className="mt-2 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted">
                    Navigate
                  </div>
                  {matchedNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setCommandPaletteOpen(false);
                          navigate(item.path);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-foreground-secondary hover:bg-hover hover:text-foreground"
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                          {item.label}
                        </span>
                        {item.shortcut && <kbd className="kbd">{item.shortcut}</kbd>}
                      </button>
                    );
                  })}
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border bg-elevated/40 px-3.5 py-1.5 text-[10.5px] text-muted font-mono">
              <span>⌘↵ to AI parse natural language</span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
