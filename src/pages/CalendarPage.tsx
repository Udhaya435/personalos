import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTasks, useUpdateTask } from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import type { Task } from '@/types';
import { cn, formatTaskCode, isTaskOverdue } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { PriorityIcon, StatusIcon } from '@/components/shared/Glyphs';

type CalendarView = 'month' | 'week' | 'day';

export function CalendarPage() {
  const [view, setView] = useState<CalendarView>('month');
  const [cursor, setCursor] = useState(new Date());
  const { openTaskDrawer, openQuickCreate } = useAppStore();
  const { data } = useTasks({ limit: 200 });
  const updateTask = useUpdateTask();

  const tasks = data?.data ?? [];

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      const iso = t.dueDate || t.scheduledDate;
      if (!iso) continue;
      const key = format(parseISO(iso), 'yyyy-MM-dd');
      const existing = map.get(key) ?? [];
      existing.push(t);
      map.set(key, existing);
    }
    return map;
  }, [tasks]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    const arr: Date[] = [];
    let d = start;
    while (d <= end) {
      arr.push(d);
      d = addDays(d, 1);
    }
    return arr;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursor, { weekStartsOn: 1 });
    return [...Array(7)].map((_, i) => addDays(start, i));
  }, [cursor]);

  const shift = (dir: -1 | 1) => {
    if (view === 'month') setCursor(dir === 1 ? addMonths(cursor, 1) : subMonths(cursor, 1));
    else if (view === 'week') setCursor(dir === 1 ? addWeeks(cursor, 1) : subWeeks(cursor, 1));
    else setCursor(addDays(cursor, dir));
  };

  const heading =
    view === 'month'
      ? format(cursor, 'MMMM yyyy')
      : view === 'week'
        ? `${format(weekDays[0], 'MMM d')} – ${format(weekDays[6], 'MMM d, yyyy')}`
        : format(cursor, 'EEEE, MMM d, yyyy');

  const dayKey = format(cursor, 'yyyy-MM-dd');
  const dayTasks = tasksByDate.get(dayKey) ?? [];

  return (
    <div className="space-y-3.5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-border-strong bg-surface">
            <button
              type="button"
              onClick={() => shift(-1)}
              className="flex h-7 w-7 items-center justify-center text-muted hover:bg-hover hover:text-foreground"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date())}
              className="h-7 border-x border-border px-2.5 font-mono text-[11px] text-foreground hover:bg-hover"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shift(1)}
              className="flex h-7 w-7 items-center justify-center text-muted hover:bg-hover hover:text-foreground"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{heading}</h2>
        </div>

        <div className="inline-flex rounded-md border border-border-strong bg-elevated p-0.5">
          {(['month', 'week', 'day'] as CalendarView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn(
                'rounded-[4px] px-2.5 py-1 text-[11.5px] font-medium capitalize transition-colors',
                view === v ? 'bg-surface text-foreground shadow-sm' : 'text-muted hover:text-foreground'
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Month View */}
      {view === 'month' && (
        <div className="overflow-hidden rounded-lg border border-border bg-border">
          <div className="grid grid-cols-7 bg-elevated/60 font-mono text-[10px] uppercase tracking-wider text-muted">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="px-2.5 py-1.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px">
            {monthDays.map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const dayItems = tasksByDate.get(key) ?? [];
              const inMonth = isSameMonth(day, cursor);
              const today = isToday(day);
              return (
                <div
                  key={key}
                  onClick={() => openQuickCreate({ dueDate: key })}
                  className={cn(
                    'group min-h-[104px] cursor-pointer bg-surface p-1.5 transition-colors hover:bg-hover/70',
                    !inMonth && 'bg-canvas/70 opacity-55'
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={cn(
                        'inline-flex h-5 min-w-[20px] items-center justify-center rounded px-1 font-mono text-[10.5px] tabular-nums',
                        today ? 'bg-accent font-semibold text-white' : 'text-foreground-secondary'
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    <Plus className="h-3 w-3 text-muted opacity-0 group-hover:opacity-100" />
                  </div>
                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((t) => {
                      const overdue = isTaskOverdue(t);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openTaskDrawer(t.id);
                          }}
                          className={cn(
                            'flex w-full items-center gap-1 rounded border px-1.5 py-0.5 text-left text-[10.5px] transition-colors',
                            t.status === 'COMPLETED'
                              ? 'border-border bg-elevated/50 text-muted line-through'
                              : overdue
                                ? 'border-semantic-red/30 bg-semantic-red/10 text-semantic-red'
                                : 'border-border-strong bg-elevated text-foreground hover:border-accent-border'
                          )}
                        >
                          <span className="truncate">{t.title}</span>
                        </button>
                      );
                    })}
                    {dayItems.length > 3 && (
                      <div className="px-1 font-mono text-[9.5px] text-muted">
                        +{dayItems.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === 'week' && (
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-7">
          {weekDays.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const items = tasksByDate.get(key) ?? [];
            const today = isToday(day);
            return (
              <div key={key} className="flex min-h-[380px] flex-col bg-surface">
                <div
                  className={cn(
                    'flex items-center justify-between border-b border-border px-2.5 py-2',
                    today && 'bg-accent-muted/30'
                  )}
                >
                  <span className="font-mono text-[10.5px] uppercase text-muted">
                    {format(day, 'EEE')}
                  </span>
                  <span
                    className={cn(
                      'inline-flex h-5 min-w-[20px] items-center justify-center rounded font-mono text-[11px] tabular-nums',
                      today ? 'bg-accent font-semibold text-white' : 'text-foreground'
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                </div>
                <div className="flex-1 space-y-1.5 p-2">
                  {items.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openTaskDrawer(t.id)}
                      className="w-full rounded border border-border bg-canvas/60 p-2 text-left hover:border-accent-border"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9.5px] text-muted">
                          {formatTaskCode(t.taskNumber)}
                        </span>
                        <PriorityIcon priority={t.priority} />
                      </div>
                      <p
                        className={cn(
                          'mt-1 text-[11.5px] leading-snug',
                          t.status === 'COMPLETED' ? 'text-muted line-through' : 'text-foreground'
                        )}
                      >
                        {t.title}
                      </p>
                      {t.dueTime && (
                        <span className="mt-1 block font-mono text-[9.5px] text-muted tabular-nums">
                          {t.dueTime}
                        </span>
                      )}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => openQuickCreate({ dueDate: key })}
                    className="flex w-full items-center justify-center gap-1 rounded border border-dashed border-border py-1 text-[10.5px] text-muted hover:border-border-strong hover:text-foreground"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Day View */}
      {view === 'day' && (
        <div className="rounded-lg border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <span className="font-mono text-[11.5px] text-muted tabular-nums">
              {dayTasks.length} scheduled for {isSameDay(cursor, new Date()) ? 'today' : dayKey}
            </span>
            <Button size="xs" onClick={() => openQuickCreate({ dueDate: dayKey })}>
              <Plus className="h-3 w-3" /> Schedule task
            </Button>
          </div>
          <div className="divide-y divide-border">
            {dayTasks.length === 0 ? (
              <div className="px-4 py-12 text-center text-[12px] text-muted">
                Open schedule. Click "Schedule task" to block time on {dayKey}.
              </div>
            ) : (
              dayTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 hover:bg-hover"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateTask.mutate({
                          id: t.id,
                          status: t.status === 'COMPLETED' ? 'TODO' : 'COMPLETED',
                        })
                      }
                    >
                      <StatusIcon status={t.status} />
                    </button>
                    <PriorityIcon priority={t.priority} />
                    <button
                      type="button"
                      onClick={() => openTaskDrawer(t.id)}
                      className={cn(
                        'truncate text-left text-[13px]',
                        t.status === 'COMPLETED' ? 'text-muted line-through' : 'font-medium text-foreground'
                      )}
                    >
                      {t.title}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={t.dueDate ? t.dueDate.slice(0, 10) : ''}
                      onChange={(e) =>
                        updateTask.mutate({ id: t.id, dueDate: e.target.value || null })
                      }
                      className="h-7 rounded border border-border-strong bg-elevated px-2 font-mono text-[11px] text-foreground-secondary"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
