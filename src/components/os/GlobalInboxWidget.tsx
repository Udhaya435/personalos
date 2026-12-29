import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Loader2,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/api';
import { useOsMutations } from '@/hooks/useOs';
import { cn } from '@/lib/utils';

type EntityChip = 'EXPENSE' | 'INCOME' | 'TASK' | 'NOTE' | 'QUERY' | 'CHAT' | 'ERROR';

interface InboxMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  entityType?: EntityChip;
  source?: 'shortcut' | 'ai';
  undoEndpoint?: string | null;
  undone?: boolean;
}

const STORAGE_KEY = 'taskflow-life-inbox-history';

function nowStamp() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

const INITIAL_MSG: InboxMessage = {
  id: 'welcome',
  role: 'bot',
  entityType: 'QUERY',
  timestamp: nowStamp(),
  text: 'Unified Life Inbox — log expenses ("tea 25 cash"), tasks ("update resume tomorrow 6pm high #job"), notes ("note: docker compose up -d"), or ask ("safe to spend?").',
};

const QUICK_CHIPS = [
  'tea 25 cash',
  'safe to spend?',
  'pending high tasks?',
  'note: db check',
];

const CHIP_STYLES: Record<EntityChip, string> = {
  EXPENSE: 'border-semantic-red/30 bg-semantic-red/10 text-semantic-red',
  INCOME: 'border-semantic-emerald/30 bg-semantic-emerald/10 text-semantic-emerald',
  TASK: 'border-accent-border bg-accent-muted text-accent',
  NOTE: 'border-semantic-info/30 bg-semantic-info/10 text-semantic-info',
  QUERY: 'border-border bg-elevated text-muted',
  CHAT: 'border-accent-border bg-accent-muted/40 text-accent',
  ERROR: 'border-semantic-amber/30 bg-semantic-amber/10 text-semantic-amber',
};

export function GlobalInboxWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<InboxMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as InboxMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [INITIAL_MSG];
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mutations = useOsMutations();

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    const onToggle = () => setOpen((o) => !o);
    window.addEventListener('taskflow:toggle-inbox', onToggle);
    return () => window.removeEventListener('taskflow:toggle-inbox', onToggle);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || mutations.inboxProcess.isPending) return;

    setInput('');
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text, timestamp: nowStamp() },
    ]);

    try {
      const res = await mutations.inboxProcess.mutateAsync(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: res.reply,
          timestamp: nowStamp(),
          entityType: res.entityType,
          source: res.source,
          undoEndpoint: res.undoEndpoint,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          entityType: 'ERROR',
          timestamp: nowStamp(),
          text: getErrorMessage(err),
        },
      ]);
    }
  };

  const handleUndo = async (msgId: string, endpoint: string) => {
    await mutations.undoByEndpoint.mutateAsync(endpoint);
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, undone: true } : m)));
  };

  return (
    <div
      className="fixed right-4 z-40 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-5 md:right-5"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="mb-2.5 flex h-[450px] w-[372px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-[10px] border border-border-strong bg-surface shadow-modal"
          >
            {/* Header */}
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border bg-elevated/50 px-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                <span className="text-[12.5px] font-semibold text-foreground">Life Inbox</span>
                <span className="rounded-[6px] border border-border bg-surface px-1.5 py-0.5 font-mono text-[9.5px] text-muted">
                  OS Router
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Clear session history"
                  onClick={() => setMessages([INITIAL_MSG])}
                  className="flex h-6 w-6 items-center justify-center rounded-[6px] text-muted hover:bg-hover hover:text-foreground"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-6 w-6 items-center justify-center rounded-[6px] text-muted hover:bg-hover hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn('flex flex-col', msg.role === 'user' ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[90%] whitespace-pre-wrap rounded-lg border px-2.5 py-1.5 text-[12px] leading-relaxed',
                      msg.role === 'user'
                        ? 'border-accent-border bg-accent-muted text-foreground'
                        : msg.entityType === 'ERROR'
                          ? 'border-semantic-amber/30 bg-semantic-amber/10 text-semantic-amber'
                          : 'border-border bg-canvas text-foreground-secondary'
                    )}
                  >
                    {msg.undone ? (
                      <span className="line-through text-muted">{msg.text} (undone)</span>
                    ) : (
                      msg.text
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-1.5 px-0.5 font-mono text-[9.5px] text-muted tabular-nums">
                    <span>{msg.timestamp}</span>
                    {msg.role === 'bot' && msg.entityType && msg.entityType !== 'ERROR' && (
                      <span
                        className={cn(
                          'rounded-[6px] border px-1.5 py-0.25 text-[9px] font-medium',
                          CHIP_STYLES[msg.entityType]
                        )}
                      >
                        {msg.entityType}
                      </span>
                    )}
                    {msg.role === 'bot' && msg.source === 'ai' && (
                      <span className="inline-flex items-center gap-0.5 rounded-[6px] border border-accent-border bg-accent-muted/50 px-1 py-0.25 text-accent">
                        <Sparkles className="h-2.5 w-2.5" strokeWidth={1.75} /> AI
                      </span>
                    )}
                    {msg.role === 'bot' && msg.source === 'shortcut' && (
                      <span className="inline-flex items-center gap-0.5 rounded-[6px] border border-border bg-elevated px-1 py-0.25 text-muted">
                        <Zap className="h-2.5 w-2.5" strokeWidth={1.75} /> FAST
                      </span>
                    )}
                    {msg.role === 'bot' && msg.undoEndpoint && !msg.undone && (
                      <button
                        type="button"
                        onClick={() => void handleUndo(msg.id, msg.undoEndpoint!)}
                        className="inline-flex items-center gap-0.5 rounded-[6px] border border-border bg-elevated px-1.5 py-0.25 text-muted hover:border-semantic-red/40 hover:text-semantic-red transition-colors"
                      >
                        <RotateCcw className="h-2.5 w-2.5" strokeWidth={1.5} />
                        Undo
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {mutations.inboxProcess.isPending && (
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
                  <Loader2 className="h-3 w-3 animate-spin text-accent" />
                  Routing…
                </div>
              )}
            </div>

            {/* Quick Chips */}
            <div className="flex items-center gap-1 overflow-x-auto border-t border-border bg-canvas/50 px-2.5 py-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  className="shrink-0 rounded-[6px] border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted hover:border-accent-border hover:text-foreground transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-1.5 border-t border-border bg-surface px-2.5 py-2"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder='Task, ₹ expense, "note: ...", or question'
                className="flex-1 bg-transparent text-[12.5px] text-foreground placeholder:text-muted focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || mutations.inboxProcess.isPending}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-white hover:bg-accent-hover disabled:opacity-40 transition-colors"
              >
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Trigger Pill (hidden on <768px where bottom nav has thumb-friendly Inbox tab) */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="hidden md:flex ml-auto h-9 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 text-[12.5px] font-medium text-foreground shadow-popover transition-colors hover:border-accent-border hover:bg-elevated"
      >
        <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
        <span>Life Inbox</span>
      </button>
    </div>
  );
}
