import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  useAiParseCapture,
  useAiTriage,
  useCategories,
  useCreateTask,
  useProjects,
} from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, SelectNative, Textarea } from '@/components/ui/primitives';
import { AiNotice } from '@/components/shared/AiNotice';

const taskFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(240),
  description: z.string().max(5000).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  type: z.enum(['PERSONAL', 'DEVELOPER', 'LEARNING', 'JOB_SEARCH', 'PROJECT', 'OTHER']),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  estimatedDuration: z.string().optional(),
  tags: z.string().optional(),
  categoryId: z.string().optional(),
  projectId: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskFormSchema>;

export function QuickCreateModal() {
  const { quickCreateOpen, quickCreatePreset, closeQuickCreate } = useAppStore();
  const { data: categories } = useCategories();
  const { data: projects } = useProjects(false);
  const createTask = useCreateTask();
  const aiParse = useAiParseCapture();
  const aiTriage = useAiTriage();

  const [aiMode, setAiMode] = useState(false);
  const [nlInput, setNlInput] = useState('');
  const [aiError, setAiError] = useState<unknown>(null);
  const [triageNote, setTriageNote] = useState<string | null>(null);

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'TODO',
      priority: 'MEDIUM',
      type: 'DEVELOPER',
      dueDate: '',
      dueTime: '',
      estimatedDuration: '',
      tags: '',
      categoryId: '',
      projectId: '',
    },
  });

  useEffect(() => {
    if (quickCreateOpen) {
      setAiMode(Boolean(quickCreatePreset?.startInAiMode));
      setNlInput('');
      setAiError(null);
      setTriageNote(null);
      form.reset({
        title: '',
        description: '',
        status: quickCreatePreset?.status ?? 'TODO',
        priority: 'MEDIUM',
        type: 'DEVELOPER',
        dueDate: quickCreatePreset?.dueDate ?? '',
        dueTime: '',
        estimatedDuration: '',
        tags: '',
        categoryId: quickCreatePreset?.categoryId ?? '',
        projectId: quickCreatePreset?.projectId ?? '',
      });
    }
  }, [quickCreateOpen, quickCreatePreset, form]);

  const handleParseNl = async () => {
    if (!nlInput.trim()) return;
    setAiError(null);
    try {
      const parsed = await aiParse.mutateAsync(nlInput.trim());
      form.setValue('title', parsed.title);
      form.setValue('type', parsed.type);
      form.setValue('priority', parsed.priority);
      form.setValue('dueDate', parsed.dueDate ?? '');
      form.setValue('dueTime', parsed.dueTime ?? '');
      form.setValue('estimatedDuration', parsed.estimatedDuration ? String(parsed.estimatedDuration) : '');
      form.setValue('tags', parsed.tags.join(', '));
      form.setValue('categoryId', parsed.categoryId ?? '');
      form.setValue('projectId', parsed.projectId ?? '');
      setAiMode(false);
      setTriageNote(parsed.confidenceNote || `Parsed by ${parsed.model}. Review and hit Create.`);
    } catch (err) {
      setAiError(err);
    }
  };

  const handleSmartTriage = async () => {
    const title = form.getValues('title').trim();
    if (title.length < 2) {
      toast.info('Enter a task title first to run Smart Triage');
      return;
    }
    setAiError(null);
    try {
      const suggestion = await aiTriage.mutateAsync({
        title,
        description: form.getValues('description') || null,
      });
      form.setValue('priority', suggestion.priority);
      form.setValue('type', suggestion.type);
      if (suggestion.categoryId) form.setValue('categoryId', suggestion.categoryId);
      if (suggestion.projectId) form.setValue('projectId', suggestion.projectId);
      form.setValue('estimatedDuration', String(suggestion.estimatedDuration));
      if (suggestion.suggestedTags.length) {
        form.setValue('tags', suggestion.suggestedTags.join(', '));
      }
      setTriageNote(suggestion.reasoning);
    } catch (err) {
      setAiError(err);
    }
  };

  const onSubmit = async (values: TaskFormValues) => {
    const parsedDuration = values.estimatedDuration ? Number(values.estimatedDuration) : null;
    await createTask.mutateAsync({
      title: values.title,
      description: values.description || null,
      status: values.status,
      priority: values.priority,
      type: values.type,
      dueDate: values.dueDate || null,
      dueTime: values.dueTime || null,
      estimatedDuration:
        parsedDuration && Number.isFinite(parsedDuration) && parsedDuration >= 5
          ? Math.round(parsedDuration)
          : null,
      tags: (values.tags ?? '')
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean),
      categoryId: values.categoryId || null,
      projectId: values.projectId || null,
    });
    toast.success('Task created');
    closeQuickCreate();
  };

  return (
    <Dialog open={quickCreateOpen} onOpenChange={(open) => !open && closeQuickCreate()}>
      <DialogContent
        title="New Task"
        description="Structured capture or Gemini natural language parsing."
        className="max-w-[560px]"
      >
        <div className="p-4">
          {/* Mode Switch */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-md border border-border-strong bg-elevated p-0.5">
              <button
                type="button"
                onClick={() => setAiMode(false)}
                className={`rounded-[4px] px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  !aiMode ? 'bg-surface text-foreground shadow-sm' : 'text-muted hover:text-foreground'
                }`}
              >
                Structured
              </button>
              <button
                type="button"
                onClick={() => setAiMode(true)}
                className={`inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  aiMode ? 'bg-accent-muted text-accent' : 'text-muted hover:text-foreground'
                }`}
              >
                <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                AI Capture
              </button>
            </div>

            {!aiMode && (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => void handleSmartTriage()}
                disabled={aiTriage.isPending}
              >
                {aiTriage.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Wand2 className="h-3 w-3 text-accent" strokeWidth={1.5} />
                )}
                Smart Triage
              </Button>
            )}
          </div>

          {aiError !== null && (
            <div className="mb-3">
              <AiNotice error={aiError} />
            </div>
          )}

          {triageNote && !aiMode && (
            <div className="mb-3 rounded-md border border-accent-border bg-accent-muted/40 px-2.5 py-1.5 text-[11.5px] text-foreground-secondary">
              <span className="font-medium text-accent">AI: </span>
              {triageNote}
            </div>
          )}

          {aiMode ? (
            <div className="space-y-3">
              <Textarea
                value={nlInput}
                onChange={(e) => setNlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    void handleParseNl();
                  }
                }}
                placeholder='e.g. "Fix JWT refresh bug in backend tomorrow 4pm high #auth 45m"'
                className="min-h-[92px] text-[13.5px]"
                autoFocus
              />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] text-muted">
                  Parses title, date, time, priority, #tags, duration
                </span>
                <Button
                  type="button"
                  onClick={() => void handleParseNl()}
                  disabled={aiParse.isPending || !nlInput.trim()}
                >
                  {aiParse.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  Parse to fields
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
              <div>
                <Input
                  {...form.register('title')}
                  placeholder="Task title — crisp and action-oriented"
                  className="h-9 text-[13.5px] font-medium"
                  autoFocus
                />
                {form.formState.errors.title && (
                  <p className="mt-1 text-[11px] text-semantic-red">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <Textarea
                {...form.register('description')}
                placeholder="Notes, acceptance criteria, or links (optional)"
                className="min-h-[64px]"
              />

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Status
                  </label>
                  <SelectNative {...form.register('status')}>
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
                  <SelectNative {...form.register('priority')}>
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
                  <SelectNative {...form.register('type')}>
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
                    Est (min)
                  </label>
                  <Input
                    {...form.register('estimatedDuration')}
                    type="number"
                    min={5}
                    max={1440}
                    placeholder="45"
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Due Date
                  </label>
                  <Input {...form.register('dueDate')} type="date" className="font-mono text-[12px]" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Time
                  </label>
                  <Input {...form.register('dueTime')} type="time" className="font-mono text-[12px]" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Category
                  </label>
                  <SelectNative {...form.register('categoryId')}>
                    <option value="">None</option>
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
                  <SelectNative {...form.register('projectId')}>
                    <option value="">None</option>
                    {(projects ?? []).map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.code} — {proj.name}
                      </option>
                    ))}
                  </SelectNative>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Tags (comma separated)
                </label>
                <Input {...form.register('tags')} placeholder="auth, backend, sprint-4" className="font-mono text-[12px]" />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
                <Button type="button" variant="ghost" onClick={closeQuickCreate}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createTask.isPending}>
                  {createTask.isPending ? 'Saving…' : 'Create Task'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
