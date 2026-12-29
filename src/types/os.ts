import type { ActivityLog, Task } from './index';

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  projectId: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  project?: {
    id: string;
    name: string;
    code: string;
    color: string;
  } | null;
}

export type SmartRuleTrigger = 'BUDGET_THRESHOLD' | 'TASK_OVERDUE_DAYS' | 'SALARY_CREDITED';
export type SmartRuleAction = 'CREATE_TASK' | 'BUMP_PRIORITY' | 'CREATE_NOTIFICATION';

export interface SmartRule {
  id: string;
  name: string;
  triggerType: SmartRuleTrigger;
  config: Record<string, unknown>;
  actionType: SmartRuleAction;
  actionPayload: Record<string, unknown>;
  isActive: boolean;
  lastTriggeredKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GamePlanData {
  month: string;
  generatedAt: string;
  finance: {
    safeToSpendToday: number;
    burnRatePerDay: number;
    runwayDays: number | null;
    remainingDaysInMonth: number;
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
    savingsGoal: number;
    todaySpent: number;
  };
  tasks: {
    overdueCount: number;
    openCount: number;
    topFocus: Task[];
  };
  upcomingRecurring: Array<{
    id: string;
    title: string;
    type: 'INCOME' | 'EXPENSE';
    amount: number;
    dueDate: string;
    dayOfMonth: number;
    alreadyPosted: boolean;
  }>;
  recentRuleAlerts: ActivityLog[];
}

export interface InboxProcessResult {
  mode: 'LOGGED' | 'CREATED' | 'SAVED' | 'QUERY';
  entityType: 'EXPENSE' | 'INCOME' | 'TASK' | 'NOTE' | 'QUERY' | 'CHAT';
  source: 'shortcut' | 'ai';
  item: unknown;
  reply: string;
  undoEndpoint: string | null;
  summary: Record<string, unknown>;
}
