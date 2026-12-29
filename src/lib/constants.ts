import type { Priority, ProjectStatus, TaskStatus, TaskType } from '@/types';

export const STATUS_META: Record<TaskStatus, { label: string; short: string; color: string }> = {
  TODO: { label: 'To Do', short: 'Todo', color: 'var(--text-muted)' },
  IN_PROGRESS: { label: 'In Progress', short: 'Active', color: 'var(--accent)' },
  REVIEW: { label: 'Review', short: 'Review', color: 'var(--semantic-amber)' },
  COMPLETED: { label: 'Completed', short: 'Done', color: 'var(--semantic-emerald)' },
};

export const STATUS_ORDER: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'];

export const PRIORITY_META: Record<Priority, { label: string; color: string; rank: number }> = {
  URGENT: { label: 'Urgent', color: 'var(--semantic-red)', rank: 4 },
  HIGH: { label: 'High', color: 'var(--semantic-red)', rank: 3 },
  MEDIUM: { label: 'Medium', color: 'var(--semantic-amber)', rank: 2 },
  LOW: { label: 'Low', color: 'var(--text-muted)', rank: 1 },
};

export const PRIORITY_ORDER: Priority[] = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];

export const TYPE_META: Record<TaskType, { label: string }> = {
  DEVELOPER: { label: 'Developer' },
  JOB_SEARCH: { label: 'Job Search' },
  LEARNING: { label: 'Learning' },
  PERSONAL: { label: 'Personal' },
  PROJECT: { label: 'Project' },
  OTHER: { label: 'Other' },
};

export const PROJECT_STATUS_META: Record<ProjectStatus, { label: string; color: string }> = {
  ACTIVE: { label: 'Active', color: 'var(--semantic-emerald)' },
  ON_HOLD: { label: 'On Hold', color: 'var(--semantic-amber)' },
  COMPLETED: { label: 'Completed', color: 'var(--accent)' },
  ARCHIVED: { label: 'Archived', color: 'var(--text-muted)' },
};

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', shortcut: 'G D', key: 'd' },
  { label: 'Tasks', path: '/tasks', shortcut: 'G T', key: 't' },
  { label: 'Board', path: '/kanban', shortcut: 'G K', key: 'k' },
  { label: 'Projects', path: '/projects', shortcut: 'G P', key: 'p' },
  { label: 'Calendar', path: '/calendar', shortcut: 'G C', key: 'c' },
  { label: 'Finance', path: '/finance', shortcut: 'G F', key: 'f' },
  { label: 'Analytics', path: '/analytics', shortcut: 'G A', key: 'a' },
] as const;

export const SECONDARY_NAV_ITEMS = [
  { label: 'Categories', path: '/categories' },
  { label: 'Settings', path: '/settings' },
] as const;
