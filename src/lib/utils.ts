import { clsx, type ClassValue } from 'clsx';
import { format, formatDistanceToNow, isPast, isToday, isTomorrow, parseISO } from 'date-fns';
import { twMerge } from 'tailwind-merge';
import type { Task } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTaskCode(taskNumber: number): string {
  return `TF-${String(taskNumber).padStart(3, '0')}`;
}

export function formatDuration(minutes?: number | null): string {
  if (!minutes) return '—';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDueDate(iso?: string | null, dueTime?: string | null, dateFormat = 'MMM d'): {
  label: string;
  isOverdue: boolean;
  isToday: boolean;
} {
  if (!iso) return { label: '—', isOverdue: false, isToday: false };
  const date = parseISO(iso);
  if (Number.isNaN(date.getTime())) return { label: '—', isOverdue: false, isToday: false };

  const today = isToday(date);
  const tomorrow = isTomorrow(date);
  const base = today ? 'Today' : tomorrow ? 'Tomorrow' : format(date, dateFormat);
  const label = dueTime ? `${base} ${dueTime}` : base;

  const endOfDueDay = new Date(date);
  endOfDueDay.setHours(23, 59, 59, 999);
  const overdue = !today && isPast(endOfDueDay);

  return { label, isOverdue: overdue, isToday: today };
}

export function isTaskOverdue(task: Pick<Task, 'status' | 'dueDate'>): boolean {
  if (task.status === 'COMPLETED' || !task.dueDate) return false;
  const due = parseISO(task.dueDate);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return due < todayStart;
}

export function relativeTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return formatDistanceToNow(d, { addSuffix: true });
}

export function getGreeting(name = 'Operator'): string {
  const hour = new Date().getHours();
  if (hour < 5) return `Late session, ${name}`;
  if (hour < 12) return `Good morning, ${name}`;
  if (hour < 17) return `Good afternoon, ${name}`;
  if (hour < 22) return `Good evening, ${name}`;
  return `Night sprint, ${name}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number, showDecimals = false): string {
  if (!Number.isFinite(amount)) return '₹0';
  return showDecimals ? inrDecimalFormatter.format(amount) : inrFormatter.format(Math.round(amount));
}
