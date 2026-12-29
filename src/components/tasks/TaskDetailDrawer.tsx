import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Check,
  History,
  Loader2,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  useAiBreakdown,
  useCategories,
  useDeleteTask,
  useProjects,
  useReminderMutations,
  useSubtaskMutations,
  useTask,
  useUpdateTask,
} from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import { useOsMutations } from '@/hooks/useOs';
import type { PaymentMethod } from '@/types/finance';
import type { Priority, TaskStatus, TaskType } from '@/types';
import { formatTaskCode, relativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, ProgressBar, SelectNative, Skeleton, Textarea } from '@/components/ui/primitives';
import { ConfirmDialog, PriorityIcon, StatusIcon } from '@/components/shared/Glyphs';
import { AiNotice } from '@/components/shared/AiNotice';

export function TaskDetailDrawer() {
  const { selectedTaskId, closeTaskDrawer } = useAppStore();
  const { data: task, isLoading } = useTask(selectedTaskId);
  const { data: categories } = useCategories();
  const { data: projects } = useProjects(false);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const subtaskMutations = useSubtaskMutations(selectedTaskId ?? '');
  const reminderMutations = useReminderMutations();
  const osMutations = useOsMutations();
  const aiBreakdown = useAiBreakdown();

  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseMethod, setExpenseMethod] = useState<PaymentMethod>('UPI');
  const [actualMinsDraft, setActualMinsDraft] = useState('');

  const [titleDraft, setTitleDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [newTag, setNewTag] = useState('');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderAt, setReminderAt] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // AI Subtask Architect preview state
  const [aiSuggestions, setAiSuggestions] = useState<Array<{ title: string; selected: boolean; estimatedMinutes?: number }>>([]);
  const [aiRationale, setAiRationale] = useState<string | null>(null);
  const [aiError, setAiError] = useState<unknown>(null);

  useEffect(() => {
    if (task) {
      setTitleDraft(task.title);
      setDescDraft(task.description ?? '');
      setReminderTitle(`Check ${formatTaskCode(task.taskNumber)}: ${task.title.slice(0, 60)}`);
    }
  }, [task?.id, task?.title, task?.description, task?.taskNumber]);

  useEffect(() => {
    setAiSuggestions([]);
    setAiRationale(null);
    setAiError(null);
    setConfirmDelete(false);
  }, [selectedTaskId]);

  const handlePatch = (patch: Record<string, unknown>) => {
    if (!task) return;
    updateTask.mutate({ id: task.id, ...patch });
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim() || !task) return;
    await subtaskMutations.create.mutateAsync(newSubtask.trim());
    setNewSubtask('');
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newTag.trim()) return;
    const cleaned = newTag.trim().replace(/^#/, '').toLowerCase();
    if (!cleaned || task.tags.includes(cleaned)) {
      setNewTag('');
      return;
    }
    handlePatch({ tags: [...task.tags, cleaned] });
    setNewTag('');
  };

  const handleRemoveTag = (tag: string) => {
    if (!task) return;
    handlePatch({ tags: task.tags.filter((t) => t !== tag) });
  };

  const handleBreakdown = async () => {
    if (!task) return;
    setAiError(null);
    try {
      const res = await aiBreakdown.mutateAsync({
        taskId: task.id,
        title: task.title,
        description: task.description,
        type: task.type,
      });
      setAiSuggestions(res.subtasks.map((s) => ({ ...s, selected: true })));
      setAiRationale(res.rationale);
    } catch (err) {
      setAiError(err);
    }
  };

  const handleInsertAiSubtasks = async () => {
    const selected = aiSuggestions.filter((s) => s.selected).map((s) => s.title);
    if (selected.length === 0) return;
    await subtaskMutations.bulkCreate.mutateAsync(selected);
    setAiSuggestions([]);
    setAiRationale(null);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !reminderAt || !reminderTitle.trim()) return;
    await reminderMutations.create.mutateAsync({
      taskId: task.id,
      title: reminderTitle.trim(),
      remindAt: new Date(reminderAt).toISOString(),
    });
    setReminderAt('');
  };

  const completedSubtasks = task ? task.subtasks.filter((s) => s.isCompleted).length : 0;
  const totalSubtasks = task ? task.subtasks.length : 0;
  const subtaskPct = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

  return (
    <AnimatePresence>
      {selectedTaskId && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={closeTaskDrawer}
            className="fixed inset-0 z-40 bg-black/45"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[540px] flex-col border-l border-border-strong bg-surface shadow-modal"
          >
            {/* Header */}
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                {task && (
                  <>
                    <StatusIcon status={task.status} />
                    <span className="font-mono text-[12px] font-medium text-muted tabular-nums">
                      {formatTaskCode(task.taskNumber)}
                    </span>
                    <PriorityIcon priority={task.priority} />
                  </>
                )}
              </div>
              <div className="flex items-center gap-1">
                {task && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    title="Delete task"
                    className="flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-semantic-red/10 hover:text-semantic-red"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeTaskDrawer}
                  title="Close (Esc)"
                  className="flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-hover hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {isLoading || !task ? (
                <div className="space-y-3">
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-28 w-full" />
                </div>
              ) : (
                <>
                  {/* Title & Notes */}
                  <div className="space-y-2.5">
                    <input
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onBlur={() => {
                        if (titleDraft.trim() && titleDraft.trim() !== task.title) {
                          handlePatch({ title: titleDraft.trim() });
                        }
                      }}
                      className="w-full bg-transparent text-[17px] font-semibold tracking-tight text-foreground focus:outline-none"
                    />
                    <Textarea
                      value={descDraft}
                      onChange={(e) => setDescDraft(e.target.value)}
                      onBlur={() => {
                        if ((descDraft || null) !== (task.description || null)) {
                          handlePatch({ description: descDraft || null });
                        }
                      }}
                      placeholder="Add technical notes, spec links, or acceptance criteria..."
                      className="min-h-[82px] bg-canvas/60 text-[12.5px] leading-relaxed"
                    />
                  </div>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-lg border border-border bg-canvas/50 p-3 text-[12px]">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Status
                      </label>
                      <SelectNative
                        value={task.status}
                        onChange={(e) => handlePatch({ status: e.target.value as TaskStatus })}
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="REVIEW">Review</option>
                        <option value="COMPLETED">Completed</option>
                      </SelectNative>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Priority
                      </label>
                      <SelectNative
                        value={task.priority}
                        onChange={(e) => handlePatch({ priority: e.target.value as Priority })}
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </SelectNative>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Type
                      </label>
                      <SelectNative
                        value={task.type}
                        onChange={(e) => handlePatch({ type: e.target.value as TaskType })}
                      >
                        <option value="DEVELOPER">Developer</option>
                        <option value="JOB_SEARCH">Job Search</option>
                        <option value="LEARNING">Learning</option>
                        <option value="PERSONAL">Personal</option>
                        <option value="PROJECT">Project</option>
                        <option value="OTHER">Other</option>
                      </SelectNative>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Estimate (min)
                      </label>
                      <Input
                        type="number"
                        min={5}
                        max={1440}
                        defaultValue={task.estimatedDuration ?? ''}
                        key={`${task.id}-dur-${task.estimatedDuration}`}
                        onBlur={(e) => {
                          const val = e.target.value ? Number(e.target.value) : null;
                          if (val !== task.estimatedDuration) {
                            handlePatch({ estimatedDuration: val });
                          }
                        }}
                        className="font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Category
                      </label>
                      <SelectNative
                        value={task.categoryId ?? ''}
                        onChange={(e) => handlePatch({ categoryId: e.target.value || null })}
                      >
                        <option value="">Uncategorized</option>
                        {(categories ?? []).map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </SelectNative>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Project
                      </label>
                      <SelectNative
                        value={task.projectId ?? ''}
                        onChange={(e) => handlePatch({ projectId: e.target.value || null })}
                      >
                        <option value="">No project</option>
                        {(projects ?? []).map((proj) => (
                          <option key={proj.id} value={proj.id}>
                            {proj.code} — {proj.name}
                          </option>
                        ))}
                      </SelectNative>
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Due Date
                      </label>
                      <Input
                        type="date"
                        value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                        onChange={(e) => handlePatch({ dueDate: e.target.value || null })}
                        className="font-mono text-[12px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                        Due Time
                      </label>
                      <Input
                        type="time"
                        value={task.dueTime ?? ''}
                        onChange={(e) => handlePatch({ dueTime: e.target.value || null })}
                        className="font-mono text-[12px]"
                      />
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                      <Tag className="h-3 w-3" strokeWidth={1.5} />
                      Tags
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {task.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-[4px] border border-border-strong bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-foreground-secondary"
                        >
                          #{tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="text-muted hover:text-foreground"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))}
                      <form onSubmit={handleAddTag} className="inline-flex">
                        <input
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          placeholder="+ tag"
                          className="h-6 w-20 rounded border border-dashed border-border-strong bg-transparent px-1.5 font-mono text-[11px] text-foreground placeholder:text-muted focus:w-28 focus:border-accent focus:outline-none transition-all"
                        />
                      </form>
                    </div>
                  </div>

                  {/* Subtasks + AI Subtask Architect */}
                  <div className="rounded-lg border border-border bg-canvas/40 p-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                          Subtasks
                        </span>
                        <span className="font-mono text-[11px] text-foreground-secondary tabular-nums">
                          {completedSubtasks}/{totalSubtasks}
                        </span>
                      </div>
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => void handleBreakdown()}
                        disabled={aiBreakdown.isPending}
                      >
                        {aiBreakdown.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-accent" strokeWidth={1.75} />
                        )}
                        Break down with AI
                      </Button>
                    </div>

                    {totalSubtasks > 0 && <ProgressBar value={subtaskPct} className="mb-3" />}

                    {aiError !== null && (
                      <div className="mb-3">
                        <AiNotice error={aiError} />
                      </div>
                    )}

                    {/* AI Suggestions Review Panel */}
                    {aiSuggestions.length > 0 && (
                      <div className="mb-3 rounded-md border border-accent-border bg-accent-muted/30 p-2.5">
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-[11px] font-medium text-accent">
                            Review AI subtask plan
                          </span>
                          <button
                            type="button"
                            onClick={() => setAiSuggestions([])}
                            className="text-[10.5px] text-muted hover:text-foreground"
                          >
                            Dismiss
                          </button>
                        </div>
                        {aiRationale && (
                          <p className="mb-2 text-[11px] text-foreground-secondary">{aiRationale}</p>
                        )}
                        <div className="space-y-1">
                          {aiSuggestions.map((s, idx) => (
                            <label
                              key={`${s.title}-${idx}`}
                              className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-surface/60"
                            >
                              <input
                                type="checkbox"
                                checked={s.selected}
                                onChange={() =>
                                  setAiSuggestions((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, selected: !item.selected } : item
                                    )
                                  )
                                }
                                className="mt-0.5 accent-[var(--accent)]"
                              />
                              <span className="flex-1 text-[12px] text-foreground">{s.title}</span>
                              {s.estimatedMinutes && (
                                <span className="font-mono text-[10px] text-muted tabular-nums">
                                  {s.estimatedMinutes}m
                                </span>
                              )}
                            </label>
                          ))}
                        </div>
                        <div className="mt-2 flex justify-end">
                          <Button
                            size="xs"
                            onClick={() => void handleInsertAiSubtasks()}
                            disabled={subtaskMutations.bulkCreate.isPending}
                          >
                            Insert {aiSuggestions.filter((s) => s.selected).length} selected
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Existing Subtasks */}
                    <div className="space-y-1">
                      {task.subtasks.map((st) => (
                        <div
                          key={st.id}
                          className="group flex items-center gap-2 rounded px-1.5 py-1 hover:bg-hover"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              subtaskMutations.update.mutate({
                                subtaskId: st.id,
                                isCompleted: !st.isCompleted,
                              })
                            }
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                              st.isCompleted
                                ? 'border-semantic-emerald bg-semantic-emerald text-white'
                                : 'border-border-strong bg-surface hover:border-accent'
                            }`}
                          >
                            {st.isCompleted && <Check className="h-2.5 w-2.5" strokeWidth={2.5} />}
                          </button>
                          <span
                            className={`flex-1 text-[12.5px] ${
                              st.isCompleted ? 'text-muted line-through' : 'text-foreground'
                            }`}
                          >
                            {st.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => subtaskMutations.remove.mutate(st.id)}
                            className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-muted hover:text-semantic-red"
                          >
                            <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddSubtask} className="mt-2 flex items-center gap-1.5">
                      <Input
                        value={newSubtask}
                        onChange={(e) => setNewSubtask(e.target.value)}
                        placeholder="Add subtask..."
                        className="h-7 text-[12px]"
                      />
                      <Button type="submit" size="xs" variant="secondary" disabled={!newSubtask.trim()}>
                        <Plus className="h-3 w-3" />
                      </Button>
                    </form>
                  </div>

                  {/* Task <-> Finance Quick Link */}
                  <div className="rounded-lg border border-border bg-canvas/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                        <Wallet className="h-3 w-3 text-accent" strokeWidth={1.5} />
                        {task.linkedTransactionId ? 'Expense linked' : 'Time ↔ Expense link'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpenseOpen((o) => !o)}
                        className="text-[11px] font-medium text-accent hover:underline"
                      >
                        {expenseOpen ? 'Close' : task.linkedTransactionId ? 'Log another?' : 'Add expense?'}
                      </button>
                    </div>
                    {expenseOpen && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const amt = Number(expenseAmount);
                          if (!Number.isFinite(amt) || amt <= 0) return;
                          await osMutations.logTaskExpense.mutateAsync({
                            taskId: task.id,
                            amount: amt,
                            paymentMethod: expenseMethod,
                            actualMinutes: actualMinsDraft ? Number(actualMinsDraft) : undefined,
                          });
                          setExpenseAmount('');
                          setActualMinsDraft('');
                          setExpenseOpen(false);
                        }}
                        className="mt-2.5 flex flex-wrap items-center gap-1.5"
                      >
                        <Input
                          type="number"
                          min="1"
                          step="0.01"
                          value={expenseAmount}
                          onChange={(e) => setExpenseAmount(e.target.value)}
                          placeholder="₹ Amount"
                          className="h-7 w-[105px] font-mono text-[12px]"
                          required
                        />
                        <SelectNative
                          value={expenseMethod}
                          onChange={(e) => setExpenseMethod(e.target.value as PaymentMethod)}
                          className="h-7 w-[105px] text-[11.5px]"
                        >
                          <option value="UPI">UPI</option>
                          <option value="CASH">Cash</option>
                          <option value="CREDIT_CARD">Credit Card</option>
                          <option value="DEBIT_CARD">Debit Card</option>
                          <option value="BANK_TRANSFER">Bank</option>
                        </SelectNative>
                        <Input
                          type="number"
                          min="1"
                          value={actualMinsDraft}
                          onChange={(e) => setActualMinsDraft(e.target.value)}
                          placeholder="Mins spent"
                          className="h-7 w-[92px] font-mono text-[11.5px]"
                        />
                        <Button
                          type="submit"
                          size="xs"
                          disabled={osMutations.logTaskExpense.isPending}
                        >
                          Link ₹
                        </Button>
                      </form>
                    )}
                  </div>

                  {/* Reminders */}
                  <div className="rounded-lg border border-border bg-canvas/40 p-3">
                    <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                      <Bell className="h-3 w-3" strokeWidth={1.5} />
                      Reminders
                    </div>
                    {task.reminders.length > 0 && (
                      <div className="mb-2.5 space-y-1.5">
                        {task.reminders.map((rem) => (
                          <div
                            key={rem.id}
                            className="flex items-center justify-between gap-2 rounded border border-border bg-surface px-2.5 py-1.5 text-[11.5px]"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-medium text-foreground">{rem.title}</div>
                              <div className="font-mono text-[10px] text-muted tabular-nums">
                                {new Date(rem.remindAt).toLocaleString()} · {rem.status}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => reminderMutations.remove.mutate(rem.id)}
                              className="text-muted hover:text-semantic-red"
                            >
                              <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <form onSubmit={handleAddReminder} className="flex flex-col gap-1.5 sm:flex-row">
                      <Input
                        value={reminderTitle}
                        onChange={(e) => setReminderTitle(e.target.value)}
                        placeholder="Reminder note"
                        className="h-7 flex-1 text-[12px]"
                      />
                      <Input
                        type="datetime-local"
                        value={reminderAt}
                        onChange={(e) => setReminderAt(e.target.value)}
                        className="h-7 w-full sm:w-[175px] font-mono text-[11px]"
                      />
                      <Button
                        type="submit"
                        size="xs"
                        variant="secondary"
                        disabled={!reminderAt || reminderMutations.create.isPending}
                      >
                        Set
                      </Button>
                    </form>
                  </div>

                  {/* Activity Log */}
                  <div>
                    <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                      <History className="h-3 w-3" strokeWidth={1.5} />
                      Activity
                    </div>
                    <div className="space-y-2 border-l border-border pl-3">
                      {(task.activityLogs ?? []).length === 0 ? (
                        <p className="text-[11.5px] text-muted">No recorded events yet.</p>
                      ) : (
                        (task.activityLogs ?? []).map((log) => (
                          <div key={log.id} className="text-[11.5px]">
                            <p className="text-foreground-secondary">{log.summary}</p>
                            <span className="font-mono text-[10px] text-muted tabular-nums">
                              {relativeTime(log.createdAt)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <ConfirmDialog
              open={confirmDelete}
              title={`Delete ${task ? formatTaskCode(task.taskNumber) : 'task'}?`}
              description="This permanently removes the task along with its subtasks and reminders from PostgreSQL."
              confirmLabel="Delete task"
              destructive
              onCancel={() => setConfirmDelete(false)}
              onConfirm={async () => {
                if (!task) return;
                await deleteTask.mutateAsync(task.id);
                setConfirmDelete(false);
                closeTaskDrawer();
                toast.success('Task removed');
              }}
            />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
