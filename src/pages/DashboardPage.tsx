import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Clock,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/lib/api';
import {
  useAiDailyBriefing,
  useAiStatus,
  useDashboard,
  useSettings,
  useUpdateTask,
} from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import type { AiDailyBriefing, Priority } from '@/types';
import {
  cn,
  formatDueDate,
  formatDuration,
  getGreeting,
  relativeTime,
} from '@/lib/utils';
import { InlineNlCaptureBar } from '@/components/tasks/InlineNlCaptureBar';
import { GamePlanStrip } from '@/components/os/GamePlanStrip';
import {
  CategoryDot,
  PriorityIcon,
  StatusIcon,
  TaskIdBadge,
} from '@/components/shared/Glyphs';
import { Skeleton } from '@/components/ui/primitives';
import { AiNotice } from '@/components/shared/AiNotice';
import { useQueryClient } from '@tanstack/react-query';
import { QK } from '@/hooks/useApi';

const NEXT_PRIORITY: Record<Priority, Priority> = {
  LOW: 'MEDIUM',
  MEDIUM: 'HIGH',
  HIGH: 'URGENT',
  URGENT: 'LOW',
};

export function DashboardPage() {
  const { data, isLoading } = useDashboard();
  const { data: settings } = useSettings();
  const { data: aiStatus } = useAiStatus();
  const updateTask = useUpdateTask();
  const openTaskDrawer = useAppStore((s) => s.openTaskDrawer);
  const qc = useQueryClient();

  const [briefingOpen, setBriefingOpen] = useState(true);
  const [refreshingBriefing, setRefreshingBriefing] = useState(false);

  const briefingQuery = useAiDailyBriefing(Boolean(aiStatus?.configured));

  const handleRefreshBriefing = async () => {
    setRefreshingBriefing(true);
    try {
      const res = await api.get<{ data: AiDailyBriefing }>('/ai/daily-briefing', {
        params: { refresh: true },
      });
      qc.setQueryData(QK.aiBriefing, res.data.data);
    } catch {
      void briefingQuery.refetch();
    } finally {
      setRefreshingBriefing(false);
    }
  };

  const kpis = data?.kpis;
  const displayName = settings?.displayName || 'Operator';

  return (
    <div className="space-y-4">
      {/* Header + Greeting */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground">
            {getGreeting(displayName)}
          </h2>
          <p className="font-mono text-[11.5px] text-muted tabular-nums">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
            {' · '}
            {kpis ? `${kpis.pending} open · ${kpis.overdue} overdue` : 'loading workspace'}
          </p>
        </div>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-foreground transition-colors"
        >
          Open full queue
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Link>
      </div>

      {/* Morning Game Plan & Safe-to-Spend Strip */}
      <GamePlanStrip />

      {/* Inline Raycast-style AI Quick Capture */}
      <InlineNlCaptureBar />

      {/* 6-Metric Unified KPI Strip */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-border bg-border shadow-[var(--shadow-card)] sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'TOTAL', value: kpis?.total ?? 0, tone: 'text-foreground' },
          { label: 'TODAY', value: kpis?.today ?? 0, tone: 'text-accent' },
          { label: 'COMPLETED', value: kpis?.completed ?? 0, tone: 'text-semantic-emerald' },
          { label: 'PENDING', value: kpis?.pending ?? 0, tone: 'text-foreground' },
          {
            label: 'OVERDUE',
            value: kpis?.overdue ?? 0,
            tone: (kpis?.overdue ?? 0) > 0 ? 'text-semantic-red' : 'text-muted',
          },
          {
            label: 'COMPLETION',
            value: `${kpis?.completionRate ?? 0}%`,
            tone: 'text-foreground',
          },
        ].map((metric) => (
          <div key={metric.label} className="bg-surface px-3.5 py-2.5">
            <div className="font-mono text-[10px] font-medium tracking-wider text-muted">
              {metric.label}
            </div>
            {isLoading ? (
              <Skeleton className="mt-1.5 h-6 w-12" />
            ) : (
              <div
                className={cn(
                  'mt-0.5 font-mono text-[20px] font-semibold tracking-tight tabular-nums',
                  metric.tone
                )}
              >
                {metric.value}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Collapsible AI Daily Focus Briefing Strip (Emerald left accent bar) */}
      <section className="overflow-hidden rounded-[10px] border border-border border-l-2 border-l-accent bg-surface shadow-[var(--shadow-card)]">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setBriefingOpen((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setBriefingOpen((o) => !o);
          }}
          className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-hover transition-colors"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.75} />
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-accent">
              AI Daily Focus
            </span>
            {briefingQuery.data?.briefing.headline && (
              <span className="hidden md:inline truncate text-[12px] text-foreground-secondary">
                — {briefingQuery.data.briefing.headline}
              </span>
            )}
            {briefingQuery.data?.cached && (
              <span className="hidden lg:inline font-mono text-[10px] text-muted">
                cached
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {aiStatus?.configured && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleRefreshBriefing();
                }}
                disabled={refreshingBriefing || briefingQuery.isFetching}
                className="flex h-6 items-center gap-1 rounded px-2 font-mono text-[10.5px] text-muted hover:bg-elevated hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw
                  className={cn(
                    'h-3 w-3',
                    (refreshingBriefing || briefingQuery.isFetching) && 'animate-spin'
                  )}
                  strokeWidth={1.5}
                />
                Refresh
              </button>
            )}
            {briefingOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
            )}
          </div>
        </div>

        {briefingOpen && (
          <div className="border-t border-border px-3.5 py-3">
            {!aiStatus?.configured ? (
              <AiNotice missingKey />
            ) : briefingQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : briefingQuery.error ? (
              <AiNotice error={briefingQuery.error} />
            ) : briefingQuery.data ? (
              <div className="space-y-3">
                <p className="text-[12.5px] text-foreground md:hidden">
                  {briefingQuery.data.briefing.headline}
                </p>

                {briefingQuery.data.briefing.warnings.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {briefingQuery.data.briefing.warnings.map((w, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded border border-semantic-amber/30 bg-semantic-amber/10 px-2 py-0.5 text-[11px] text-semantic-amber"
                      >
                        <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        {w}
                      </span>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3">
                  {briefingQuery.data.briefing.topPriorities.map((p, idx) => (
                    <button
                      key={`${p.taskId}-${idx}`}
                      type="button"
                      onClick={() => openTaskDrawer(p.taskId)}
                      className="rounded-md border border-border bg-canvas/70 p-2.5 text-left transition-colors hover:border-accent-border hover:bg-hover"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] font-medium text-accent">
                          #{idx + 1} · {p.taskCode}
                        </span>
                        <span className="font-mono text-[10px] text-muted">{p.suggestedBlock}</span>
                      </div>
                      <div className="mt-1 truncate text-[12.5px] font-medium text-foreground">
                        {p.title}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{p.reason}</p>
                    </button>
                  ))}
                </div>

                {briefingQuery.data.briefing.timeBlocks.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border pt-2 text-[11px]">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      Plan
                    </span>
                    {briefingQuery.data.briefing.timeBlocks.map((b, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 text-foreground-secondary">
                        <span className="font-mono text-[10.5px] text-foreground tabular-nums">
                          {b.window}
                        </span>
                        <span>{b.focus}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Asymmetric Bento 65/35 Split: Today's Queue + Velocity Chart & Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Today's Queue (~65%) */}
        <section className="lg:col-span-8 overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <h3 className="text-[12.5px] font-semibold text-foreground">Today's Queue</h3>
            <span className="font-mono text-[10.5px] text-muted tabular-nums">
              {data?.todayQueue.length ?? 0} item(s)
            </span>
          </div>
          <div className="divide-y divide-border">
            {isLoading ? (
              <div className="space-y-2 p-3">
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
              </div>
            ) : !data || data.todayQueue.length === 0 ? (
              <div className="px-4 py-10 text-center text-[12px] text-muted">
                Nothing due today. Press <kbd className="kbd mx-1">C</kbd> to queue a task.
              </div>
            ) : (
              data.todayQueue.map((task) => {
                const due = formatDueDate(task.dueDate, task.dueTime);
                const isDone = task.status === 'COMPLETED';
                return (
                  <div
                    key={task.id}
                    className="group flex items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-hover"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateTask.mutate({
                          id: task.id,
                          status: isDone ? 'TODO' : 'COMPLETED',
                        })
                      }
                      title={isDone ? 'Reopen task' : 'Complete task'}
                      className="shrink-0"
                    >
                      <StatusIcon status={task.status} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateTask.mutate({
                          id: task.id,
                          priority: NEXT_PRIORITY[task.priority],
                        })
                      }
                      title="Click to cycle priority"
                      className="shrink-0 rounded p-0.5 hover:bg-elevated"
                    >
                      <PriorityIcon priority={task.priority} />
                    </button>

                    <TaskIdBadge taskNumber={task.taskNumber} className="hidden sm:inline shrink-0" />

                    <button
                      type="button"
                      onClick={() => openTaskDrawer(task.id)}
                      className={cn(
                        'min-w-0 flex-1 truncate text-left text-[12.5px]',
                        isDone ? 'text-muted line-through' : 'text-foreground font-medium'
                      )}
                    >
                      {task.title}
                    </button>

                    {task.category && (
                      <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-muted">
                        <CategoryDot color={task.category.color} />
                        {task.category.name}
                      </span>
                    )}

                    <span
                      className={cn(
                        'shrink-0 font-mono text-[10.5px] tabular-nums',
                        due.isOverdue && !isDone ? 'text-semantic-red' : 'text-muted'
                      )}
                    >
                      {due.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column (~35%): 7-Day Velocity Chart */}
        <section className="lg:col-span-4 flex flex-col overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <h3 className="text-[12.5px] font-semibold text-foreground">7-Day Completions</h3>
            <Link
              to="/analytics"
              className="font-mono text-[10.5px] text-muted hover:text-accent transition-colors"
            >
              Analytics →
            </Link>
          </div>
          <div className="h-[220px] flex-1 p-3">
            {isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.chart7d ?? []} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tfAccentFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.26} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="2 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '8px',
                      fontSize: '11.5px',
                      fontFamily: 'JetBrains Mono',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    fill="url(#tfAccentFill)"
                    activeDot={{ r: 3.5, fill: 'var(--accent)', strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Asymmetric 65/35 Split: Upcoming Deadlines + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="lg:col-span-8 overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <h3 className="text-[12.5px] font-semibold text-foreground">Upcoming Deadlines</h3>
            <Link to="/calendar" className="font-mono text-[10.5px] text-muted hover:text-accent">
              Calendar →
            </Link>
          </div>
          <div className="divide-y divide-border">
            {(data?.upcoming ?? []).length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-muted">
                No upcoming deadlines scheduled.
              </div>
            ) : (
              (data?.upcoming ?? []).map((task) => {
                const due = formatDueDate(task.dueDate, task.dueTime);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => openTaskDrawer(task.id)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-hover"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PriorityIcon priority={task.priority} />
                      <TaskIdBadge taskNumber={task.taskNumber} />
                      <span className="truncate text-[12.5px] text-foreground">{task.title}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-[10.5px] text-muted tabular-nums">
                      {task.estimatedDuration && (
                        <span className="hidden sm:inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" strokeWidth={1.5} />
                          {formatDuration(task.estimatedDuration)}
                        </span>
                      )}
                      <span>{due.label}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="lg:col-span-4 overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <h3 className="text-[12.5px] font-semibold text-foreground">Recent Activity</h3>
            <span className="font-mono text-[10.5px] text-muted">audit log</span>
          </div>
          <div className="divide-y divide-border max-h-[260px] overflow-y-auto">
            {(data?.recentActivity ?? []).length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-muted">
                No activity recorded yet.
              </div>
            ) : (
              (data?.recentActivity ?? []).map((log) => (
                <div key={log.id} className="px-3.5 py-2">
                  <p className="text-[12px] text-foreground-secondary leading-snug">
                    {log.summary}
                  </p>
                  <span className="font-mono text-[10px] text-muted tabular-nums">
                    {relativeTime(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
