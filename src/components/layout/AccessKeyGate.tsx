import { Lock, Terminal } from 'lucide-react';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/primitives';

export function AccessKeyGate() {
  const { accessKeyRequired, setAccessKey, setAccessKeyRequired } = useAppStore();
  const [value, setValue] = useState('');
  const [remember, setRemember] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const qc = useQueryClient();

  if (!accessKeyRequired) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = value.trim();
    if (!candidate) return;
    setChecking(true);
    setError('');
    try {
      const baseURL = import.meta.env.VITE_API_URL || '/api';
      await axios.get(`${baseURL}/auth/check`, {
        headers: { 'x-access-key': candidate },
        timeout: 15000,
      });

      if (remember) {
        sessionStorage.removeItem('taskflow-session-key');
        setAccessKey(candidate);
      } else {
        sessionStorage.setItem('taskflow-session-key', candidate);
        setAccessKey('');
        setAccessKeyRequired(false);
      }
      setValue('');
      void qc.invalidateQueries();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setError('Invalid access key. Try again.');
      } else {
        setError('Unable to reach TaskFlow API. Check connection and retry.');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-canvas p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[380px] rounded-[12px] border border-border-strong bg-surface p-6 shadow-modal"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
              <Terminal className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <div className="text-[14px] font-semibold tracking-tight text-foreground">
                TaskFlow OS
              </div>
              <div className="font-mono text-[10px] text-muted">Private Command Center</div>
            </div>
          </div>
          <Lock className="h-4 w-4 text-muted" strokeWidth={1.5} />
        </div>

        <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-muted">
          Owner Access Key
        </label>
        <Input
          type="password"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          placeholder="Enter private access key…"
          className="h-9 font-mono"
          autoFocus
        />

        {error && (
          <p className="mt-2 text-[11.5px] text-semantic-red">{error}</p>
        )}

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-foreground-secondary">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          Remember on this device
        </label>

        <Button type="submit" disabled={checking || !value.trim()} className="mt-4 h-9 w-full">
          {checking ? 'Verifying…' : 'Unlock TaskFlow'}
        </Button>
      </form>
    </div>
  );
}
