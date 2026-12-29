import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CornerDownLeft,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAiStatus } from '@/hooks/useApi';
import {
  useFinanceCategories,
  useFinanceMutations,
  useFinanceSummary,
  useFinanceTransactions,
} from '@/hooks/useFinance';
import {
  PAYMENT_METHOD_LABELS,
  type FinanceAiInsights,
  type FinanceAiParsedEntry,
  type FinanceTransaction,
  type FinanceType,
  type PaymentMethod,
} from '@/types/finance';
import { cn, formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ProgressBar, SelectNative, Skeleton } from '@/components/ui/primitives';
import { CategoryDot, ConfirmDialog } from '@/components/shared/Glyphs';
import { AiNotice } from '@/components/shared/AiNotice';
import { FinanceEntryModal } from '@/components/finance/FinanceEntryModal';
import { FinanceAutomationTab } from '@/components/finance/FinanceAutomationTab';

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthHeading(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

function formatDateGroupLabel(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const yestDate = new Date(now);
  yestDate.setDate(yestDate.getDate() - 1);
  const yesterday = `${yestDate.getFullYear()}-${String(yestDate.getMonth() + 1).padStart(2, '0')}-${String(yestDate.getDate()).padStart(2, '0')}`;

  const [y, m, d] = datePart.split('-').map(Number);
  const formatted = new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
  if (datePart === today) return `Today · ${formatted}`;
  if (datePart === yesterday) return `Yesterday · ${formatted}`;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function FinancePage() {
  const [month, setMonth] = useState(getCurrentMonthKey());
  const [tab, setTab] = useState<'overview' | 'automation'>('overview');

  // Entry modal
  const [entryOpen, setEntryOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<FinanceTransaction | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<FinanceType | 'ALL'>('ALL');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [filterMethod, setFilterMethod] = useState<PaymentMethod | ''>('');
  const [search, setSearch] = useState('');

  // AI Quick Entry & Insights
  const [aiInput, setAiInput] = useState('');
  const [aiPreview, setAiPreview] = useState<FinanceAiParsedEntry | null>(null);
  const [aiError, setAiError] = useState<unknown>(null);
  const [insightsData, setInsightsData] = useState<FinanceAiInsights | null>(null);
  const [insightsError, setInsightsError] = useState<unknown>(null);
  const [reviewOpen, setReviewOpen] = useState(true);

  const { data: aiStatus } = useAiStatus();
  const { data: summary, isLoading: summaryLoading } = useFinanceSummary(month);
  const { data: categories } = useFinanceCategories();
  const { data: txResponse, isLoading: txLoading } = useFinanceTransactions({
    month,
    type: filterType === 'ALL' ? undefined : filterType,
    categoryId: filterCategoryId || undefined,
    paymentMethod: filterMethod || undefined,
    search: search.trim() || undefined,
  });
  const mutations = useFinanceMutations();

  const groupedLedger = useMemo(() => {
    const items = txResponse?.data ?? [];
    const groups = new Map<string, { date: string; totalExpense: number; totalIncome: number; rows: FinanceTransaction[] }>();
    for (const tx of items) {
      const key = tx.date.slice(0, 10);
      const group = groups.get(key) ?? { date: key, totalExpense: 0, totalIncome: 0, rows: [] };
      group.rows.push(tx);
      if (tx.type === 'EXPENSE') group.totalExpense += tx.amount;
      else group.totalIncome += tx.amount;
      groups.set(key, group);
    }
    return Array.from(groups.values());
  }, [txResponse?.data]);

  const handleAiParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiPreview) {
      await handleCommitAiPreview();
      return;
    }
    if (!aiInput.trim()) return;
    setAiError(null);
    try {
      const parsed = await mutations.aiParse.mutateAsync(aiInput.trim());
      setAiPreview(parsed);
    } catch (err) {
      setAiError(err);
    }
  };

  const handleCommitAiPreview = async () => {
    if (!aiPreview) return;
    await mutations.createTx.mutateAsync({
      title: aiPreview.title,
      amount: aiPreview.amount,
      type: aiPreview.type,
      categoryId: aiPreview.categoryId,
      paymentMethod: aiPreview.paymentMethod,
      date: aiPreview.date,
      time: aiPreview.time,
      notes: aiPreview.notes ?? null,
    });
    setAiInput('');
    setAiPreview(null);
  };

  const handleGenerateInsights = async () => {
    setInsightsError(null);
    try {
      const data = await mutations.aiInsights.mutateAsync(month);
      setInsightsData(data);
    } catch (err) {
      setInsightsError(err);
    }
  };

  const delta = summary?.monthComparison.expenseDeltaPct;

  return (
    <div className="space-y-4">
      {/* Top Bar: Month Switcher + Tabs + AI Quick-Add + Add Entry */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center rounded-md border border-border-strong bg-surface">
            <button
              type="button"
              onClick={() => {
                setMonth((m) => shiftMonth(m, -1));
                setInsightsData(null);
              }}
              className="flex h-8 w-8 items-center justify-center text-muted hover:bg-hover hover:text-foreground"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <span className="min-w-[88px] text-center font-mono text-[12px] font-medium text-foreground tabular-nums">
              {formatMonthHeading(month)}
            </span>
            <button
              type="button"
              onClick={() => {
                setMonth((m) => shiftMonth(m, 1));
                setInsightsData(null);
              }}
              className="flex h-8 w-8 items-center justify-center text-muted hover:bg-hover hover:text-foreground"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="inline-flex rounded-md border border-border-strong bg-elevated p-0.5">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={cn(
                'rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors',
                tab === 'overview' ? 'bg-surface text-foreground shadow-sm' : 'text-muted hover:text-foreground'
              )}
            >
              Ledger & Analytics
            </button>
            <button
              type="button"
              onClick={() => setTab('automation')}
              className={cn(
                'inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors',
                tab === 'automation' ? 'bg-surface text-foreground shadow-sm' : 'text-muted hover:text-foreground'
              )}
            >
              <Repeat className="h-3 w-3" strokeWidth={1.5} />
              Automation & Budgets
            </button>
          </div>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingTx(null);
            setEntryOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          Add Entry
        </Button>
      </div>

      {/* AI Quick Expense Entry Bar */}
      <div className="rounded-lg border border-border-strong bg-surface transition-colors focus-within:border-accent-border">
        <form onSubmit={handleAiParse} className="flex items-center gap-2 px-3 py-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.5} />
          <input
            value={aiInput}
            onChange={(e) => {
              setAiInput(e.target.value);
              if (aiPreview) setAiPreview(null);
              if (aiError) setAiError(null);
            }}
            placeholder='AI Quick Add: "Swiggy lunch 240 upi today 1:30pm" or "Tea 30 upi"'
            className="flex-1 bg-transparent text-[12.5px] text-foreground placeholder:text-muted focus:outline-none"
          />
          {aiInput.trim() && (
            <button
              type="submit"
              disabled={mutations.aiParse.isPending || mutations.createTx.isPending}
              className="inline-flex h-6 items-center gap-1 rounded bg-accent px-2.5 text-[11px] font-medium text-white hover:brightness-110 disabled:opacity-50"
            >
              {mutations.aiParse.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <CornerDownLeft className="h-3 w-3" strokeWidth={1.75} />
              )}
              {aiPreview ? 'Save' : 'Parse'}
            </button>
          )}
        </form>

        {aiError !== null && (
          <div className="border-t border-border px-3 py-2">
            <AiNotice error={aiError} />
          </div>
        )}

        {aiPreview && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-accent-muted/25 px-3 py-2 text-[11.5px]">
            <div className="flex flex-wrap items-center gap-1.5 font-mono">
              <span className="font-sans font-medium text-foreground">{aiPreview.title}</span>
              <span
                className={cn(
                  'rounded border px-1.5 py-0.5 tabular-nums',
                  aiPreview.type === 'INCOME'
                    ? 'border-semantic-emerald/30 bg-semantic-emerald/10 text-semantic-emerald'
                    : 'border-semantic-red/30 bg-semantic-red/10 text-semantic-red'
                )}
              >
                {aiPreview.type === 'INCOME' ? '+' : '-'}
                {formatINR(aiPreview.amount)}
              </span>
              {aiPreview.categoryName && (
                <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-foreground-secondary">
                  {aiPreview.categoryName}
                </span>
              )}
              <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-foreground-secondary">
                {PAYMENT_METHOD_LABELS[aiPreview.paymentMethod]}
              </span>
              <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-muted tabular-nums">
                {aiPreview.date}
                {aiPreview.time ? ` ${aiPreview.time}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Button size="xs" onClick={() => void handleCommitAiPreview()}>
                Save entry
              </Button>
              <button
                type="button"
                onClick={() => setAiPreview(null)}
                className="flex h-6 w-6 items-center justify-center rounded text-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Unified 5-Cell KPI Strip */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-border bg-border shadow-[var(--shadow-card)] md:grid-cols-5">
        {[
          {
            label: 'TOTAL INCOME',
            value: formatINR(summary?.totalIncome ?? 0),
            sub: summary?.budget.salaryExpected
              ? `Target ${formatINR(summary.budget.salaryExpected)}`
              : 'Salary + other',
            tone: 'text-semantic-emerald',
          },
          {
            label: 'TOTAL SPENT',
            value: formatINR(summary?.totalExpense ?? 0),
            sub:
              delta !== null && delta !== undefined
                ? `${delta >= 0 ? '+' : ''}${delta}% vs prev month`
                : `${summary?.transactionCount ?? 0} entries`,
            tone: 'text-semantic-red',
          },
          {
            label: 'REMAINING BALANCE',
            value: formatINR(summary?.netBalance ?? 0),
            sub: summary?.budget.savingsGoal
              ? `Goal ${formatINR(summary.budget.savingsGoal)}`
              : 'Net cashflow',
            tone: (summary?.netBalance ?? 0) >= 0 ? 'text-foreground' : 'text-semantic-red',
          },
          {
            label: "TODAY'S SPEND",
            value: formatINR(summary?.todaySpent ?? 0),
            sub: 'Daily outflow',
            tone: 'text-foreground',
          },
          {
            label: 'SAVINGS RATE',
            value: `${summary?.savingsRate ?? 0}%`,
            sub:
              (summary?.savingsRate ?? 0) >= 30
                ? 'Strong buffer'
                : (summary?.savingsRate ?? 0) >= 15
                  ? 'On track'
                  : 'Tight margin',
            tone:
              (summary?.savingsRate ?? 0) >= 20 ? 'text-accent' : 'text-semantic-amber',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-surface px-3.5 py-2.5">
            <div className="font-mono text-[10px] font-medium tracking-wider text-muted">
              {kpi.label}
            </div>
            {summaryLoading ? (
              <Skeleton className="mt-1.5 h-6 w-20" />
            ) : (
              <>
                <div
                  className={cn(
                    'mt-0.5 font-mono text-[18px] font-semibold tracking-tight tabular-nums',
                    kpi.tone
                  )}
                >
                  {kpi.value}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-muted tabular-nums">
                  {kpi.sub}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {tab === 'automation' ? (
        <FinanceAutomationTab month={month} />
      ) : (
        <>
          {/* 60/40 Charts Row */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left 60%: Daily Spending Trend */}
            <section className="lg:col-span-7 flex flex-col overflow-hidden rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[12.5px] font-semibold text-foreground">
                  Daily Spending Trend
                </h3>
                <span className="font-mono text-[10.5px] text-muted tabular-nums">
                  {formatMonthHeading(month)} · INR (₹)
                </span>
              </div>
              <div className="h-[240px] flex-1">
                {summaryLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={summary?.dailyTrend ?? []}
                      margin={{ top: 6, right: 4, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="2 3" vertical={false} />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        interval={2}
                        tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                        tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      />
                      <Tooltip
                        formatter={(value: number) => [formatINR(value), 'Spent']}
                        labelFormatter={(label) => `${formatMonthHeading(month)} ${label}`}
                        cursor={{ fill: 'var(--bg-hover)' }}
                        contentStyle={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontFamily: 'JetBrains Mono',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <Bar
                        dataKey="expense"
                        fill="var(--accent)"
                        radius={[3, 3, 0, 0]}
                        maxBarSize={18}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>

            {/* Right 40%: Category Breakdown Progress Bars */}
            <section className="lg:col-span-5 overflow-hidden rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[12.5px] font-semibold text-foreground">
                  Where You Spent
                </h3>
                <span className="font-mono text-[10.5px] text-muted tabular-nums">
                  {formatINR(summary?.totalExpense ?? 0)} total
                </span>
              </div>
              <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
                {summaryLoading ? (
                  [...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)
                ) : (summary?.categoryBreakdown ?? []).length === 0 ? (
                  <p className="py-10 text-center text-[12px] text-muted">
                    No expenses recorded for {formatMonthHeading(month)}.
                  </p>
                ) : (
                  (summary?.categoryBreakdown ?? []).map((cat) => {
                    const usage = cat.budgetUsagePct ?? cat.percentOfTotal;
                    const barColor =
                      cat.budgetUsagePct !== null && cat.budgetUsagePct >= 100
                        ? 'var(--semantic-red)'
                        : cat.budgetUsagePct !== null && cat.budgetUsagePct >= 80
                          ? 'var(--semantic-amber)'
                          : cat.color;

                    return (
                      <div key={cat.categoryId} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="flex min-w-0 items-center gap-2">
                            <CategoryDot color={cat.color} />
                            <span className="truncate font-medium text-foreground">
                              {cat.name}
                            </span>
                            <span className="font-mono text-[10px] text-muted tabular-nums">
                              {cat.percentOfTotal}%
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] tabular-nums">
                            <span className="text-foreground">{formatINR(cat.spent)}</span>
                            {cat.budgetLimit !== null && (
                              <span className="text-muted"> / {formatINR(cat.budgetLimit)}</span>
                            )}
                          </span>
                        </div>
                        <ProgressBar value={usage} color={barColor} />
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* Collapsible AI Spend Review Strip (Emerald left accent line) */}
          <section className="overflow-hidden rounded-[10px] border border-border border-l-2 border-l-accent bg-surface shadow-[var(--shadow-card)]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setReviewOpen((o) => !o)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setReviewOpen((o) => !o);
              }}
              className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-2.5 hover:bg-hover transition-colors"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.75} />
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-accent">
                  AI Spend Review
                </span>
                {insightsData?.insights.headline && (
                  <span className="hidden md:inline truncate text-[12px] text-foreground-secondary">
                    — {insightsData.insights.headline}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {aiStatus?.configured && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReviewOpen(true);
                      void handleGenerateInsights();
                    }}
                    disabled={mutations.aiInsights.isPending}
                    className="flex h-6 items-center gap-1 rounded px-2 font-mono text-[10.5px] text-muted hover:bg-elevated hover:text-foreground disabled:opacity-50"
                  >
                    <RefreshCw
                      className={cn('h-3 w-3', mutations.aiInsights.isPending && 'animate-spin')}
                      strokeWidth={1.5}
                    />
                    {insightsData ? 'Refresh' : 'Analyze'}
                  </button>
                )}
                {reviewOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                )}
              </div>
            </div>

            {reviewOpen && (
              <div className="border-t border-border px-4 py-3">
                {!aiStatus?.configured ? (
                  <AiNotice missingKey />
                ) : insightsError !== null ? (
                  <AiNotice error={insightsError} />
                ) : insightsData ? (
                  <div className="space-y-2 text-[12px]">
                    <p className="text-foreground md:hidden">{insightsData.insights.headline}</p>
                    <div className="flex flex-wrap gap-2 text-[11.5px] text-foreground-secondary">
                      <span className="rounded border border-border bg-canvas/60 px-2.5 py-1">
                        <strong className="font-mono text-[10px] uppercase text-muted mr-1.5">
                          Top Leak
                        </strong>
                        {insightsData.insights.topLeak}
                      </span>
                      {insightsData.insights.alert && (
                        <span className="rounded border border-semantic-amber/30 bg-semantic-amber/10 px-2.5 py-1 text-semantic-amber">
                          <strong className="font-mono text-[10px] uppercase mr-1.5">
                            Alert
                          </strong>
                          {insightsData.insights.alert}
                        </span>
                      )}
                      <span className="rounded border border-accent-border bg-accent-muted/30 px-2.5 py-1">
                        <strong className="font-mono text-[10px] uppercase text-accent mr-1.5">
                          Tip
                        </strong>
                        {insightsData.insights.tip}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11.5px] text-muted">
                    Click <strong className="text-foreground">Analyze</strong> for a concise AI review of top leaks, budget alerts, and one saving tip for {formatMonthHeading(month)}.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Daily Transactions Ledger */}
          <section className="overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)]">
            {/* Filters Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-md border border-border-strong bg-elevated p-0.5">
                  {(['ALL', 'EXPENSE', 'INCOME'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFilterType(t)}
                      className={cn(
                        'rounded-[4px] px-2 py-0.5 text-[11px] font-medium capitalize transition-colors',
                        filterType === t ? 'bg-surface text-foreground' : 'text-muted hover:text-foreground'
                      )}
                    >
                      {t === 'ALL' ? 'All' : t === 'EXPENSE' ? 'Expense' : 'Income'}
                    </button>
                  ))}
                </div>

                <SelectNative
                  value={filterCategoryId}
                  onChange={(e) => setFilterCategoryId(e.target.value)}
                  className="h-7 w-[140px] text-[11.5px]"
                >
                  <option value="">All categories</option>
                  {(categories ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectNative>

                <SelectNative
                  value={filterMethod}
                  onChange={(e) => setFilterMethod(e.target.value as PaymentMethod | '')}
                  className="h-7 w-[130px] text-[11.5px]"
                >
                  <option value="">All methods</option>
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </SelectNative>
              </div>

              <div className="relative w-full sm:w-[220px]">
                <Search
                  className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                  strokeWidth={1.5}
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search entries..."
                  className="h-7 w-full rounded-md border border-border-strong bg-canvas pl-8 pr-2.5 text-[12px] text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {/* Grouped Rows */}
            {txLoading ? (
              <div className="space-y-2 p-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            ) : groupedLedger.length === 0 ? (
              <div className="px-4 py-12 text-center text-[12px] text-muted">
                No transactions match the current filter for {formatMonthHeading(month)}.
              </div>
            ) : (
              <div>
                {groupedLedger.map((group) => (
                  <div key={group.date}>
                    <div className="flex items-center justify-between border-b border-border bg-elevated/40 px-3.5 py-1.5 font-mono text-[10.5px] text-muted tabular-nums">
                      <span>{formatDateGroupLabel(group.date)}</span>
                      <div className="flex items-center gap-3">
                        {group.totalIncome > 0 && (
                          <span className="text-semantic-emerald">
                            +{formatINR(group.totalIncome)}
                          </span>
                        )}
                        {group.totalExpense > 0 && (
                          <span className="text-foreground-secondary">
                            -{formatINR(group.totalExpense)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="divide-y divide-border">
                      {group.rows.map((tx) => (
                        <div
                          key={tx.id}
                          className="group flex h-10 items-center gap-3 px-3.5 transition-colors hover:bg-hover"
                        >
                          <span className="w-11 shrink-0 font-mono text-[11px] text-muted tabular-nums">
                            {tx.time || '--:--'}
                          </span>
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <span className="truncate text-[12.5px] font-medium text-foreground">
                              {tx.title}
                            </span>
                            {tx.isRecurring && (
                              <span className="hidden sm:inline-flex items-center gap-0.5 rounded bg-accent-muted px-1 py-0.5 font-mono text-[9.5px] text-accent">
                                <Repeat className="h-2.5 w-2.5" /> auto
                              </span>
                            )}
                          </div>
                          {tx.category && (
                            <span className="hidden md:inline-flex items-center gap-1.5 w-[110px] text-[11.5px] text-foreground-secondary">
                              <CategoryDot color={tx.category.color} />
                              <span className="truncate">{tx.category.name}</span>
                            </span>
                          )}
                          <span className="hidden sm:inline-flex rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted">
                            {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                          </span>
                          <span
                            className={cn(
                              'w-[88px] shrink-0 text-right font-mono text-[12.5px] font-medium tabular-nums',
                              tx.type === 'INCOME' ? 'text-semantic-emerald' : 'text-semantic-red'
                            )}
                          >
                            {tx.type === 'INCOME' ? '+' : '-'}
                            {formatINR(tx.amount)}
                          </span>
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTx(tx);
                                setEntryOpen(true);
                              }}
                              className="rounded p-1 text-muted hover:bg-elevated hover:text-foreground"
                              title="Edit"
                            >
                              <Pencil className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTx(tx)}
                              className="rounded p-1 text-muted hover:bg-semantic-red/10 hover:text-semantic-red"
                              title="Delete"
                            >
                              <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <FinanceEntryModal
        open={entryOpen}
        onOpenChange={(open) => {
          setEntryOpen(open);
          if (!open) setEditingTx(null);
        }}
        editing={editingTx}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete transaction?"
        description={
          deletingTx
            ? `Remove "${deletingTx.title}" (${formatINR(deletingTx.amount)}) from your ledger?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeletingTx(null)}
        onConfirm={async () => {
          if (!deletingTx) return;
          await mutations.deleteTx.mutateAsync(deletingTx.id);
          setDeletingTx(null);
        }}
      />
    </div>
  );
}
