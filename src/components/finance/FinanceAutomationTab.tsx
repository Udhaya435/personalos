import { Play, Plus, Repeat, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  useFinanceCategories,
  useFinanceMutations,
  useFinanceSummary,
  useRecurringRules,
} from '@/hooks/useFinance';
import {
  PAYMENT_METHOD_LABELS,
  type FinanceType,
  type PaymentMethod,
} from '@/types/finance';
import { cn, formatINR } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
  Badge,
  Input,
  ProgressBar,
  SelectNative,
  Switch,
} from '@/components/ui/primitives';
import { CategoryDot, ConfirmDialog } from '@/components/shared/Glyphs';

function formatMonthLabel(monthKey: string | null): string {
  if (!monthKey) return 'Never';
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

function getNextRunDate(dayOfMonth: number, lastExecutedMonth: string | null): string {
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const runThisMonth = lastExecutedMonth !== currentKey && now.getDate() < dayOfMonth;
  const target = runThisMonth
    ? new Date(now.getFullYear(), now.getMonth(), dayOfMonth)
    : lastExecutedMonth !== currentKey && now.getDate() >= dayOfMonth
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
      : new Date(now.getFullYear(), now.getMonth() + 1, dayOfMonth);

  return target.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function FinanceAutomationTab({ month }: { month: string }) {
  const { data: rules } = useRecurringRules();
  const { data: categories } = useFinanceCategories();
  const { data: summary } = useFinanceSummary(month);
  const mutations = useFinanceMutations();

  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [deletingRuleId, setDeletingRuleId] = useState<string | null>(null);

  const [salaryExpected, setSalaryExpected] = useState('');
  const [savingsGoal, setSavingsGoal] = useState('');
  const [totalBudget, setTotalBudget] = useState('');

  const [ruleForm, setRuleForm] = useState({
    title: '',
    amount: '',
    type: 'EXPENSE' as FinanceType,
    categoryId: '',
    paymentMethod: 'UPI' as PaymentMethod,
    dayOfMonth: '1',
  });

  useEffect(() => {
    if (summary?.budget) {
      setSalaryExpected(summary.budget.salaryExpected ? String(summary.budget.salaryExpected) : '');
      setSavingsGoal(summary.budget.savingsGoal ? String(summary.budget.savingsGoal) : '');
      setTotalBudget(summary.budget.totalBudget ? String(summary.budget.totalBudget) : '');
    }
  }, [summary?.budget]);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    mutations.upsertBudget.mutate({
      month,
      salaryExpected: Number(salaryExpected) || 0,
      savingsGoal: Number(savingsGoal) || 0,
      totalBudget: Number(totalBudget) || 0,
    });
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(ruleForm.amount);
    const day = Number(ruleForm.dayOfMonth);
    if (!ruleForm.title.trim() || !amount || day < 1 || day > 28) return;
    await mutations.createRule.mutateAsync({
      title: ruleForm.title.trim(),
      amount,
      type: ruleForm.type,
      categoryId: ruleForm.categoryId || null,
      paymentMethod: ruleForm.paymentMethod,
      dayOfMonth: day,
      isActive: true,
    });
    setRuleForm({
      title: '',
      amount: '',
      type: 'EXPENSE',
      categoryId: '',
      paymentMethod: 'UPI',
      dayOfMonth: '1',
    });
    setRuleModalOpen(false);
  };

  const expenseCategories = (categories ?? []).filter((c) => c.type === 'EXPENSE');
  const ruleCategories = (categories ?? []).filter((c) => c.type === ruleForm.type);

  return (
    <div className="space-y-4">
      {/* Monthly Salary & Fixed Bills Automation */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <Repeat className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
              <h3 className="text-[13px] font-semibold text-foreground">
                Recurring Rules — Monthly Salary & Fixed Bills
              </h3>
            </div>
            <p className="mt-0.5 text-[11.5px] text-muted">
              Auto-runs daily at 09:00 IST + catch-up on server startup. Atomic lock prevents duplicate credits.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => mutations.runRulesNow.mutate()}
              disabled={mutations.runRulesNow.isPending}
            >
              <Play className="h-3 w-3" strokeWidth={1.75} />
              Run Due Rules
            </Button>
            <Button size="xs" onClick={() => setRuleModalOpen(true)}>
              <Plus className="h-3 w-3" strokeWidth={1.75} />
              Add Rule
            </Button>
          </div>
        </div>

        <div className="divide-y divide-border">
          {(rules ?? []).length === 0 ? (
            <div className="px-4 py-10 text-center text-[12px] text-muted">
              No recurring rules configured. Add your monthly salary or rent to automate tracking.
            </div>
          ) : (
            (rules ?? []).map((rule) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-hover transition-colors"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Switch
                    checked={rule.isActive}
                    onCheckedChange={(checked) =>
                      mutations.updateRule.mutate({ id: rule.id, isActive: checked })
                    }
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'truncate text-[13px] font-medium',
                          rule.isActive ? 'text-foreground' : 'text-muted line-through'
                        )}
                      >
                        {rule.title}
                      </span>
                      <Badge variant={rule.type === 'INCOME' ? 'emerald' : 'default'}>
                        {rule.type === 'INCOME' ? 'Auto-Credit' : 'Auto-Bill'}
                      </Badge>
                      <span className="hidden sm:inline font-mono text-[10.5px] text-muted">
                        Day {rule.dayOfMonth}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-muted tabular-nums">
                      <span>
                        Last {rule.type === 'INCOME' ? 'credited' : 'posted'}:{' '}
                        <span className="text-foreground-secondary">
                          {formatMonthLabel(rule.lastExecutedMonth)}
                        </span>
                      </span>
                      <span>·</span>
                      <span>
                        Next run:{' '}
                        <span className="text-foreground-secondary">
                          {rule.isActive ? getNextRunDate(rule.dayOfMonth, rule.lastExecutedMonth) : 'Paused'}
                        </span>
                      </span>
                      <span>·</span>
                      <span>{PAYMENT_METHOD_LABELS[rule.paymentMethod]}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'font-mono text-[13px] font-semibold tabular-nums',
                      rule.type === 'INCOME' ? 'text-semantic-emerald' : 'text-semantic-red'
                    )}
                  >
                    {rule.type === 'INCOME' ? '+' : '-'}
                    {formatINR(rule.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeletingRuleId(rule.id)}
                    className="rounded p-1.5 text-muted hover:bg-semantic-red/10 hover:text-semantic-red"
                    title="Delete rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Monthly Budget & Savings Goal */}
      <section className="rounded-lg border border-border bg-surface p-4">
        <h3 className="text-[13px] font-semibold text-foreground">
          Monthly Targets ({formatMonthLabel(month)})
        </h3>
        <p className="mt-0.5 text-[11.5px] text-muted">
          Set expected salary, savings target, and total monthly spend cap.
        </p>
        <form
          onSubmit={handleSaveBudget}
          className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Expected Salary (₹)
            </label>
            <Input
              type="number"
              value={salaryExpected}
              onChange={(e) => setSalaryExpected(e.target.value)}
              placeholder="55000"
              className="font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Savings Goal (₹)
            </label>
            <Input
              type="number"
              value={savingsGoal}
              onChange={(e) => setSavingsGoal(e.target.value)}
              placeholder="20000"
              className="font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Total Budget Cap (₹)
            </label>
            <Input
              type="number"
              value={totalBudget}
              onChange={(e) => setTotalBudget(e.target.value)}
              placeholder="35000"
              className="font-mono tabular-nums"
            />
          </div>
          <Button type="submit" size="sm" disabled={mutations.upsertBudget.isPending}>
            Save Targets
          </Button>
        </form>
      </section>

      {/* Per-Category Budget Limits */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-[13px] font-semibold text-foreground">Category Budget Limits</h3>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Highlights amber at ≥80% and red at ≥100% spend.
          </p>
        </div>
        <div className="divide-y divide-border">
          {expenseCategories.map((cat) => {
            const breakdown = summary?.categoryBreakdown.find((b) => b.categoryId === cat.id);
            const spent = breakdown?.spent ?? 0;
            const pct = cat.monthlyBudget && cat.monthlyBudget > 0 ? Math.round((spent / cat.monthlyBudget) * 100) : 0;
            const barColor =
              pct >= 100 ? 'var(--semantic-red)' : pct >= 80 ? 'var(--semantic-amber)' : cat.color;

            return (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="min-w-[160px] flex-1">
                  <div className="flex items-center gap-2">
                    <CategoryDot color={cat.color} />
                    <span className="text-[12.5px] font-medium text-foreground">{cat.name}</span>
                    {pct >= 100 && <Badge variant="danger">Over {pct}%</Badge>}
                    {pct >= 80 && pct < 100 && <Badge variant="amber">{pct}% used</Badge>}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <ProgressBar value={pct} color={barColor} className="max-w-[260px]" />
                    <span className="font-mono text-[10.5px] text-muted tabular-nums">
                      {formatINR(spent)} spent
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] text-muted">₹</span>
                  <Input
                    type="number"
                    defaultValue={cat.monthlyBudget ?? ''}
                    key={`${cat.id}-${cat.monthlyBudget}`}
                    placeholder="No limit"
                    onBlur={(e) => {
                      const val = e.target.value.trim() === '' ? null : Number(e.target.value);
                      if (val !== cat.monthlyBudget) {
                        mutations.updateCategory.mutate({ id: cat.id, monthlyBudget: val });
                      }
                    }}
                    className="h-7 w-[110px] font-mono text-[12px] tabular-nums"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Recurring Rule Dialog */}
      <Dialog open={ruleModalOpen} onOpenChange={setRuleModalOpen}>
        <DialogContent
          title="New Recurring Rule"
          description="Schedule automated monthly salary credit or fixed bills (day 1–28)."
          className="max-w-[460px]"
        >
          <form onSubmit={handleCreateRule} className="space-y-3 p-4">
            <div className="inline-flex w-full rounded-md border border-border-strong bg-elevated p-0.5">
              {(['INCOME', 'EXPENSE'] as FinanceType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setRuleForm({ ...ruleForm, type: t, categoryId: '' })}
                  className={`flex-1 rounded-[4px] py-1 text-[12px] font-medium ${
                    ruleForm.type === t
                      ? t === 'INCOME'
                        ? 'bg-semantic-emerald/15 text-semantic-emerald'
                        : 'bg-semantic-red/15 text-semantic-red'
                      : 'text-muted'
                  }`}
                >
                  {t === 'INCOME' ? 'Monthly Income (Salary)' : 'Fixed Expense (Bill)'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Title
                </label>
                <Input
                  value={ruleForm.title}
                  onChange={(e) => setRuleForm({ ...ruleForm, title: e.target.value })}
                  placeholder={ruleForm.type === 'INCOME' ? 'Monthly Salary' : 'Room Rent'}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Amount (₹)
                </label>
                <Input
                  type="number"
                  min="1"
                  value={ruleForm.amount}
                  onChange={(e) => setRuleForm({ ...ruleForm, amount: e.target.value })}
                  placeholder="45000"
                  className="font-mono tabular-nums"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Day (1–28)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="28"
                  value={ruleForm.dayOfMonth}
                  onChange={(e) => setRuleForm({ ...ruleForm, dayOfMonth: e.target.value })}
                  className="font-mono tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Category
                </label>
                <SelectNative
                  value={ruleForm.categoryId}
                  onChange={(e) => setRuleForm({ ...ruleForm, categoryId: e.target.value })}
                >
                  <option value="">None</option>
                  {ruleCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Method
                </label>
                <SelectNative
                  value={ruleForm.paymentMethod}
                  onChange={(e) =>
                    setRuleForm({ ...ruleForm, paymentMethod: e.target.value as PaymentMethod })
                  }
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </SelectNative>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" onClick={() => setRuleModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={mutations.createRule.isPending}>
                Save Rule
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingRuleId)}
        title="Delete recurring rule?"
        description="Past transactions posted by this rule will remain safely in your ledger."
        confirmLabel="Delete rule"
        destructive
        onCancel={() => setDeletingRuleId(null)}
        onConfirm={async () => {
          if (!deletingRuleId) return;
          await mutations.deleteRule.mutateAsync(deletingRuleId);
          setDeletingRuleId(null);
        }}
      />
    </div>
  );
}
