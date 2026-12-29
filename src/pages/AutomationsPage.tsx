import { Play, Plus, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import { useOsMutations, useSmartRules } from '@/hooks/useOs';
import type { SmartRuleAction, SmartRuleTrigger } from '@/types/os';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge, Input, SelectNative, Skeleton, Switch } from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/shared/Glyphs';

const TRIGGER_LABELS: Record<SmartRuleTrigger, string> = {
  BUDGET_THRESHOLD: 'Budget threshold',
  TASK_OVERDUE_DAYS: 'Task overdue (days)',
  SALARY_CREDITED: 'Salary credited',
};

const ACTION_LABELS: Record<SmartRuleAction, string> = {
  CREATE_TASK: 'Create task',
  BUMP_PRIORITY: 'Bump priority → HIGH',
  CREATE_NOTIFICATION: 'Log alert',
};

export function AutomationsPage() {
  const { data: rules, isLoading } = useSmartRules();
  const mutations = useOsMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    triggerType: 'BUDGET_THRESHOLD' as SmartRuleTrigger,
    categoryName: 'Food',
    percent: '80',
    days: '3',
    actionType: 'CREATE_NOTIFICATION' as SmartRuleAction,
    taskTitle: 'Transfer ₹10,000 to Savings',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const config =
      form.triggerType === 'BUDGET_THRESHOLD'
        ? { categoryName: form.categoryName, percent: Number(form.percent) || 80 }
        : form.triggerType === 'TASK_OVERDUE_DAYS'
          ? { days: Number(form.days) || 3 }
          : {};

    const actionPayload =
      form.actionType === 'CREATE_TASK'
        ? { title: form.taskTitle.trim() || form.name.trim(), priority: 'HIGH', type: 'PERSONAL' }
        : form.actionType === 'BUMP_PRIORITY'
          ? { priority: 'HIGH' }
          : { title: form.name.trim() };

    await mutations.createRule.mutateAsync({
      name: form.name.trim(),
      triggerType: form.triggerType,
      config,
      actionType: form.actionType,
      actionPayload,
      isActive: true,
    });
    setForm({ ...form, name: '' });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <p className="font-mono text-[11px] text-muted tabular-nums">
            Event-driven + daily 09:15 IST cron · idempotent lastTriggeredKey locks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => mutations.evaluateRules.mutate()}
            disabled={mutations.evaluateRules.isPending}
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
            Evaluate Now
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            New Rule
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[10px] border border-border bg-surface shadow-[var(--shadow-card)] divide-y divide-border">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : (rules ?? []).length === 0 ? (
          <div className="px-4 py-12 text-center text-[12.5px] text-muted">
            No smart rules configured.
          </div>
        ) : (
          (rules ?? []).map((rule) => (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-hover transition-colors"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Switch
                  checked={rule.isActive}
                  onCheckedChange={(checked) =>
                    mutations.updateRule.mutate({ id: rule.id, isActive: checked })
                  }
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Zap className="h-3.5 w-3.5 text-accent shrink-0" strokeWidth={1.75} />
                    <span className="truncate text-[13px] font-semibold text-foreground">
                      {rule.name}
                    </span>
                    <Badge variant="default">{TRIGGER_LABELS[rule.triggerType]}</Badge>
                    <Badge variant="accent">{ACTION_LABELS[rule.actionType]}</Badge>
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] text-muted tabular-nums">
                    {rule.triggerType === 'BUDGET_THRESHOLD' && (
                      <span>
                        IF {String(rule.config.categoryName ?? 'Category')} ≥ {String(rule.config.percent ?? 80)}% ·{' '}
                      </span>
                    )}
                    {rule.triggerType === 'TASK_OVERDUE_DAYS' && (
                      <span>IF overdue &gt; {String(rule.config.days ?? 3)} days · </span>
                    )}
                    <span>
                      Last triggered:{' '}
                      <span className="text-foreground-secondary">
                        {rule.lastTriggeredKey ?? 'Never'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDeletingId(rule.id)}
                className="rounded-[6px] p-1.5 text-muted hover:bg-semantic-red/10 hover:text-semantic-red"
                title="Delete rule"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ))
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          title="New Smart Rule"
          description="Automate cross-module workflows between Finance and Tasks."
          className="max-w-[480px]"
        >
          <form onSubmit={handleCreate} className="space-y-3 p-4">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Rule Name
              </label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Travel budget 90% warning"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Trigger
                </label>
                <SelectNative
                  value={form.triggerType}
                  onChange={(e) => setForm({ ...form, triggerType: e.target.value as SmartRuleTrigger })}
                >
                  <option value="BUDGET_THRESHOLD">Budget threshold</option>
                  <option value="TASK_OVERDUE_DAYS">Task overdue (days)</option>
                  <option value="SALARY_CREDITED">Salary credited</option>
                </SelectNative>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Action
                </label>
                <SelectNative
                  value={form.actionType}
                  onChange={(e) => setForm({ ...form, actionType: e.target.value as SmartRuleAction })}
                >
                  <option value="CREATE_NOTIFICATION">Log alert</option>
                  <option value="CREATE_TASK">Create task</option>
                  <option value="BUMP_PRIORITY">Bump priority → HIGH</option>
                </SelectNative>
              </div>
            </div>

            {form.triggerType === 'BUDGET_THRESHOLD' && (
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  value={form.categoryName}
                  onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                  placeholder="Category (e.g. Food)"
                />
                <Input
                  type="number"
                  min={10}
                  max={200}
                  value={form.percent}
                  onChange={(e) => setForm({ ...form, percent: e.target.value })}
                  placeholder="80"
                  className="font-mono"
                />
              </div>
            )}

            {form.triggerType === 'TASK_OVERDUE_DAYS' && (
              <Input
                type="number"
                min={1}
                max={60}
                value={form.days}
                onChange={(e) => setForm({ ...form, days: e.target.value })}
                placeholder="Overdue days (e.g. 3)"
                className="font-mono"
              />
            )}

            {form.actionType === 'CREATE_TASK' && (
              <Input
                value={form.taskTitle}
                onChange={(e) => setForm({ ...form, taskTitle: e.target.value })}
                placeholder="Task title to auto-create"
              />
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Rule</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingId)}
        title="Delete automation rule?"
        description="Existing tasks and alerts created by this rule remain untouched."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeletingId(null)}
        onConfirm={async () => {
          if (!deletingId) return;
          await mutations.deleteRule.mutateAsync(deletingId);
          setDeletingId(null);
        }}
      />
    </div>
  );
}
