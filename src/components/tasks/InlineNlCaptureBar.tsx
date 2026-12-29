import { CornerDownLeft, Loader2, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAiParseCapture, useCreateTask } from '@/hooks/useApi';
import type { AiParsedCapture } from '@/types';
import { AiNotice } from '@/components/shared/AiNotice';

export function InlineNlCaptureBar({
  placeholder = 'Quick-capture: "Fix JWT refresh bug tomorrow 4pm high #auth 45m"',
}: {
  placeholder?: string;
}) {
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState<AiParsedCapture | null>(null);
  const [aiError, setAiError] = useState<unknown>(null);

  const aiParse = useAiParseCapture();
  const createTask = useCreateTask();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (preview) {
      await handleConfirm();
      return;
    }
    const text = input.trim();
    if (!text) return;
    setAiError(null);
    try {
      const parsed = await aiParse.mutateAsync(text);
      setPreview(parsed);
    } catch (err) {
      setAiError(err);
    }
  };

  const handleConfirm = async () => {
    if (!preview) return;
    await createTask.mutateAsync({
      title: preview.title,
      type: preview.type,
      priority: preview.priority,
      dueDate: preview.dueDate,
      dueTime: preview.dueTime,
      estimatedDuration: preview.estimatedDuration,
      tags: preview.tags,
      categoryId: preview.categoryId,
      projectId: preview.projectId,
    });
    toast.success(`Captured "${preview.title}"`);
    setInput('');
    setPreview(null);
  };

  const handleSaveDirect = async () => {
    if (!input.trim()) return;
    await createTask.mutateAsync({ title: input.trim() });
    toast.success(`Added "${input.trim()}"`);
    setInput('');
    setAiError(null);
  };

  return (
    <div className="rounded-lg border border-border-strong bg-surface transition-colors focus-within:border-accent-border">
      <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.5} />
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (preview) setPreview(null);
            if (aiError) setAiError(null);
          }}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-[12.5px] text-foreground placeholder:text-muted focus:outline-none"
        />
        {input.trim() && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleSaveDirect()}
              disabled={createTask.isPending}
              className="hidden sm:inline-flex h-6 items-center rounded border border-border bg-elevated px-2 font-mono text-[10.5px] text-foreground-secondary hover:bg-hover"
            >
              Raw add
            </button>
            <button
              type="submit"
              disabled={aiParse.isPending || createTask.isPending}
              className="inline-flex h-6 items-center gap-1 rounded bg-accent px-2.5 text-[11px] font-medium text-white hover:brightness-110 disabled:opacity-50"
            >
              {aiParse.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <CornerDownLeft className="h-3 w-3" strokeWidth={1.75} />
              )}
              {preview ? 'Save' : 'AI Parse'}
            </button>
          </div>
        )}
      </form>

      {aiError !== null && (
        <div className="border-t border-border px-3 py-2">
          <AiNotice error={aiError} />
        </div>
      )}

      {preview && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-accent-muted/25 px-3 py-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <input
              value={preview.title}
              onChange={(e) => setPreview({ ...preview, title: e.target.value })}
              className="min-w-[180px] rounded border border-border-strong bg-surface px-2 py-0.5 text-[12px] font-medium text-foreground focus:border-accent focus:outline-none"
            />
            <span className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-foreground-secondary">
              {preview.priority}
            </span>
            <span className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-foreground-secondary">
              {preview.type}
            </span>
            {preview.dueDate && (
              <span className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-foreground-secondary">
                {preview.dueDate}
                {preview.dueTime ? ` ${preview.dueTime}` : ''}
              </span>
            )}
            {preview.estimatedDuration && (
              <span className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-foreground-secondary">
                {preview.estimatedDuration}m
              </span>
            )}
            {preview.tags.map((t) => (
              <span
                key={t}
                className="rounded border border-accent-border bg-accent-muted px-1.5 py-0.5 font-mono text-[10.5px] text-accent"
              >
                #{t}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void handleConfirm()}
              disabled={createTask.isPending}
              className="h-6 rounded bg-accent px-2.5 text-[11px] font-medium text-white hover:brightness-110"
            >
              Confirm ↵
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-hover hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
