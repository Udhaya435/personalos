import { Archive, FolderKanban, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjectMutations, useProjects } from '@/hooks/useApi';
import type { Priority, ProjectStatus } from '@/types';
import { PROJECT_STATUS_META } from '@/lib/constants';
import { cn, formatDueDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
  Badge,
  Input,
  ProgressBar,
  SelectNative,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { EmptyState, PriorityIcon } from '@/components/shared/Glyphs';

const PRESET_COLORS = ['#10B981', '#047857', '#38BDF8', '#E5A00D', '#E5484D', '#9CA8A2'];

export function ProjectsPage() {
  const [includeArchived, setIncludeArchived] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const { data: projects, isLoading } = useProjects(includeArchived);
  const mutations = useProjectMutations();

  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    color: '#10B981',
    status: 'ACTIVE' as ProjectStatus,
    priority: 'MEDIUM' as Priority,
    dueDate: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return;
    await mutations.create.mutateAsync({
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      description: form.description || null,
      color: form.color,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate || null,
    });
    setForm({
      name: '',
      code: '',
      description: '',
      color: '#10B981',
      status: 'ACTIVE',
      priority: 'MEDIUM',
      dueDate: '',
    });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-muted tabular-nums">
            {projects?.length ?? 0} project(s)
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-muted hover:text-foreground">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Show archived
          </label>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          New Project
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : !projects || projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-4 w-4" strokeWidth={1.5} />}
          title="No projects yet"
          description="Group coding sprints, job search pipelines, or learning arcs with live progress tracking."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Create first project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((proj) => {
            const meta = PROJECT_STATUS_META[proj.status];
            const stats = proj.stats ?? {
              totalTasks: 0,
              completedTasks: 0,
              inProgressTasks: 0,
              overdueTasks: 0,
              progress: 0,
            };
            const due = formatDueDate(proj.dueDate);

            return (
              <div
                key={proj.id}
                className="group flex flex-col rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] transition-colors hover:border-border-strong"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: proj.color }}
                    />
                    <span className="font-mono text-[11px] font-medium text-muted">
                      {proj.code}
                    </span>
                    <PriorityIcon priority={proj.priority} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="default" className="text-[10px]">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.label}
                    </Badge>
                    {proj.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        title="Archive project"
                        onClick={() =>
                          mutations.update.mutate({ id: proj.id, status: 'ARCHIVED' })
                        }
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-muted hover:bg-hover hover:text-foreground transition-opacity"
                      >
                        <Archive className="h-3 w-3" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                </div>

                <Link
                  to={`/projects/${proj.id}`}
                  className="mt-2.5 text-[14.5px] font-semibold tracking-tight text-foreground hover:text-accent transition-colors"
                >
                  {proj.name}
                </Link>
                {proj.description && (
                  <p className="mt-1 line-clamp-2 text-[12px] text-muted leading-relaxed">
                    {proj.description}
                  </p>
                )}

                <div className="mt-auto pt-4 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-muted tabular-nums">
                    <span>
                      {stats.completedTasks}/{stats.totalTasks} done
                    </span>
                    <span className="text-foreground font-medium">{stats.progress}%</span>
                  </div>
                  <ProgressBar value={stats.progress} color={proj.color} />
                  <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-muted tabular-nums">
                    <span className={cn(stats.overdueTasks > 0 && 'text-semantic-red')}>
                      {stats.overdueTasks > 0
                        ? `${stats.overdueTasks} overdue`
                        : `${stats.inProgressTasks} active`}
                    </span>
                    <span>{proj.dueDate ? `Due ${due.label}` : 'No target date'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Project Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent title="New Project" description="Create a tracked initiative.">
          <form onSubmit={handleCreate} className="space-y-3 p-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Name
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="API Performance Sprint"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Code
                </label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="PERF"
                  maxLength={8}
                  className="font-mono uppercase"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Description
              </label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Goals, deliverables, and constraints…"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Status
                </label>
                <SelectNative
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="ON_HOLD">On Hold</option>
                  <option value="COMPLETED">Completed</option>
                </SelectNative>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Priority
                </label>
                <SelectNative
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </SelectNative>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                  Target Date
                </label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="font-mono text-[12px]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Marker Color
              </label>
              <div className="flex items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    className={cn(
                      'h-5 w-5 rounded-full transition-transform',
                      form.color === c && 'ring-2 ring-offset-2 ring-offset-surface ring-accent scale-110'
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={mutations.create.isPending}>
                Create Project
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
