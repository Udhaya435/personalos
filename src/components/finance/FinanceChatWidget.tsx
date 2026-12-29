import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Loader2,
  MessageSquare,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/api';
import { useFinanceMutations } from '@/hooks/useFinance';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  mode?: 'LOGGED' | 'QUERY' | 'ERROR';
  source?: 'shortcut' | 'ai';
  transactionId?: string;
  undone?: boolean;
}

function nowStamp() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

const QUICK_CHIPS = [
  'food - 240',
  'tea 30 cash',
  'today spend?',
  'month balance?',
];

export function FinanceChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'bot',
      mode: 'QUERY',
      timestamp: nowStamp(),
      text: 'Quick-log in English or Tanglish ("food - 500", "biriyani sapten 220 cash"), or ask "today evolo spend?" / "month balance?".',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mutations = useFinanceMutations();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, open]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || mutations.chatLog.isPending) return;

    setInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: nowStamp(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await mutations.chatLog.mutateAsync(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: res.reply,
          timestamp: nowStamp(),
          mode: res.mode,
          source: res.source,
          transactionId: res.mode === 'LOGGED' ? res.transaction?.id : undefined,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'bot',
          mode: 'ERROR',
          timestamp: nowStamp(),
          text: getErrorMessage(err),
        },
      ]);
    }
  };

  const handleUndo = async (msgId: string, transactionId: string) => {
    await mutations.deleteTx.mutateAsync(transactionId);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, undone: true } : m))
    );
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="mb-2.5 flex h-[430px] w-[356px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-[10px] border border-border-strong bg-surface shadow-modal"
          >
            {/* Header */}
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border bg-elevated/50 px-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
                <span className="text-[12.5px] font-semibold text-foreground">
                  Expense Chat
                </span>
                <span className="rounded border border-border bg-surface px-1 py-0.5 font-mono text-[9.5px] text-muted">
                  Hybrid AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-hover hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto p-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex flex-col',
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[88%] rounded-md border px-2.5 py-1.5 text-[12px] leading-relaxed',
                      msg.role === 'user'
                        ? 'border-accent-border bg-accent-muted text-foreground'
                        : msg.mode === 'ERROR'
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

                  <div className="mt-1 flex items-center gap-2 px-0.5 font-mono text-[9.5px] text-muted tabular-nums">
                    <span>{msg.timestamp}</span>
                    {msg.role === 'bot' && msg.mode !== 'ERROR' && msg.source === 'ai' && (
                      <span className="inline-flex items-center gap-0.5 rounded-[6px] border border-accent-border bg-accent-muted/60 px-1.5 py-0.25 text-accent">
                        <Sparkles className="h-2.5 w-2.5" strokeWidth={1.75} />
                        AI
                      </span>
                    )}
                    {msg.role === 'bot' && msg.mode !== 'ERROR' && msg.source === 'shortcut' && (
                      <span className="inline-flex items-center gap-0.5 rounded-[6px] border border-border bg-elevated px-1.5 py-0.25 text-muted">
                        <Zap className="h-2.5 w-2.5" strokeWidth={1.75} />
                        FAST
                      </span>
                    )}
                    {/* Only show inline Undo pill on LOGGED transactions, never on QUERY replies */}
                    {msg.role === 'bot' && msg.mode === 'LOGGED' && msg.transactionId && !msg.undone && (
                      <button
                        type="button"
                        onClick={() => void handleUndo(msg.id, msg.transactionId!)}
                        className="inline-flex items-center gap-0.5 rounded-[6px] border border-border bg-elevated px-1.5 py-0.25 text-muted hover:border-semantic-red/40 hover:text-semantic-red transition-colors"
                      >
                        <RotateCcw className="h-2.5 w-2.5" strokeWidth={1.5} />
                        Undo
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {mutations.chatLog.isPending && (
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted">
                  <Loader2 className="h-3 w-3 animate-spin text-accent" />
                  Parsing…
                </div>
              )}
            </div>

            {/* Quick Example Chips */}
            <div className="flex items-center gap-1 overflow-x-auto border-t border-border bg-canvas/50 px-2.5 py-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  className="shrink-0 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted hover:border-accent-border hover:text-foreground transition-colors"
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
                placeholder='food - 500 or "biriyani 220 cash"'
                className="flex-1 bg-transparent text-[12.5px] text-foreground placeholder:text-muted focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || mutations.chatLog.isPending}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent text-white hover:brightness-110 disabled:opacity-40"
              >
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trigger FAB */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 text-[12.5px] font-medium text-foreground shadow-popover transition-colors hover:border-accent-border hover:bg-elevated"
      >
        <MessageSquare className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
        <span>Quick Log</span>
      </button>
    </div>
  );
}
