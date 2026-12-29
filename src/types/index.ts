export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskType = 'PERSONAL' | 'DEVELOPER' | 'LEARNING' | 'JOB_SEARCH' | 'PROJECT' | 'OTHER';
export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';
export type ReminderStatus = 'PENDING' | 'SENT' | 'DISMISSED' | 'FAILED';
export type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

export interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
  icon: string;
  description: string | null;
  isDefault: boolean;
  sortOrder: number;
  taskCount?: number;
  completedCount?: number;
  openCount?: number;
}

export interface ProjectStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  estimatedMinutes: number;
  progress: number;
}

export interface Project {
  id: string;
  name: string;
  code: string;
  description: string | null;
  color: string;
  status: ProjectStatus;
  priority: Priority;
  startDate: string | null;
  dueDate: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  stats?: ProjectStats;
  tasks?: Task[];
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  taskId: string;
  title: string;
  message: string | null;
  remindAt: string;
  status: ReminderStatus;
  sentAt: string | null;
  isRead: boolean;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  task?: {
    id: string;
    taskNumber: number;
    title: string;
    status: TaskStatus;
    priority: Priority;
  };
}

export interface ActivityLog {
  id: string;
  taskId: string | null;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface Task {
  id: string;
  taskNumber: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  type: TaskType;
  tags: string[];
  position: number;
  dueDate: string | null;
  dueTime: string | null;
  scheduledDate: string | null;
  estimatedDuration: number | null;
  completedAt: string | null;
  linkedTransactionId?: string | null;
  actualMinutes?: number | null;
  categoryId: string | null;
  projectId: string | null;
  createdAt: string;
  updatedAt: string;
  category?: Pick<Category, 'id' | 'name' | 'slug' | 'color' | 'icon'> | null;
  project?: Pick<Project, 'id' | 'name' | 'code' | 'color' | 'status'> | null;
  subtasks: Subtask[];
  reminders: Reminder[];
  activityLogs?: ActivityLog[];
}

export interface DashboardData {
  kpis: {
    total: number;
    today: number;
    completed: number;
    pending: number;
    overdue: number;
    completionRate: number;
  };
  todayQueue: Task[];
  upcoming: Task[];
  chart7d: Array<{ date: string; label: string; completed: number }>;
  recentActivity: ActivityLog[];
}

export interface AnalyticsData {
  range: AnalyticsRange;
  summary: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    completionRate: number;
    totalFocusMinutes: number;
    completedThisWeek: number;
    completedLastWeek: number;
    velocityDelta: number;
  };
  dailyCompletions: Array<{ date: string; label: string; completed: number; created: number }>;
  weeklyVelocity: Array<{ week: string; completed: number; created: number }>;
  monthlyTrend: Array<{ month: string; completed: number; created: number }>;
  categoryDistribution: Array<{
    name: string;
    slug: string;
    color: string;
    total: number;
    completed: number;
    open: number;
  }>;
  prioritySplit: Array<{
    priority: Priority;
    color: string;
    total: number;
    completed: number;
    open: number;
  }>;
  projectProgress: Array<{
    id: string;
    name: string;
    code: string;
    color: string;
    status: ProjectStatus;
    total: number;
    completed: number;
    progress: number;
  }>;
}

export interface UserSettings {
  id: string;
  key: string;
  displayName: string;
  theme: 'dark' | 'light' | 'system';
  dateFormat: string;
  timeFormat: '12h' | '24h';
  defaultPriority: Priority;
  defaultStatus: TaskStatus;
  browserNotifications: boolean;
  soundEnabled: boolean;
  dailyReminderTime: string;
  weekStartsOn: 0 | 1;
  accentColor: '#6366F1' | '#06B6D4';
}

export interface AiStatus {
  configured: boolean;
  model: string;
  status: 'ready' | 'missing_key';
}

export interface AiParsedCapture {
  title: string;
  type: TaskType;
  priority: Priority;
  dueDate: string | null;
  dueTime: string | null;
  estimatedDuration: number | null;
  tags: string[];
  categorySlug: string | null;
  categoryId: string | null;
  categoryName: string | null;
  projectCode: string | null;
  projectId: string | null;
  projectName: string | null;
  confidenceNote?: string;
  model: string;
}

export interface AiSubtaskResult {
  subtasks: Array<{ title: string; estimatedMinutes?: number }>;
  rationale: string;
  model: string;
}

export interface AiDailyBriefing {
  cached: boolean;
  generatedAt: string;
  model: string;
  briefing: {
    headline: string;
    topPriorities: Array<{
      taskId: string;
      taskCode: string;
      title: string;
      reason: string;
      suggestedBlock: string;
    }>;
    warnings: string[];
    timeBlocks: Array<{
      window: string;
      focus: string;
      taskCode: string | null;
    }>;
    coachingNote: string;
  };
}

export interface AiTriageResult {
  priority: Priority;
  type: TaskType;
  categorySlug: string | null;
  categoryId: string | null;
  categoryName: string | null;
  projectCode: string | null;
  projectId: string | null;
  projectName: string | null;
  estimatedDuration: number;
  suggestedTags: string[];
  reasoning: string;
  model: string;
}

export interface AiWeeklyRetro {
  cached: boolean;
  generatedAt: string;
  model: string;
  retro: {
    summary: string;
    velocitySignal: 'accelerating' | 'steady' | 'slowing' | 'overloaded';
    burnoutRisk: 'low' | 'moderate' | 'high';
    wins: string[];
    stallingAreas: string[];
    driftPatterns: string[];
    nextWeekAction: string;
  };
}
