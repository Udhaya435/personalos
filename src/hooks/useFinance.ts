import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import type {
  FinanceAiInsights,
  FinanceAiParsedEntry,
  FinanceCategory,
  FinanceChatLogResponse,
  FinanceSummary,
  FinanceTransaction,
  FinanceType,
  MonthlyBudget,
  PaymentMethod,
  RecurringRule,
} from '@/types/finance';

export const FQK = {
  summary: (month: string) => ['finance', 'summary', month] as const,
  transactions: (params: Record<string, unknown>) => ['finance', 'transactions', params] as const,
  categories: ['finance', 'categories'] as const,
  budget: (month: string) => ['finance', 'budget', month] as const,
  recurring: ['finance', 'recurring'] as const,
  insights: (month: string) => ['finance', 'insights', month] as const,
};

function invalidateFinance(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ['finance'] });
}

export function useFinanceSummary(month: string) {
  return useQuery({
    queryKey: FQK.summary(month),
    queryFn: async () =>
      (await api.get<{ data: FinanceSummary }>('/finance/summary', { params: { month } })).data.data,
  });
}

export function useFinanceTransactions(params: {
  month: string;
  type?: FinanceType;
  categoryId?: string;
  paymentMethod?: PaymentMethod;
  search?: string;
}) {
  return useQuery({
    queryKey: FQK.transactions(params),
    queryFn: async () => {
      const res = await api.get<{
        data: FinanceTransaction[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>('/finance/transactions', { params: { ...params, limit: 200 } });
      return res.data;
    },
  });
}

export function useFinanceCategories() {
  return useQuery({
    queryKey: FQK.categories,
    queryFn: async () =>
      (await api.get<{ data: FinanceCategory[] }>('/finance/categories')).data.data,
  });
}

export function useFinanceBudget(month: string) {
  return useQuery({
    queryKey: FQK.budget(month),
    queryFn: async () =>
      (await api.get<{ data: MonthlyBudget }>(`/finance/budgets/${month}`)).data.data,
  });
}

export function useRecurringRules() {
  return useQuery({
    queryKey: FQK.recurring,
    queryFn: async () =>
      (await api.get<{ data: RecurringRule[] }>('/finance/recurring')).data.data,
  });
}

export function useFinanceMutations() {
  const qc = useQueryClient();
  const refresh = () => invalidateFinance(qc);

  return {
    createTx: useMutation({
      mutationFn: async (payload: {
        title: string;
        amount: number;
        type: FinanceType;
        categoryId?: string | null;
        paymentMethod: PaymentMethod;
        date: string;
        time?: string | null;
        notes?: string | null;
      }) => (await api.post<{ data: FinanceTransaction }>('/finance/transactions', payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Entry recorded');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    updateTx: useMutation({
      mutationFn: async ({
        id,
        ...payload
      }: {
        id: string;
        title?: string;
        amount?: number;
        type?: FinanceType;
        categoryId?: string | null;
        paymentMethod?: PaymentMethod;
        date?: string;
        time?: string | null;
        notes?: string | null;
      }) => (await api.put<{ data: FinanceTransaction }>(`/finance/transactions/${id}`, payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Entry updated');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    deleteTx: useMutation({
      mutationFn: async (id: string) => api.delete(`/finance/transactions/${id}`),
      onSuccess: () => {
        refresh();
        toast.success('Entry deleted');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    updateCategory: useMutation({
      mutationFn: async ({
        id,
        ...payload
      }: {
        id: string;
        monthlyBudget?: number | null;
        color?: string;
        name?: string;
      }) => (await api.put<{ data: FinanceCategory }>(`/finance/categories/${id}`, payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Category budget updated');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    createCategory: useMutation({
      mutationFn: async (payload: {
        name: string;
        type: FinanceType;
        color?: string;
        monthlyBudget?: number | null;
      }) => (await api.post<{ data: FinanceCategory }>('/finance/categories', payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Category created');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    upsertBudget: useMutation({
      mutationFn: async ({
        month,
        ...payload
      }: {
        month: string;
        salaryExpected?: number;
        savingsGoal?: number;
        totalBudget?: number;
      }) => (await api.put<{ data: MonthlyBudget }>(`/finance/budgets/${month}`, payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Monthly target saved');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    createRule: useMutation({
      mutationFn: async (payload: {
        title: string;
        amount: number;
        type: FinanceType;
        categoryId?: string | null;
        paymentMethod: PaymentMethod;
        dayOfMonth: number;
        isActive?: boolean;
      }) => (await api.post<{ data: RecurringRule }>('/finance/recurring', payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Recurring rule created');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    updateRule: useMutation({
      mutationFn: async ({
        id,
        ...payload
      }: {
        id: string;
        title?: string;
        amount?: number;
        type?: FinanceType;
        categoryId?: string | null;
        paymentMethod?: PaymentMethod;
        dayOfMonth?: number;
        isActive?: boolean;
      }) => (await api.put<{ data: RecurringRule }>(`/finance/recurring/${id}`, payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Recurring rule updated');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    deleteRule: useMutation({
      mutationFn: async (id: string) => api.delete(`/finance/recurring/${id}`),
      onSuccess: () => {
        refresh();
        toast.success('Recurring rule deleted');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    runRulesNow: useMutation({
      mutationFn: async () =>
        (
          await api.post<{
            data: { monthKey: string; checked: number; executed: number; skipped: number };
          }>('/finance/recurring/run-now')
        ).data.data,
      onSuccess: (res) => {
        refresh();
        if (res.executed > 0) {
          toast.success(`Executed ${res.executed} due rule(s) for ${res.monthKey}`);
        } else {
          toast.info(`All due rules already processed for ${res.monthKey}`);
        }
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    aiParse: useMutation({
      mutationFn: async (input: string) =>
        (
          await api.post<{ data: FinanceAiParsedEntry }>('/finance/ai-parse', {
            input,
            referenceDate: new Date().toISOString(),
          })
        ).data.data,
    }),
    aiInsights: useMutation({
      mutationFn: async (month: string) =>
        (await api.post<{ data: FinanceAiInsights }>('/finance/ai-insights', null, { params: { month } }))
          .data.data,
    }),
    chatLog: useMutation({
      mutationFn: async (message: string) =>
        (await api.post<{ data: FinanceChatLogResponse }>('/finance/chat-log', { message })).data.data,
      onSuccess: (res) => {
        if (res.mode === 'LOGGED') refresh();
      },
    }),
  };
}
