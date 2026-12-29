import { Sparkles, AlertTriangle } from 'lucide-react';
import { ApiError } from '@/lib/api';

export function AiNotice({
  error,
  missingKey,
}: {
  error?: unknown;
  missingKey?: boolean;
}) {
  const apiErr = error instanceof ApiError ? error : undefined;
  const code = apiErr?.code;
  const isNotConfigured = missingKey || code === 'AI_NOT_CONFIGURED';

  const message = isNotConfigured
    ? 'Gemini AI is in standby. Add GEMINI_API_KEY in backend/.env to activate AI parsing, breakdowns, and briefings.'
    : code === 'AI_RATE_LIMITED'
      ? 'Gemini rate limit reached. Wait a moment and retry.'
      : code === 'AI_INVALID_KEY'
        ? 'GEMINI_API_KEY looks invalid or lacks permission. Check backend/.env.'
        : apiErr?.message || 'AI service temporarily unavailable.';

  return (
    <div className="flex items-start gap-2 rounded-md border border-border-strong bg-elevated/70 px-3 py-2 text-[11.5px] text-foreground-secondary">
      {isNotConfigured ? (
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.5} />
      ) : (
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-semantic-amber" strokeWidth={1.5} />
      )}
      <span className="leading-relaxed">{message}</span>
    </div>
  );
}
