export type FinanceType = 'INCOME' | 'EXPENSE';

export type PaymentMethod =
  | 'UPI'
  | 'CASH'
  | 'BANK_TRANSFER'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'OTHER';

export interface FinanceCategory {
  id: string;
  name: string;
  type: FinanceType;
  color: string;
  icon: string;
  monthlyBudget: number | null;
  transactionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceTransaction {
  id: string;
  title: string;
  amount: number;
  type: FinanceType;
  categoryId: string | null;
  paymentMethod: PaymentMethod;
  date: string;
  time: string | null;
  notes: string | null;
  isRecurring: boolean;
  recurringRuleId: string | null;
  createdAt: string;
  updatedAt: string;
  category: FinanceCategory | null;
}

export interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  type: FinanceType;
  categoryId: string | null;
  paymentMethod: PaymentMethod;
  dayOfMonth: number;
  isActive: boolean;
  lastExecutedMonth: string | null;
  createdAt: string;
  updatedAt: string;
  category: FinanceCategory | null;
}

export interface MonthlyBudget {
  id: string | null;
  month: string;
  salaryExpected: number;
  savingsGoal: number;
  totalBudget: number;
}

export interface FinanceSummary {
  month: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  savingsRate: number;
  todaySpent: number;
  transactionCount: number;
  budget: MonthlyBudget;
  categoryBreakdown: Array<{
    categoryId: string;
    name: string;
    color: string;
    icon: string;
    spent: number;
    percentOfTotal: number;
    budgetLimit: number | null;
    remaining: number | null;
    budgetUsagePct: number | null;
  }>;
  dailyTrend: Array<{
    day: number;
    date: string;
    label: string;
    expense: number;
    income: number;
  }>;
  paymentMethodSplit: Array<{
    method: PaymentMethod;
    amount: number;
    percent: number;
  }>;
  monthComparison: {
    previousMonth: string;
    previousExpense: number;
    previousIncome: number;
    expenseDeltaPct: number | null;
    incomeDeltaPct: number | null;
  };
}

export interface FinanceAiParsedEntry {
  title: string;
  amount: number;
  type: FinanceType;
  categoryId: string | null;
  categoryName: string | null;
  paymentMethod: PaymentMethod;
  date: string;
  time: string | null;
  notes?: string | null;
  model: string;
}

export interface FinanceAiInsights {
  month: string;
  generatedAt: string;
  model: string;
  insights: {
    headline: string;
    topLeak: string;
    alert: string | null;
    tip: string;
  };
}

export interface FinanceChatLogResponse {
  mode: 'LOGGED' | 'QUERY';
  source: 'shortcut' | 'ai';
  model: string;
  reply: string;
  transaction?: FinanceTransaction;
  todaySpent?: number;
  monthBalance?: number;
  data?: Record<string, unknown>;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  UPI: 'UPI',
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank Transfer',
  CREDIT_CARD: 'Credit Card',
  DEBIT_CARD: 'Debit Card',
  OTHER: 'Other',
};
