import { CheckCircle2, Circle, CircleDot, Clock, AlertOctagon } from 'lucide-react';
import type { Priority, TaskStatus } from '@/types';
import { cn, formatTaskCode } from '@/lib/utils';

export function StatusIcon({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  switch (status) {
    case 'COMPLETED':
      return <CheckCircle2 className={cn('h-3.5 w-3.5 text-semantic-emerald', className)} strokeWidth={1.75} />;
    case 'IN_PROGRESS':
      return <CircleDot className={cn('h-3.5 w-3.5 text-accent', className)} strokeWidth={1.75} />;
    case 'REVIEW':
      return <Clock className={cn('h-3.5 w-3.5 text-semantic-amber', className)} strokeWidth={1.75} />;
    default:
      return <Circle className={cn('h-3.5 w-3.5 text-muted', className)} strokeWidth={1.5} />;
  }
}

export function PriorityIcon({
  priority,
  showLabel = false,
  className,
}: {
  priority: Priority;
  showLabel?: boolean;
  className?: string;
}) {
  if (priority === 'URGENT') {
    return (
      <span className={cn('inline-flex items-center gap-1 text-semantic-red', className)}>
        <AlertOctagon className="h-3.5 w-3.5" strokeWidth={1.75} />
        {showLabel && <span className="text-[11.5px] font-medium">Urgent</span>}
      </span>
    );
  }

  const level = priority === 'HIGH' ? 3 : priority === 'MEDIUM' ? 2 : 1;
  const activeColor =
    priority === 'HIGH'
      ? 'bg-semantic-amber'
      : priority === 'MEDIUM'
        ? 'bg-accent'
        : 'bg-muted';
  const label = priority === 'HIGH' ? 'High' : priority === 'MEDIUM' ? 'Med' : 'Low';

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)} title={`Priority: ${label}`}>
      <span className="inline-flex h-3 items-end gap-[1.5px]">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn(
              'w-[2.5px] rounded-[1px]',
              bar === 1 ? 'h-[5px]' : bar === 2 ? 'h-[8px]' : 'h-[11px]',
              bar <= level ? activeColor : 'bg-border-strong'
            )}
          />
        ))}
      </span>
      {showLabel && <span className="text-[11.5px] text-foreground-secondary">{label}</span>}
    </span>
  );
}

export function TaskIdBadge({ taskNumber, className }: { taskNumber: number; className?: string }) {
  return (
    <span className={cn('font-mono text-[11px] font-medium text-muted tabular-nums', className)}>
      {formatTaskCode(taskNumber)}
    </span>
  );
}

export function CategoryDot({ color, className }: { color?: string | null; className?: string }) {
  return (
    <span
      className={cn('inline-block h-2 w-2 shrink-0 rounded-full', className)}
      style={{ backgroundColor: color || 'var(--text-muted)' }}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface/50 px-6 py-12 text-center">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md border border-border bg-elevated text-muted">
        {icon}
      </div>
      <h3 className="text-[13.5px] font-medium text-foreground">{title}</h3>
      <p className="mt-1 max-w-[340px] text-[12px] text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-[420px] rounded-lg border border-border-strong bg-surface shadow-modal">
        <div className="p-4">
          <h3 className="text-[14px] font-semibold text-foreground">{title}</h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{description}</p>
          {children && <div className="mt-3">{children}</div>}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-7 rounded-md border border-border-strong bg-elevated px-3 text-[12px] font-medium text-foreground hover:bg-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={cn(
              'h-7 rounded-md px-3 text-[12px] font-medium text-white transition-all',
              destructive ? 'bg-semantic-red hover:brightness-110' : 'bg-accent hover:brightness-110'
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
