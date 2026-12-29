import { Archive, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  useCreateTask,
  useProject,
  useProjectMutations,
  useUpdateTask,
} from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import { PROJECT_STATUS_META } from '@/lib/constants';
import { cn, formatDueDate, formatDuration } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge, Input, ProgressBar, Skeleton } from '@/components/ui/primitives';
import {
  ConfirmDialog,
  PriorityIcon,
  StatusIcon,
  TaskIdBadge,
} from '@/components/shared/Glyphs';

export function ProjectDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: project, isLoading } = useProject(id);
  const mutations = useProjectMutations();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const openTaskDrawer = useAppStore((s) => s.openTaskDrawer);

  const [quickTitle, setQuickTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-[13px] text-muted">Project not found.</p>
        <Link to="/projects" className="mt-3 inline-block text-[12px] text-accent hover:underline">
          ← Back to projects
        </Link>
      </div>
    );
  }

  const stats = project.stats ?? {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    overdueTasks: 0,
    estimatedMinutes: 0,
    progress: 0,
  };
  const statusMeta = PROJECT_STATUS_META[project.status];
  const tasks = project.tasks ?? [];

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await createTask.mutateAsync({
      title: quickTitle.trim(),
      projectId: project.id,
    });
    setQuickTitle('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          All projects
        </Link>
        <div className="flex items-center gap-1.5">
          <Button
            size="xs"
            variant="secondary"
            onClick={() =>
              mutations.update.mutate({
                id: project.id,
                status: project.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED',
              })
            }
          >
            <Archive className="h-3 w-3" strokeWidth={1.5} />
            {project.status === 'ARCHIVED' ? 'Restore' : 'Archive'}
          </Button>
          <Button size="xs" variant="danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-3 w-3" strokeWidth={1.5} />
            Delete
          </Button>
        </div>
      </div>

      {/* Header Card */}
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: project.color }}
          />
          <span className="font-mono text-[11.5px] text-muted">{project.code}</span>
          <Badge variant="default">{statusMeta.label}</Badge>
          <PriorityIcon priority={project.priority} showLabel />
        </div>
        <h2 className="mt-2 text-[20px] font-semibold tracking-tight text-foreground">
          {project.name}
        </h2>
        {project.description && (
          <p className="mt-1 text-[12.5px] text-foreground-secondary leading-relaxed">
            {project.description}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 sm:grid-cols-4 font-mono text-[11px] tabular-nums">
          <div>
            <span className="text-muted">PROGRESS</span>
            <div className="mt-0.5 text-[15px] font-semibold text-foreground">
              {stats.progress}%
            </div>
          </div>
          <div>
            <span className="text-muted">COMPLETED</span>
            <div className="mt-0.5 text-[15px] font-semibold text-semantic-emerald">
              {stats.completedTasks}/{stats.totalTasks}
            </div>
          </div>
          <div>
            <span className="text-muted">OVERDUE</span>
            <div
              className={cn(
                'mt-0.5 text-[15px] font-semibold',
                stats.overdueTasks > 0 ? 'text-semantic-red' : 'text-muted'
              )}
            >
              {stats.overdueTasks}
            </div>
          </div>
          <div>
            <span className="text-muted">ESTIMATED</span>
            <div className="mt-0.5 text-[15px] font-semibold text-foreground">
              {formatDuration(stats.estimatedMinutes)}
            </div>
          </div>
        </div>
        <ProgressBar value={stats.progress} color={project.color} className="mt-3" />
      </div>

      {/* Inline Task Quick-Add */}
      <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
        <Input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder={`Add task to ${project.code}...`}
          className="flex-1"
        />
        <Button type="submit" size="sm" disabled={!quickTitle.trim() || createTask.isPending}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          Add
        </Button>
      </form>

      {/* Project Tasks List */}
      <div className="overflow-hidden rounded-lg border border-border bg-surface divide-y divide-border">
        {tasks.length === 0 ? (
          <div className="px-4 py-10 text-center text-[12px] text-muted">
            No tasks linked to this project yet.
          </div>
        ) : (
          tasks.map((task) => {
            const due = formatDueDate(task.dueDate, task.dueTime);
            const isDone = task.status === 'COMPLETED';
            return (
              <div
                key={task.id}
                className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-hover transition-colors"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateTask.mutate({ id: task.id, status: isDone ? 'TODO' : 'COMPLETED' })
                  }
                >
                  <StatusIcon status={task.status} />
                </button>
                <PriorityIcon priority={task.priority} />
                <TaskIdBadge taskNumber={task.taskNumber} />
                <button
                  type="button"
                  onClick={() => openTaskDrawer(task.id)}
                  className={cn(
                    'flex-1 truncate text-left text-[12.5px]',
                    isDone ? 'text-muted line-through' : 'font-medium text-foreground'
                  )}
                >
                  {task.title}
                </button>
                <span
                  className={cn(
                    'font-mono text-[10.5px] tabular-nums',
                    due.isOverdue && !isDone ? 'text-semantic-red' : 'text-muted'
                  )}
                >
                  {due.label}
                </span>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete project ${project.code}?`}
        description="Tasks inside this project will NOT be deleted — they will simply be detached (onDelete: SetNull)."
        confirmLabel="Delete project"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await mutations.remove.mutateAsync(project.id);
          setConfirmDelete(false);
          navigate('/projects');
        }}
      />
    </div>
  );
}
