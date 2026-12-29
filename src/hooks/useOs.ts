import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import type { GamePlanData, InboxProcessResult, Note, SmartRule, SmartRuleAction, SmartRuleTrigger } from '@/types/os';
import type { PaymentMethod } from '@/types/finance';

export const OQK = {
  gamePlan: ['os', 'game-plan'] as const,
  notes: (params?: { search?: string; tag?: string }) => ['os', 'notes', params ?? {}] as const,
  rules: ['os', 'rules'] as const,
};

function invalidateAllOs(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ['os'] });
  void qc.invalidateQueries({ queryKey: ['tasks'] });
  void qc.invalidateQueries({ queryKey: ['dashboard'] });
  void qc.invalidateQueries({ queryKey: ['finance'] });
  void qc.invalidateQueries({ queryKey: ['projects'] });
}

export function useGamePlan() {
  return useQuery({
    queryKey: OQK.gamePlan,
    queryFn: async () => (await api.get<{ data: GamePlanData }>('/os/game-plan')).data.data,
    staleTime: 20_000,
  });
}

export function useNotes(params?: { search?: string; tag?: string }) {
  return useQuery({
    queryKey: OQK.notes(params),
    queryFn: async () => (await api.get<{ data: Note[] }>('/notes', { params })).data.data,
  });
}

export function useSmartRules() {
  return useQuery({
    queryKey: OQK.rules,
    queryFn: async () => (await api.get<{ data: SmartRule[] }>('/os/rules')).data.data,
  });
}

export function useOsMutations() {
  const qc = useQueryClient();

  return {
    inboxProcess: useMutation({
      mutationFn: async (message: string) =>
        (await api.post<{ data: InboxProcessResult }>('/inbox/process', { message })).data.data,
      onSuccess: (res) => {
        if (res.mode !== 'QUERY') {
          invalidateAllOs(qc);
        }
      },
    }),

    undoByEndpoint: useMutation({
      mutationFn: async (endpoint: string) => api.delete(endpoint),
      onSuccess: () => {
        invalidateAllOs(qc);
        toast.success('Action undone');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    logTaskExpense: useMutation({
      mutationFn: async ({
        taskId,
        ...payload
      }: {
        taskId: string;
        amount: number;
        paymentMethod: PaymentMethod;
        actualMinutes?: number;
        notes?: string;
      }) => (await api.post(`/tasks/${taskId}/log-expense`, payload)).data.data,
      onSuccess: () => {
        invalidateAllOs(qc);
        void qc.invalidateQueries({ queryKey: ['task'] });
        toast.success('Expense linked to task');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    createNote: useMutation({
      mutationFn: async (payload: { title: string; content: string; tags?: string[]; isPinned?: boolean }) =>
        (await api.post<{ data: Note }>('/notes', payload)).data.data,
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ['os', 'notes'] });
        toast.success('Note saved');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    updateNote: useMutation({
      mutationFn: async ({ id, ...payload }: { id: string; title?: string; content?: string; tags?: string[]; isPinned?: boolean }) =>
        (await api.put<{ data: Note }>(`/notes/${id}`, payload)).data.data,
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ['os', 'notes'] });
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    deleteNote: useMutation({
      mutationFn: async (id: string) => api.delete(`/notes/${id}`),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: ['os', 'notes'] });
        toast.success('Note deleted');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    createRule: useMutation({
      mutationFn: async (payload: {
        name: string;
        triggerType: SmartRuleTrigger;
        config: Record<string, unknown>;
        actionType: SmartRuleAction;
        actionPayload: Record<string, unknown>;
        isActive?: boolean;
      }) => (await api.post<{ data: SmartRule }>('/os/rules', payload)).data.data,
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: OQK.rules });
        toast.success('Automation rule created');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    updateRule: useMutation({
      mutationFn: async ({ id, ...payload }: { id: string; isActive?: boolean; name?: string }) =>
        (await api.put<{ data: SmartRule }>(`/os/rules/${id}`, payload)).data.data,
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: OQK.rules });
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    deleteRule: useMutation({
      mutationFn: async (id: string) => api.delete(`/os/rules/${id}`),
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: OQK.rules });
        toast.success('Rule deleted');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),

    evaluateRules: useMutation({
      mutationFn: async () =>
        (
          await api.post<{
            data: { monthKey: string; evaluated: number; triggered: number; actions: Array<{ name: string; detail: string }> };
          }>('/os/rules/evaluate')
        ).data.data,
      onSuccess: (res) => {
        invalidateAllOs(qc);
        if (res.triggered > 0) {
          toast.success(`Triggered ${res.triggered} automation rule(s)`);
        } else {
          toast.info(`Evaluated ${res.evaluated} rule(s) — no new triggers`);
        }
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
  };
}
