import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import type {
  AiDailyBriefing,
  AiParsedCapture,
  AiStatus,
  AiSubtaskResult,
  AiTriageResult,
  AiWeeklyRetro,
  AnalyticsData,
  AnalyticsRange,
  Category,
  DashboardData,
  Priority,
  Project,
  Reminder,
  Subtask,
  Task,
  TaskStatus,
  TaskType,
  UserSettings,
} from '@/types';

export interface TaskQueryParams {
  search?: string;
  view?: string;
  status?: TaskStatus;
  priority?: Priority;
  type?: TaskType;
  categoryId?: string;
  categorySlug?: string;
  projectId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const QK = {
  dashboard: ['dashboard'] as const,
  tasks: (params?: TaskQueryParams) => ['tasks', params ?? {}] as const,
  task: (id: string) => ['task', id] as const,
  projects: (includeArchived = false) => ['projects', includeArchived] as const,
  project: (id: string) => ['project', id] as const,
  categories: ['categories'] as const,
  reminders: ['reminders'] as const,
  analytics: (range: AnalyticsRange) => ['analytics', range] as const,
  settings: ['settings'] as const,
  aiStatus: ['ai-status'] as const,
  aiBriefing: ['ai-briefing'] as const,
  aiRetro: (range: AnalyticsRange) => ['ai-retro', range] as const,
};

function invalidateTasks(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ['tasks'] });
  void qc.invalidateQueries({ queryKey: QK.dashboard });
  void qc.invalidateQueries({ queryKey: ['projects'] });
  void qc.invalidateQueries({ queryKey: ['project'] });
  void qc.invalidateQueries({ queryKey: QK.categories });
  void qc.invalidateQueries({ queryKey: ['analytics'] });
}

export function useDashboard() {
  return useQuery({
    queryKey: QK.dashboard,
    queryFn: async () => (await api.get<{ data: DashboardData }>('/dashboard')).data.data,
  });
}

export function useTasks(params?: TaskQueryParams) {
  return useQuery({
    queryKey: QK.tasks(params),
    queryFn: async () => {
      const res = await api.get<{
        data: Task[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>('/tasks', { params });
      return res.data;
    },
  });
}

export function useTask(id: string | null) {
  return useQuery({
    queryKey: QK.task(id ?? ''),
    enabled: Boolean(id),
    queryFn: async () => (await api.get<{ data: Task }>(`/tasks/${id}`)).data.data,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<Task> & { title: string; subtasks?: Array<{ title: string }> }) =>
      (await api.post<{ data: Task }>('/tasks', payload)).data.data,
    onSuccess: () => {
      invalidateTasks(qc);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, unknown>) =>
      (await api.patch<{ data: Task }>(`/tasks/${id}`, payload)).data.data,
    onMutate: async ({ id, ...patch }) => {
      await qc.cancelQueries({ queryKey: ['tasks'] });
      const previousTask = qc.getQueryData<Task>(QK.task(id));
      if (previousTask) {
        qc.setQueryData<Task>(QK.task(id), { ...previousTask, ...(patch as Partial<Task>) });
      }
      return { previousTask };
    },
    onSuccess: (updated) => {
      qc.setQueryData(QK.task(updated.id), updated);
      invalidateTasks(qc);
    },
    onError: (err, vars, ctx) => {
      if (ctx?.previousTask) {
        qc.setQueryData(QK.task(vars.id), ctx.previousTask);
      }
      toast.error(getErrorMessage(err));
    },
  });
}

export function useMoveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, position }: { id: string; status: TaskStatus; position: number }) =>
      (await api.patch<{ data: Task }>(`/tasks/${id}/move`, { status, position })).data.data,
    onSuccess: () => {
      invalidateTasks(qc);
    },
    onError: (err) => {
      invalidateTasks(qc);
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.delete(`/tasks/${id}`)).data,
    onSuccess: () => {
      invalidateTasks(qc);
      toast.success('Task deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useBulkTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { ids: string[]; action: string; value?: string | null }) =>
      (await api.post<{ data: { affected: number } }>('/tasks/bulk', payload)).data.data,
    onSuccess: (res, vars) => {
      invalidateTasks(qc);
      toast.success(`Updated ${res.affected} task(s) (${vars.action})`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useSubtaskMutations(taskId: string) {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: QK.task(taskId) });
    invalidateTasks(qc);
  };

  return {
    create: useMutation({
      mutationFn: async (title: string) =>
        (await api.post<{ data: Subtask }>(`/tasks/${taskId}/subtasks`, { title })).data.data,
      onSuccess: refresh,
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    bulkCreate: useMutation({
      mutationFn: async (titles: string[]) =>
        (await api.post<{ data: Subtask[] }>(`/tasks/${taskId}/subtasks/bulk`, { titles })).data.data,
      onSuccess: (items) => {
        refresh();
        toast.success(`Added ${items.length} subtasks`);
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: async ({ subtaskId, ...patch }: { subtaskId: string; title?: string; isCompleted?: boolean }) =>
        (await api.patch<{ data: Subtask }>(`/tasks/${taskId}/subtasks/${subtaskId}`, patch)).data.data,
      onSuccess: refresh,
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: async (subtaskId: string) =>
        (await api.delete(`/tasks/${taskId}/subtasks/${subtaskId}`)).data,
      onSuccess: refresh,
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
  };
}

export function useProjects(includeArchived = false) {
  return useQuery({
    queryKey: QK.projects(includeArchived),
    queryFn: async () =>
      (await api.get<{ data: Project[] }>('/projects', { params: { includeArchived } })).data.data,
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: QK.project(id),
    enabled: Boolean(id),
    queryFn: async () => (await api.get<{ data: Project }>(`/projects/${id}`)).data.data,
  });
}

export function useProjectMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['projects'] });
    void qc.invalidateQueries({ queryKey: ['project'] });
    void qc.invalidateQueries({ queryKey: ['analytics'] });
    void qc.invalidateQueries({ queryKey: ['tasks'] });
  };

  return {
    create: useMutation({
      mutationFn: async (payload: Record<string, unknown>) =>
        (await api.post<{ data: Project }>('/projects', payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Project created');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: async ({ id, ...payload }: { id: string } & Record<string, unknown>) =>
        (await api.patch<{ data: Project }>(`/projects/${id}`, payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Project updated');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: async (id: string) => api.delete(`/projects/${id}`),
      onSuccess: () => {
        refresh();
        toast.success('Project deleted (tasks preserved)');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
  };
}

export function useCategories() {
  return useQuery({
    queryKey: QK.categories,
    queryFn: async () => (await api.get<{ data: Category[] }>('/categories')).data.data,
  });
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: QK.categories });
    void qc.invalidateQueries({ queryKey: ['tasks'] });
  };

  return {
    create: useMutation({
      mutationFn: async (payload: Record<string, unknown>) =>
        (await api.post<{ data: Category }>('/categories', payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Category created');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: async ({ id, ...payload }: { id: string } & Record<string, unknown>) =>
        (await api.patch<{ data: Category }>(`/categories/${id}`, payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Category updated');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    remove: useMutation({
      mutationFn: async ({ id, reassignToId }: { id: string; reassignToId?: string }) =>
        api.delete(`/categories/${id}`, { params: reassignToId ? { reassignToId } : undefined }),
      onSuccess: () => {
        refresh();
        toast.success('Category deleted');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
  };
}

export function useReminders() {
  return useQuery({
    queryKey: QK.reminders,
    queryFn: async () =>
      (await api.get<{ data: Reminder[]; unreadCount: number }>('/reminders')).data,
    refetchInterval: 60_000,
  });
}

export function useReminderMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: QK.reminders });
    void qc.invalidateQueries({ queryKey: ['task'] });
  };

  return {
    create: useMutation({
      mutationFn: async (payload: { taskId: string; title: string; message?: string; remindAt: string }) =>
        (await api.post<{ data: Reminder }>('/reminders', payload)).data.data,
      onSuccess: () => {
        refresh();
        toast.success('Reminder scheduled');
      },
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    update: useMutation({
      mutationFn: async ({ id, ...patch }: { id: string; isRead?: boolean; status?: string }) =>
        (await api.patch<{ data: Reminder }>(`/reminders/${id}`, patch)).data.data,
      onSuccess: refresh,
      onError: (err) => toast.error(getErrorMessage(err)),
    }),
    markAllRead: useMutation({
      mutationFn: async () => api.post('/reminders/mark-all-read'),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => api.delete(`/reminders/${id}`),
      onSuccess: refresh,
    }),
  };
}

export function useAnalytics(range: AnalyticsRange) {
  return useQuery({
    queryKey: QK.analytics(range),
    queryFn: async () =>
      (await api.get<{ data: AnalyticsData }>('/analytics', { params: { range } })).data.data,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: QK.settings,
    queryFn: async () => (await api.get<{ data: UserSettings }>('/settings')).data.data,
  });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<UserSettings>) =>
      (await api.patch<{ data: UserSettings }>('/settings', payload)).data.data,
    onSuccess: (data) => {
      qc.setQueryData(QK.settings, data);
      toast.success('Preferences saved');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

// ---- AI Hooks ----
export function useAiStatus() {
  return useQuery({
    queryKey: QK.aiStatus,
    queryFn: async () => (await api.get<{ data: AiStatus }>('/ai/status')).data.data,
    staleTime: 60_000,
  });
}

export function useAiParseCapture() {
  return useMutation({
    mutationFn: async (input: string) =>
      (await api.post<{ data: AiParsedCapture }>('/ai/parse-capture', {
        input,
        referenceDate: new Date().toISOString(),
      })).data.data,
  });
}

export function useAiBreakdown() {
  return useMutation({
    mutationFn: async (payload: { taskId?: string; title: string; description?: string | null; type: TaskType }) =>
      (await api.post<{ data: AiSubtaskResult }>('/ai/breakdown', payload)).data.data,
  });
}

export function useAiTriage() {
  return useMutation({
    mutationFn: async (payload: { title: string; description?: string | null }) =>
      (await api.post<{ data: AiTriageResult }>('/ai/triage', payload)).data.data,
  });
}

export function useAiDailyBriefing(enabled = true) {
  return useQuery({
    queryKey: QK.aiBriefing,
    enabled,
    staleTime: 1000 * 60 * 30,
    retry: false,
    queryFn: async () => (await api.get<{ data: AiDailyBriefing }>('/ai/daily-briefing')).data.data,
  });
}

export function useAiWeeklyRetro(range: AnalyticsRange, enabled = false) {
  return useQuery({
    queryKey: QK.aiRetro(range),
    enabled,
    staleTime: 1000 * 60 * 30,
    retry: false,
    queryFn: async () =>
      (await api.get<{ data: AiWeeklyRetro }>('/ai/weekly-retro', { params: { range } })).data.data,
  });
}
