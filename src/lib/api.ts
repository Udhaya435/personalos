import axios, { AxiosError } from 'axios';
import { useAppStore } from '@/store/useAppStore';

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status?: number;
  public readonly details?: unknown;

  constructor(message: string, code = 'API_ERROR', status?: number, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const key =
    useAppStore.getState().accessKey ||
    (typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('taskflow-session-key') || ''
      : '');
  if (key) {
    config.headers['x-access-key'] = key;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: ApiErrorPayload }>) => {
    const status = error.response?.status;
    const payload = error.response?.data?.error;

    if (status === 401 && payload?.code === 'ACCESS_KEY_REQUIRED') {
      useAppStore.getState().setAccessKeyRequired(true);
    }

    const message =
      payload?.message ||
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach TaskFlow API. Ensure backend is running on port 5050.'
        : error.message || 'Unexpected request error');

    return Promise.reject(new ApiError(message, payload?.code || 'REQUEST_FAILED', status, payload?.details));
  }
);

export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}
