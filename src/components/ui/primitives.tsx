import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-8 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-[13px] text-foreground placeholder:text-muted/80 transition-colors focus-visible:border-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[72px] w-full rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-[13px] text-foreground placeholder:text-muted/80 transition-colors focus-visible:border-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 resize-none',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const SelectNative = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-8 w-full rounded-lg border border-border-strong bg-surface px-2 text-[12.5px] text-foreground transition-colors focus-visible:border-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
SelectNative.displayName = 'SelectNative';

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: 'default' | 'accent' | 'danger' | 'amber' | 'emerald' | 'mono';
}) {
  const styles: Record<string, string> = {
    default: 'border-border-strong bg-elevated text-foreground-secondary',
    accent: 'border-accent-border bg-accent-muted text-accent',
    danger: 'border-semantic-red/30 bg-semantic-red/10 text-semantic-red',
    amber: 'border-semantic-amber/30 bg-semantic-amber/10 text-semantic-amber',
    emerald: 'border-semantic-emerald/30 bg-semantic-emerald/10 text-semantic-emerald',
    mono: 'border-border bg-elevated font-mono text-muted tabular-nums',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-0.5 text-[11px] font-medium leading-none',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-elevated', className)} />;
}

export function ProgressBar({
  value,
  color,
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-elevated', className)}>
      <div
        className="h-full rounded-full transition-all duration-150"
        style={{
          width: `${clamped}%`,
          backgroundColor: color || 'var(--accent)',
        }}
      />
    </div>
  );
}

export function Switch({
  checked,
  onCheckedChange,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-[18px] w-[32px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-120 focus-visible:outline-none disabled:opacity-40',
        checked ? 'border-accent bg-accent' : 'border-border-strong bg-elevated'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-120',
          checked ? 'translate-x-[15px]' : 'translate-x-[1px]'
        )}
      />
    </button>
  );
}
