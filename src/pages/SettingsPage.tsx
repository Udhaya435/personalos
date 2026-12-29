import { useQueryClient } from '@tanstack/react-query';
import { Bell, Download, FileJson, FileSpreadsheet, Lock, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api, getErrorMessage } from '@/lib/api';
import { useSettings, useUpdateSettings } from '@/hooks/useApi';
import { useAppStore, type ThemeMode } from '@/store/useAppStore';
import type { Priority, TaskStatus } from '@/types';
import { downloadBlob } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, SelectNative, Switch } from '@/components/ui/primitives';
import { ConfirmDialog } from '@/components/shared/Glyphs';

export function SettingsPage() {
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const { theme, setTheme, accent, setAccent, setAccessKey, setAccessKeyRequired } = useAppStore();
  const qc = useQueryClient();

  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState('Operator');
  const [dateFormat, setDateFormat] = useState('MMM d, yyyy');
  const [timeFormat, setTimeFormat] = useState<'12h' | '24h'>('24h');
  const [defaultPriority, setDefaultPriority] = useState<Priority>('MEDIUM');
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('TODO');
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Import state
  const [pendingImport, setPendingImport] = useState<Record<string, unknown> | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (settings) {
      setDisplayName(settings.displayName);
      setDateFormat(settings.dateFormat);
      setTimeFormat(settings.timeFormat);
      setDefaultPriority(settings.defaultPriority);
      setDefaultStatus(settings.defaultStatus);
    }
  }, [settings]);

  const handleSavePreferences = () => {
    updateSettings.mutate({
      displayName: displayName.trim() || 'Operator',
      theme,
      dateFormat,
      timeFormat,
      defaultPriority,
      defaultStatus,
      accentColor: accent === 'cyan' ? '#06B6D4' : '#6366F1',
    });
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      toast.error('Browser Notification API is not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      updateSettings.mutate({ browserNotifications: true });
      new Notification('TaskFlow reminders enabled', {
        body: 'You will receive alerts when scheduled reminders fire.',
      });
    } else {
      toast.info('Notification permission was not granted.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get<Blob>('/data/export/csv', { responseType: 'blob' });
      downloadBlob(res.data, `taskflow-tasks-${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success('Exported CSV');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleExportJson = async () => {
    try {
      const res = await api.get<Blob>('/data/export/json', { responseType: 'blob' });
      downloadBlob(res.data, `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`);
      toast.success('Exported JSON backup');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      setPendingImport(parsed);
      setImportMode('merge');
    } catch {
      toast.error('Invalid JSON file. Choose a valid TaskFlow backup.');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    setImporting(true);
    try {
      const res = await api.post<{
        data: { tasksImported: number; projectsImported: number; categoriesImported: number };
      }>('/data/import/json', {
        mode: importMode,
        confirmReplace: importMode === 'replace',
        data: pendingImport,
      });
      toast.success(
        `Imported ${res.data.data.tasksImported} tasks, ${res.data.data.projectsImported} projects, ${res.data.data.categoriesImported} categories`
      );
      setPendingImport(null);
      void qc.invalidateQueries();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-[760px] space-y-5">
      {/* Appearance */}
      <section className="rounded-lg border border-border bg-surface p-4 space-y-4">
        <div>
          <h3 className="text-[13.5px] font-semibold text-foreground">Appearance & Profile</h3>
          <p className="text-[12px] text-muted">High-contrast obsidian dark mode or crisp daylight mode.</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Display Name
            </label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Theme
            </label>
            <SelectNative
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeMode)}
            >
              <option value="dark">Dark (Obsidian)</option>
              <option value="light">Light (Crisp)</option>
              <option value="system">System</option>
            </SelectNative>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Accent
            </label>
            <div className="flex h-8 items-center gap-2 rounded-md border border-border-strong bg-canvas px-2.5">
              <button
                type="button"
                onClick={() => setAccent('indigo')}
                className={`flex items-center gap-1.5 rounded px-2 py-0.5 text-[11.5px] ${
                  accent === 'indigo' ? 'bg-elevated text-foreground font-medium' : 'text-muted'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                Emerald
              </button>
              <button
                type="button"
                onClick={() => setAccent('cyan')}
                className={`flex items-center gap-1.5 rounded px-2 py-0.5 text-[11.5px] ${
                  accent === 'cyan' ? 'bg-elevated text-foreground font-medium' : 'text-muted'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
                Sky
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Defaults */}
      <section className="rounded-lg border border-border bg-surface p-4 space-y-4">
        <div>
          <h3 className="text-[13.5px] font-semibold text-foreground">Defaults & Formatting</h3>
          <p className="text-[12px] text-muted">Applied automatically on new captures and timestamps.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Date Format
            </label>
            <SelectNative value={dateFormat} onChange={(e) => setDateFormat(e.target.value)}>
              <option value="MMM d, yyyy">Dec 29, 2026</option>
              <option value="yyyy-MM-dd">2026-12-29</option>
              <option value="dd/MM/yyyy">29/12/2026</option>
              <option value="MM/dd/yyyy">12/29/2026</option>
            </SelectNative>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Time Format
            </label>
            <SelectNative
              value={timeFormat}
              onChange={(e) => setTimeFormat(e.target.value as '12h' | '24h')}
            >
              <option value="24h">24-hour</option>
              <option value="12h">12-hour</option>
            </SelectNative>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Default Priority
            </label>
            <SelectNative
              value={defaultPriority}
              onChange={(e) => setDefaultPriority(e.target.value as Priority)}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </SelectNative>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Default Status
            </label>
            <SelectNative
              value={defaultStatus}
              onChange={(e) => setDefaultStatus(e.target.value as TaskStatus)}
            >
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="REVIEW">Review</option>
            </SelectNative>
          </div>
        </div>

        <div className="flex justify-end">
          <Button size="sm" onClick={handleSavePreferences} disabled={updateSettings.isPending}>
            Save Preferences
          </Button>
        </div>
      </section>

      {/* Notifications */}
      <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-[13.5px] font-semibold text-foreground">Notifications</h3>
            <p className="text-[12px] text-muted">
              Browser alerts are opt-in only. Persistent reminders are processed every 60s by node-cron.
            </p>
          </div>
          <Switch
            checked={Boolean(settings?.browserNotifications && notifPerm === 'granted')}
            onCheckedChange={(checked) => {
              if (checked && notifPerm !== 'granted') {
                void handleRequestNotifications();
              } else {
                updateSettings.mutate({ browserNotifications: checked });
              }
            }}
          />
        </div>
        <div className="flex items-center justify-between rounded-md border border-border bg-canvas/50 px-3 py-2 text-[11.5px]">
          <span className="flex items-center gap-2 text-foreground-secondary">
            <Bell className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
            Browser permission: <code className="font-mono text-foreground">{notifPerm}</code>
          </span>
          {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
            <Button size="xs" variant="secondary" onClick={() => void handleRequestNotifications()}>
              Enable alerts
            </Button>
          )}
        </div>
      </section>

      {/* Data Portability */}
      <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
        <div>
          <h3 className="text-[13.5px] font-semibold text-foreground">Data Portability</h3>
          <p className="text-[12px] text-muted">
            Export tasks or restore from a Zod-validated JSON backup. Existing records are never overwritten silently.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => void handleExportCsv()}>
            <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={1.5} />
            Export CSV
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void handleExportJson()}>
            <FileJson className="h-3.5 w-3.5" strokeWidth={1.5} />
            Full JSON Backup
          </Button>
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            Import JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => void handleFilePick(e)}
          />
          <span className="ml-auto hidden sm:inline-flex items-center gap-1 font-mono text-[10.5px] text-muted">
            <Download className="h-3 w-3" /> schema=taskflow
          </span>
        </div>
      </section>

      {/* Owner Access Lock */}
      <section className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[13.5px] font-semibold text-foreground">Owner Access Lock</h3>
          <p className="text-[12px] text-muted">
            Clear your saved access key from this device and show the Titanium Unlock Screen.
          </p>
        </div>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            sessionStorage.removeItem('taskflow-session-key');
            setAccessKey('');
            setAccessKeyRequired(true);
            toast.success('App locked');
          }}
        >
          <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
          Lock App
        </Button>
      </section>

      {/* Import Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Confirm JSON Backup Import"
        description={
          pendingImport
            ? `Found ${Array.isArray(pendingImport.tasks) ? pendingImport.tasks.length : 0} task(s), ${Array.isArray(pendingImport.projects) ? pendingImport.projects.length : 0} project(s), and ${Array.isArray(pendingImport.categories) ? pendingImport.categories.length : 0} category record(s). Choose how to import:`
            : ''
        }
        confirmLabel={importing ? 'Importing…' : importMode === 'replace' ? 'Replace all data' : 'Merge backup'}
        destructive={importMode === 'replace'}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void handleConfirmImport()}
      >
        <div className="space-y-2 text-[12px]">
          <label className="flex cursor-pointer items-start gap-2 rounded border border-border bg-canvas/50 p-2">
            <input
              type="radio"
              checked={importMode === 'merge'}
              onChange={() => setImportMode('merge')}
              className="mt-0.5 accent-[var(--accent)]"
            />
            <span>
              <strong className="text-foreground">Merge (safe default)</strong>
              <span className="block text-[11px] text-muted">
                Preserves existing records and appends imported tasks.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 rounded border border-semantic-red/30 bg-semantic-red/5 p-2">
            <input
              type="radio"
              checked={importMode === 'replace'}
              onChange={() => setImportMode('replace')}
              className="mt-0.5 accent-[var(--semantic-red)]"
            />
            <span>
              <strong className="text-semantic-red">Replace all data</strong>
              <span className="block text-[11px] text-muted">
                Clears current tasks, projects, and categories before importing.
              </span>
            </span>
          </label>
        </div>
      </ConfirmDialog>
    </div>
  );
}
