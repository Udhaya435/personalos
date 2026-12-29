import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useCategories, useCategoryMutations } from '@/hooks/useApi';
import type { Category } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge, Input, SelectNative, Skeleton } from '@/components/ui/primitives';
import { CategoryDot, ConfirmDialog } from '@/components/shared/Glyphs';

const COLORS = ['#10B981', '#047857', '#38BDF8', '#E5A00D', '#E5484D', '#9CA8A2', '#69756F'];

export function CategoriesPage() {
  const { data: categories, isLoading } = useCategories();
  const mutations = useCategoryMutations();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', color: '#10B981', description: '' });

  const [deleting, setDeleting] = useState<Category | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', color: '#10B981', description: '' });
    setDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({ name: cat.name, color: cat.color, description: cat.description ?? '' });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      await mutations.update.mutateAsync({
        id: editing.id,
        name: form.name.trim(),
        color: form.color,
        description: form.description || null,
      });
    } else {
      await mutations.create.mutateAsync({
        name: form.name.trim(),
        color: form.color,
        description: form.description || null,
      });
    }
    setDialogOpen(false);
  };

  const reassignOptions = (categories ?? []).filter((c) => c.id !== deleting?.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[11px] text-muted tabular-nums">
            {categories?.length ?? 0} categories · safe reassignment on delete
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          New Category
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface divide-y divide-border">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          (categories ?? []).map((cat) => (
            <div
              key={cat.id}
              className="group flex items-center justify-between gap-3 px-4 py-3 hover:bg-hover transition-colors"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CategoryDot color={cat.color} className="h-2.5 w-2.5" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-foreground">{cat.name}</span>
                    {cat.isDefault && <Badge variant="mono">default</Badge>}
                  </div>
                  {cat.description && (
                    <p className="truncate text-[11.5px] text-muted">{cat.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center gap-3 font-mono text-[11px] text-muted tabular-nums">
                  <span>{cat.openCount ?? 0} open</span>
                  <span>{cat.taskCount ?? 0} total</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="rounded p-1.5 text-muted hover:bg-elevated hover:text-foreground"
                    title="Edit category"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleting(cat);
                      setReassignToId('');
                    }}
                    className="rounded p-1.5 text-muted hover:bg-semantic-red/10 hover:text-semantic-red"
                    title="Delete category"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          title={editing ? 'Edit Category' : 'New Category'}
          description="Organize your workspace with crisp, high-signal spaces."
          className="max-w-[440px]"
        >
          <form onSubmit={handleSave} className="space-y-3 p-4">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Name
              </label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Open Source"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Description
              </label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short summary..."
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
                Color
              </label>
              <div className="flex items-center gap-2">
                {COLORS.map((c) => (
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
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save changes' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Reassignment Confirmation */}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting?.name}"?`}
        description={
          (deleting?.taskCount ?? 0) > 0
            ? `This category is used by ${deleting?.taskCount} task(s). Choose a target category to reassign them, or leave them uncategorized. Tasks will never be deleted.`
            : 'This category has no assigned tasks and can be removed safely.'
        }
        confirmLabel="Delete category"
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await mutations.remove.mutateAsync({
            id: deleting.id,
            reassignToId: reassignToId || undefined,
          });
          setDeleting(null);
        }}
      >
        {(deleting?.taskCount ?? 0) > 0 && (
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted">
              Reassign tasks to
            </label>
            <SelectNative
              value={reassignToId}
              onChange={(e) => setReassignToId(e.target.value)}
            >
              <option value="">Leave uncategorized</option>
              {reassignOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectNative>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
