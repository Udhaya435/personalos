import { useQueryClient } from '@tanstack/react-query';
import { Loader2, RefreshCw, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/lib/api';
import { QK, useAiStatus, useAiWeeklyRetro, useAnalytics } from '@/hooks/useApi';
import type { AiWeeklyRetro, AnalyticsRange } from '@/types';
import { cn, formatDuration } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge, ProgressBar, Skeleton } from '@/components/ui/primitives';
import { AiNotice } from '@/components/shared/AiNotice';

const RANGES: Array<{ id: AnalyticsRange; label: string }> = [
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: '90d', label: '90d' },
  { id: 'all', label: 'All' },
];

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-elevated)',
  border: '1px solid var(--border-strong)',
  borderRadius: '8px',
  fontSize: '11.5px',
  fontFamily: 'JetBrains Mono',
  color: 'var(--text-primary)',
};

export function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [retroEnabled, setRetroEnabled] = useState(false);
  const [refreshingRetro, setRefreshingRetro] = useState(false);

  const { data, isLoading } = useAnalytics(range);
  const { data: aiStatus } = useAiStatus();
  const retroQuery = useAiWeeklyRetro(range, retroEnabled && Boolean(aiStatus?.configured));
  const qc = useQueryClient();

  const handleGenerateRetro = async (forceRefresh = false) => {
    setRetroEnabled(true);
    if (!forceRefresh) return;
    setRefreshingRetro(true);
    try {
      const res = await api.get<{ data: AiWeeklyRetro }>('/ai/weekly-retro', {
        params: { range, refresh: true },
      });
      qc.setQueryData(QK.aiRetro(range), res.data.data);
    } finally {
      setRefreshingRetro(false);
    }
  };

  const summary = data?.summary;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-border-strong bg-elevated p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={cn(
                'rounded-[4px] px-2.5 py-1 font-mono text-[11.5px] font-medium transition-colors',
                range === r.id ? 'bg-surface text-foreground shadow-sm' : 'text-muted hover:text-foreground'
              )}
            >
              {r.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-[11px] text-muted">
          PostgreSQL live aggregations · schema: taskflow
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-border bg-border shadow-[var(--shadow-card)] md:grid-cols-5">
        {[
          { label: 'TOTAL IN RANGE', value: summary?.total ?? 0 },
          { label: 'COMPLETED', value: summary?.completed ?? 0 },
          { label: 'COMPLETION RATE', value: `${summary?.completionRate ?? 0}%` },
          { label: 'FOCUS TIME', value: formatDuration(summary?.totalFocusMinutes ?? 0) },
          {
            label: 'WEEK VELOCITY',
            value: `${summary?.completedThisWeek ?? 0} (${(summary?.velocityDelta ?? 0) >= 0 ? '+' : ''}${summary?.velocityDelta ?? 0}%)`,
            trend: summary?.velocityDelta ?? 0,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-surface px-3.5 py-3">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {kpi.label}
            </div>
            {isLoading ? (
              <Skeleton className="mt-1.5 h-6 w-16" />
            ) : (
              <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[18px] font-semibold text-foreground tabular-nums">
                <span>{kpi.value}</span>
                {kpi.trend !== undefined &&
                  (kpi.trend >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5 text-semantic-emerald" strokeWidth={1.75} />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5 text-semantic-red" strokeWidth={1.75} />
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* AI Weekly Retro & Burnout Radar */}
      <section className="rounded-[10px] border border-border border-l-2 border-l-accent bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
            <h3 className="text-[13px] font-semibold text-foreground">
              AI Weekly Retro & Burnout Radar
            </h3>
            {retroQuery.data?.retro && (
              <>
                <Badge
                  variant={
                    retroQuery.data.retro.velocitySignal === 'accelerating'
                      ? 'emerald'
                      : retroQuery.data.retro.velocitySignal === 'overloaded'
                        ? 'danger'
                        : 'accent'
                  }
                >
                  velocity: {retroQuery.data.retro.velocitySignal}
                </Badge>
                <Badge
                  variant={
                    retroQuery.data.retro.burnoutRisk === 'high'
                      ? 'danger'
                      : retroQuery.data.retro.burnoutRisk === 'moderate'
                        ? 'amber'
                        : 'emerald'
                  }
                >
                  burnout: {retroQuery.data.retro.burnoutRisk}
                </Badge>
              </>
            )}
          </div>
          {aiStatus?.configured && (
            <Button
              size="xs"
              variant="secondary"
              onClick={() => void handleGenerateRetro(Boolean(retroQuery.data))}
              disabled={retroQuery.isFetching || refreshingRetro}
            >
              {retroQuery.isFetching || refreshingRetro ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" strokeWidth={1.5} />
              )}
              {retroQuery.data ? 'Regenerate' : 'Generate Retro'}
            </Button>
          )}
        </div>

        <div className="mt-3">
          {!aiStatus?.configured ? (
            <AiNotice missingKey />
          ) : !retroEnabled ? (
            <p className="text-[12px] text-muted">
              Click <span className="text-foreground font-medium">Generate Retro</span> for a senior-engineer-style review of velocity, stalling categories, overdue drift, and one concrete action for next week.
            </p>
          ) : retroQuery.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : retroQuery.error ? (
            <AiNotice error={retroQuery.error} />
          ) : retroQuery.data ? (
            <div className="space-y-3">
              <p className="text-[13px] leading-relaxed text-foreground">
                {retroQuery.data.retro.summary}
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                <div className="rounded-md border border-border bg-canvas/60 p-2.5">
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-semantic-emerald">
                    Wins
                  </div>
                  <ul className="space-y-1 text-[11.5px] text-foreground-secondary">
                    {retroQuery.data.retro.wins.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-md border border-border bg-canvas/60 p-2.5">
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-semantic-amber">
                    Stalling Areas
                  </div>
                  <ul className="space-y-1 text-[11.5px] text-foreground-secondary">
                    {retroQuery.data.retro.stallingAreas.length > 0 ? (
                      retroQuery.data.retro.stallingAreas.map((s, i) => <li key={i}>• {s}</li>)
                    ) : (
                      <li className="text-muted">None flagged.</li>
                    )}
                  </ul>
                </div>
                <div className="rounded-md border border-border bg-canvas/60 p-2.5">
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-semantic-red">
                    Drift Patterns
                  </div>
                  <ul className="space-y-1 text-[11.5px] text-foreground-secondary">
                    {retroQuery.data.retro.driftPatterns.length > 0 ? (
                      retroQuery.data.retro.driftPatterns.map((d, i) => <li key={i}>• {d}</li>)
                    ) : (
                      <li className="text-muted">Clean schedule adherence.</li>
                    )}
                  </ul>
                </div>
              </div>
              <div className="rounded-md border border-accent-border bg-accent-muted/30 px-3 py-2 text-[12px]">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-accent mr-2">
                  Next week action
                </span>
                <span className="text-foreground font-medium">
                  {retroQuery.data.retro.nextWeekAction}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Daily Completions vs Created */}
        <div className="rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h3 className="mb-3 text-[12.5px] font-semibold text-foreground">Daily Completions</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.dailyCompletions ?? []} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="anComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="2 3" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="completed" stroke="var(--accent)" strokeWidth={2} fill="url(#anComp)" />
                <Area type="monotone" dataKey="created" stroke="var(--text-muted)" strokeWidth={1.2} strokeDasharray="3 3" fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Velocity */}
        <div className="rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h3 className="mb-3 text-[12.5px] font-semibold text-foreground">Weekly Velocity</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weeklyVelocity ?? []} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="2 3" vertical={false} />
                <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--bg-hover)' }} />
                <Bar dataKey="completed" fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={28} />
                <Bar dataKey="created" fill="var(--chart-bar-muted)" radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution */}
        <div className="rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h3 className="mb-3 text-[12.5px] font-semibold text-foreground">Category Distribution</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.categoryDistribution ?? []}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 16, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="2 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} width={82} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--bg-hover)' }} />
                <Bar dataKey="total" radius={[0, 3, 3, 0]} maxBarSize={18}>
                  {(data?.categoryDistribution ?? []).map((entry) => (
                    <Cell key={entry.slug} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Trend */}
        <div className="rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
          <h3 className="mb-3 text-[12.5px] font-semibold text-foreground">6-Month Trend</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlyTrend ?? []} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="2 3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--bg-hover)' }} />
                <Bar dataKey="completed" fill="var(--semantic-emerald)" radius={[3, 3, 0, 0]} maxBarSize={32} />
                <Bar dataKey="created" fill="var(--chart-bar-muted)" radius={[3, 3, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Priority Split & Project Progress */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4">
          <h3 className="mb-3 text-[12.5px] font-semibold text-foreground">Priority Split</h3>
          <div className="space-y-3">
            {(data?.prioritySplit ?? []).map((item) => {
              const pct = summary?.total ? Math.round((item.total / summary.total) * 100) : 0;
              return (
                <div key={item.priority} className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-foreground">{item.priority}</span>
                    <span className="text-muted">
                      {item.completed}/{item.total} done ({pct}%)
                    </span>
                  </div>
                  <ProgressBar value={pct} color={item.color} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <h3 className="mb-3 text-[12.5px] font-semibold text-foreground">Project Progress</h3>
          <div className="space-y-3">
            {(data?.projectProgress ?? []).length === 0 ? (
              <p className="text-[12px] text-muted">No active projects.</p>
            ) : (
              (data?.projectProgress ?? []).map((proj) => (
                <div key={proj.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: proj.color }}
                      />
                      <span className="font-mono text-[10.5px] text-muted">{proj.code}</span>
                      {proj.name}
                    </span>
                    <span className="font-mono text-[11px] text-muted tabular-nums">
                      {proj.completed}/{proj.total} ({proj.progress}%)
                    </span>
                  </div>
                  <ProgressBar value={proj.progress} color={proj.color} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
