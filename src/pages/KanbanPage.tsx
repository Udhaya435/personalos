import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCreateTask, useMoveTask, useTasks } from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import type { Task, TaskStatus } from '@/types';
import { STATUS_META, STATUS_ORDER } from '@/lib/constants';
import { cn, formatDueDate, formatDuration } from '@/lib/utils';
import {
  CategoryDot,
  PriorityIcon,
  StatusIcon,
  TaskIdBadge,
} from '@/components/shared/Glyphs';
import { Skeleton } from '@/components/ui/primitives';

function KanbanCard({ task, isOverlay = false }: { task: Task; isOverlay?: boolean }) {
  const openTaskDrawer = useAppStore((s) => s.openTaskDrawer);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const due = formatDueDate(task.dueDate, task.dueTime);
  const subDone = task.subtasks.filter((s) => s.isCompleted).length;
  const subTotal = task.subtasks.length;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      onClick={() => !isDragging && openTaskDrawer(task.id)}
      className={cn(
        'cursor-grab active:cursor-grabbing rounded-md border border-border bg-surface p-2.5 transition-colors hover:border-border-strong',
        isDragging && 'opacity-35',
        isOverlay && 'border-accent shadow-popover rotate-[1deg]'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <TaskIdBadge taskNumber={task.taskNumber} />
        <PriorityIcon priority={task.priority} />
      </div>

      <p
        className={cn(
          'mt-1.5 text-[12.5px] leading-snug',
          task.status === 'COMPLETED' ? 'text-muted line-through' : 'font-medium text-foreground'
        )}
      >
        {task.title}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-mono text-muted tabular-nums">
        <div className="flex items-center gap-2">
          {task.category && (
            <span className="inline-flex items-center gap-1 font-sans text-[11px]">
              <CategoryDot color={task.category.color} />
              {task.category.name}
            </span>
          )}
          {subTotal > 0 && <span>{subDone}/{subTotal}</span>}
          {task.estimatedDuration && <span>{formatDuration(task.estimatedDuration)}</span>}
        </div>
        {task.dueDate && (
          <span className={cn(due.isOverdue && task.status !== 'COMPLETED' && 'text-semantic-red')}>
            {due.label}
          </span>
        )}
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  tasks,
}: {
  status: TaskStatus;
  tasks: Task[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const createTask = useCreateTask();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');

  const meta = STATUS_META[status];

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createTask.mutateAsync({ title: title.trim(), status });
    setTitle('');
    setAdding(false);
  };

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[520px] flex-col rounded-[10px] border bg-sidebar/60 transition-colors',
        isOver ? 'border-accent bg-accent-muted/15' : 'border-border'
      )}
    >
      {/* Column Header */}
      <div className="flex h-10 items-center justify-between border-b border-border px-3">
        <div className="flex items-center gap-2">
          <StatusIcon status={status} />
          <span className="text-[12.5px] font-semibold text-foreground">{meta.label}</span>
          <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums">
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setAdding(true)}
          title={`Quick add to ${meta.label}`}
          className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-hover hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Cards */}
      <div className="flex-1 space-y-2 p-2">
        {adding && (
          <form onSubmit={handleQuickAdd} className="rounded-md border border-accent-border bg-surface p-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setAdding(false);
                  setTitle('');
                }
              }}
              placeholder="Task title…"
              autoFocus
              className="w-full bg-transparent text-[12.5px] text-foreground placeholder:text-muted focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setTitle('');
                }}
                className="px-2 py-0.5 text-[11px] text-muted hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createTask.isPending}
                className="rounded bg-accent px-2 py-0.5 text-[11px] font-medium text-white"
              >
                Add
              </button>
            </div>
          </form>
        )}

        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard key={task.id} task={task} />
          ))}
        </SortableContext>

        {!adding && tasks.length === 0 && (
          <div className="flex h-24 items-center justify-center rounded-md border border-dashed border-border text-[11.5px] text-muted">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanPage() {
  const { data, isLoading } = useTasks({ sortBy: 'position', sortOrder: 'asc', limit: 200 });
  const moveTask = useMoveTask();

  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  useEffect(() => {
    if (data?.data) setLocalTasks(data.data);
  }, [data?.data]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const byStatus = (status: TaskStatus) =>
    localTasks
      .filter((t) => t.status === status)
      .sort((a, b) => a.position - b.position);

  const handleDragStart = (event: DragStartEvent) => {
    const task = localTasks.find((t) => t.id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);

    const dragged = localTasks.find((t) => t.id === draggedId);
    if (!dragged) return;

    const isColumnDrop = STATUS_ORDER.includes(overId as TaskStatus);
    const overTask = isColumnDrop ? undefined : localTasks.find((t) => t.id === overId);

    const targetStatus: TaskStatus = isColumnDrop
      ? (overId as TaskStatus)
      : overTask
        ? overTask.status
        : dragged.status;

    const targetSiblings = localTasks
      .filter((t) => t.status === targetStatus && t.id !== draggedId)
      .sort((a, b) => a.position - b.position);

    const targetPos = overTask
      ? Math.max(0, targetSiblings.findIndex((t) => t.id === overTask.id))
      : targetSiblings.length;

    if (dragged.status === targetStatus && dragged.position === targetPos) return;

    // Optimistic local state update
    const updatedSiblings = [...targetSiblings];
    updatedSiblings.splice(targetPos, 0, { ...dragged, status: targetStatus, position: targetPos });

    const nextTasks = localTasks.map((t) => {
      if (t.id === draggedId) {
        return { ...t, status: targetStatus, position: targetPos };
      }
      if (t.status === targetStatus) {
        const idx = updatedSiblings.findIndex((s) => s.id === t.id);
        return idx >= 0 ? { ...t, position: idx } : t;
      }
      return t;
    });
    setLocalTasks(nextTasks);

    moveTask.mutate({ id: draggedId, status: targetStatus, position: targetPos });
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-[520px]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[12px] text-muted">
        <span className="font-mono text-[11px] tabular-nums">
          {localTasks.length} tasks across 4 stages · drag to move
        </span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_ORDER.map((status) => (
            <KanbanColumn key={status} status={status} tasks={byStatus(status)} />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? <KanbanCard task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
