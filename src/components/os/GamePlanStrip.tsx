import {
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useUpdateTask } from '@/hooks/useApi';
import { useGamePlan } from '@/hooks/useOs';
import { useAppStore } from '@/store/useAppStore';
import { cn, formatINR } from '@/lib/utils';
import { PriorityIcon, StatusIcon, TaskIdBadge } from '@/components/shared/Glyphs';
import { Skeleton } from '@/components/ui/primitives';

export function GamePlanStrip() {
  const { data, isLoading, isFetching, refetch } = useGamePlan();
  const updateTask = useUpdateTask();
  const openTaskDrawer = useAppStore((s) => s.openTaskDrawer);
  const [expanded, setExpanded] = useState(true);

  if (isLoading) {
    return <Skeleton className="h-[68px] w-full rounded-[10px]" />;
  }
  if (!data) return null;

  return (
    <section className="overflow-hidden rounded-[10px] border border-border border-l-2 border-l-accent bg-surface shadow-[var(--shadow-card)]">
      {/* Compact Horizontal Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={1.75} />
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-wider text-accent">
              Morning Game Plan
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Wallet className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
            <span className="text-[11.5px] text-muted">Safe to spend today</span>
            <span className="font-mono text-[14px] font-semibold text-foreground tabular-nums">
              {formatINR(data.finance.safeToSpendToday)}
              <span className="text-[11px] font-normal text-muted"> / day</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 border-l border-border pl-4">
            <span className="text-[11.5px] text-muted">Runway</span>
            <span className="font-mono text-[13px] font-semibold text-foreground tabular-nums">
              {data.finance.runwayDays !== null ? `${data.finance.runwayDays} days` : '∞'}
            </span>
            <span className="font-mono text-[10px] text-muted tabular-nums">
              ({formatINR(data.finance.burnRatePerDay)}/d burn)
            </span>
          </div>

          {data.tasks.overdueCount > 0 && (
            <span className="rounded-[6px] border border-semantic-red/30 bg-semantic-red/10 px-2 py-0.5 font-mono text-[10.5px] text-semantic-red tabular-nums">
              {data.tasks.overdueCount} overdue
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            title="Refresh game plan"
            className="flex h-6 items-center gap-1 rounded-[6px] px-2 font-mono text-[10.5px] text-muted hover:bg-hover hover:text-foreground"
          >
            <RefreshCw className={cn('h-3 w-3', isFetching && 'animate-spin')} strokeWidth={1.5} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="flex h-6 w-6 items-center justify-center rounded-[6px] text-muted hover:bg-hover hover:text-foreground"
          >
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Top 3 Focus Tasks */}
      {expanded && (
        <div className="border-t border-border bg-canvas/40 px-4 py-2.5">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {data.tasks.topFocus.length === 0 ? (
              <p className="text-[12px] text-muted col-span-3">
                All clear — no urgent tasks pending right now.
              </p>
            ) : (
              data.tasks.topFocus.map((task) => {
                const isDone = task.status === 'COMPLETED';
                return (
                  <div
                    key={task.id}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 transition-colors hover:border-accent-border"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        updateTask.mutate(
                          { id: task.id, status: isDone ? 'TODO' : 'COMPLETED' },
                          { onSuccess: () => void refetch() }
                        );
                      }}
                      title="Toggle complete"
                      className="shrink-0"
                    >
                      <StatusIcon status={task.status} />
                    </button>
                    <PriorityIcon priority={task.priority} />
                    <button
                      type="button"
                      onClick={() => openTaskDrawer(task.id)}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    >
                      <TaskIdBadge taskNumber={task.taskNumber} className="shrink-0" />
                      <span
                        className={cn(
                          'truncate text-[12px]',
                          isDone ? 'text-muted line-through' : 'font-medium text-foreground'
                        )}
                      >
                        {task.title}
                      </span>
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {data.upcomingRecurring.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-2 font-mono text-[10.5px] text-muted tabular-nums">
              <span className="uppercase tracking-wider text-[10px]">Next 7d</span>
              {data.upcomingRecurring.map((r) => (
                <span key={r.id} className="inline-flex items-center gap-1.5">
                  <span className={r.type === 'INCOME' ? 'text-semantic-emerald' : 'text-foreground-secondary'}>
                    {r.type === 'INCOME' ? '+' : '-'}{formatINR(r.amount)}
                  </span>
                  <span>{r.title} (Day {r.dayOfMonth})</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
