import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useBulkTasks, useTasks, useUpdateTask } from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import { cn, formatDueDate, formatDuration } from '@/lib/utils';
import { InlineNlCaptureBar } from '@/components/tasks/InlineNlCaptureBar';
import {
  CategoryDot,
  EmptyState,
  PriorityIcon,
  StatusIcon,
  TaskIdBadge,
} from '@/components/shared/Glyphs';
import { Button } from '@/components/ui/button';
import { SelectNative, Skeleton } from '@/components/ui/primitives';
import { ListTodo } from 'lucide-react';

const FILTER_TABS = [
  { id: 'all', label: 'All', kind: 'view' },
  { id: 'today', label: 'Today', kind: 'view' },
  { id: 'upcoming', label: 'Upcoming', kind: 'view' },
  { id: 'overdue', label: 'Overdue', kind: 'view' },
  { id: 'completed', label: 'Completed', kind: 'view' },
  { id: 'high-priority', label: 'High Priority', kind: 'view' },
  { id: 'personal', label: 'Personal', kind: 'category' },
  { id: 'developer', label: 'Developer', kind: 'category' },
  { id: 'learning', label: 'Learning', kind: 'category' },
  { id: 'job-search', label: 'Job Search', kind: 'category' },
] as const;

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category');

  const [activeFilter, setActiveFilter] = useState<string>(initialCategory || 'all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const {
    openTaskDrawer,
    focusedRowIndex,
    setFocusedRowIndex,
    commandPaletteOpen,
    quickCreateOpen,
    selectedTaskId,
  } = useAppStore();

  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat) setActiveFilter(cat);
  }, [searchParams]);

  const tabDef = FILTER_TABS.find((t) => t.id === activeFilter);
  const queryParams = {
    view: tabDef?.kind === 'view' ? tabDef.id : 'all',
    categorySlug: tabDef?.kind === 'category' ? tabDef.id : undefined,
    search: search.trim() || undefined,
    sortBy,
    sortOrder,
    page,
    limit: 25,
  };

  const { data, isLoading } = useTasks(queryParams);
  const updateTask = useUpdateTask();
  const bulkTasks = useBulkTasks();

  const tasks = data?.data ?? [];
  const pagination = data?.pagination;

  // J / K row focus + Space toggle complete + Enter open drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (commandPaletteOpen || quickCreateOpen || selectedTaskId) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (tasks.length === 0) return;

      const key = e.key.toLowerCase();
      if (key === 'j') {
        e.preventDefault();
        setFocusedRowIndex(Math.min(tasks.length - 1, focusedRowIndex + 1));
      } else if (key === 'k') {
        e.preventDefault();
        setFocusedRowIndex(Math.max(0, focusedRowIndex - 1));
      } else if (e.key === ' ') {
        const focused = tasks[focusedRowIndex];
        if (focused) {
          e.preventDefault();
          updateTask.mutate({
            id: focused.id,
            status: focused.status === 'COMPLETED' ? 'TODO' : 'COMPLETED',
          });
        }
      } else if (e.key === 'Enter') {
        const focused = tasks[focusedRowIndex];
        if (focused) {
          e.preventDefault();
          openTaskDrawer(focused.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commandPaletteOpen,
    focusedRowIndex,
    openTaskDrawer,
    quickCreateOpen,
    selectedTaskId,
    setFocusedRowIndex,
    tasks,
    updateTask,
  ]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === tasks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(tasks.map((t) => t.id));
    }
  };

  const handleFilterClick = (id: string) => {
    setActiveFilter(id);
    setPage(1);
    setSelectedIds([]);
    setFocusedRowIndex(0);
    if (searchParams.has('category')) {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-3.5">
      <InlineNlCaptureBar />

      {/* Multi-Filter Pills */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border pb-2.5">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleFilterClick(tab.id)}
            className={cn(
              'h-6 rounded-md px-2 text-[11.5px] font-medium transition-colors',
              activeFilter === tab.id
                ? 'bg-accent-muted text-accent ring-1 ring-inset ring-accent-border'
                : 'text-foreground-secondary hover:bg-hover hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Sort Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-[360px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" strokeWidth={1.5} />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by title, TF-104, or tag..."
            className="h-8 w-full rounded-md border border-border-strong bg-surface pl-8 pr-3 text-[12.5px] text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden lg:inline font-mono text-[10.5px] text-muted">
            J/K move · Space complete · Enter open
          </span>
          <SelectNative
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-8 w-[130px] text-[12px]"
          >
            <option value="createdAt">Created</option>
            <option value="dueDate">Due Date</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
            <option value="taskNumber">Task ID</option>
            <option value="title">Title</option>
          </SelectNative>
          <Button
            size="icon"
            variant="secondary"
            className="h-8 w-8"
            onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
            title={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
          >
            <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent-border bg-accent-muted/40 px-3 py-1.5 text-[12px]">
          <span className="font-mono text-[11.5px] text-accent tabular-nums">
            {selectedIds.length} selected
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              variant="secondary"
              onClick={async () => {
                await bulkTasks.mutateAsync({ ids: selectedIds, action: 'complete' });
                setSelectedIds([]);
              }}
            >
              <Check className="h-3 w-3" /> Complete
            </Button>
            <Button
              size="xs"
              variant="secondary"
              onClick={async () => {
                await bulkTasks.mutateAsync({
                  ids: selectedIds,
                  action: 'setPriority',
                  value: 'HIGH',
                });
                setSelectedIds([]);
              }}
            >
              Set High
            </Button>
            <Button
              size="xs"
              variant="danger"
              onClick={async () => {
                await bulkTasks.mutateAsync({ ids: selectedIds, action: 'delete' });
                setSelectedIds([]);
              }}
            >
              <Trash2 className="h-3 w-3" /> Delete
            </Button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 text-[11px] text-muted hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* High-Density Task Table */}
      <div className="overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)]">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ListTodo className="h-4 w-4" strokeWidth={1.5} />}
              title="No matching tasks"
              description="Try another filter or press C to capture a new task."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-elevated/40 font-mono text-[10px] uppercase tracking-wider text-muted">
                  <th className="w-9 px-3 py-2">
                    <input
                      type="checkbox"
                      checked={tasks.length > 0 && selectedIds.length === tasks.length}
                      onChange={toggleSelectAll}
                      className="accent-[var(--accent)]"
                    />
                  </th>
                  <th className="w-20 px-2 py-2">ID</th>
                  <th className="px-2 py-2">Task</th>
                  <th className="hidden md:table-cell w-28 px-2 py-2">Space</th>
                  <th className="hidden lg:table-cell w-24 px-2 py-2">Project</th>
                  <th className="hidden sm:table-cell w-16 px-2 py-2 text-right">Sub</th>
                  <th className="hidden sm:table-cell w-16 px-2 py-2 text-right">Est</th>
                  <th className="w-28 px-3 py-2 text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tasks.map((task, idx) => {
                  const due = formatDueDate(task.dueDate, task.dueTime);
                  const isDone = task.status === 'COMPLETED';
                  const isFocused = idx === focusedRowIndex;
                  const subDone = task.subtasks.filter((s) => s.isCompleted).length;
                  const subTotal = task.subtasks.length;

                  return (
                    <tr
                      key={task.id}
                      onMouseEnter={() => setFocusedRowIndex(idx)}
                      className={cn(
                        'h-9 transition-colors',
                        isFocused ? 'bg-hover' : 'hover:bg-hover/60',
                        selectedIds.includes(task.id) && 'bg-accent-muted/25'
                      )}
                    >
                      <td className="px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(task.id)}
                          onChange={() => toggleSelect(task.id)}
                          className="accent-[var(--accent)]"
                        />
                      </td>
                      <td className="px-2">
                        <div className="flex items-center gap-1.5">
                          <PriorityIcon priority={task.priority} />
                          <TaskIdBadge taskNumber={task.taskNumber} />
                        </div>
                      </td>
                      <td className="px-2 max-w-[440px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateTask.mutate({
                                id: task.id,
                                status: isDone ? 'TODO' : 'COMPLETED',
                              })
                            }
                            className="shrink-0"
                          >
                            <StatusIcon status={task.status} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openTaskDrawer(task.id)}
                            className={cn(
                              'truncate text-left text-[12.5px]',
                              isDone
                                ? 'text-muted line-through'
                                : 'text-foreground font-medium hover:text-accent transition-colors'
                            )}
                          >
                            {task.title}
                          </button>
                          {task.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="hidden xl:inline-flex rounded bg-elevated px-1.5 py-0.5 font-mono text-[9.5px] text-muted"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="hidden md:table-cell px-2">
                        {task.category ? (
                          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-foreground-secondary">
                            <CategoryDot color={task.category.color} />
                            <span className="truncate">{task.category.name}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted">—</span>
                        )}
                      </td>
                      <td className="hidden lg:table-cell px-2">
                        {task.project ? (
                          <span className="font-mono text-[10.5px] text-muted">
                            {task.project.code}
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted">—</span>
                        )}
                      </td>
                      <td className="hidden sm:table-cell px-2 text-right font-mono text-[10.5px] text-muted tabular-nums">
                        {subTotal > 0 ? `${subDone}/${subTotal}` : '—'}
                      </td>
                      <td className="hidden sm:table-cell px-2 text-right font-mono text-[10.5px] text-muted tabular-nums">
                        {formatDuration(task.estimatedDuration)}
                      </td>
                      <td
                        className={cn(
                          'px-3 text-right font-mono text-[10.5px] tabular-nums whitespace-nowrap',
                          due.isOverdue && !isDone ? 'text-semantic-red' : 'text-muted'
                        )}
                      >
                        {due.label}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-3.5 py-2 text-[11px] font-mono text-muted">
            <span className="tabular-nums">
              Page {pagination.page} / {pagination.totalPages} · {pagination.total} tasks
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="icon-sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon-sm"
                variant="secondary"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
