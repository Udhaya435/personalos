import { Copy, FileText, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useNotes, useOsMutations } from '@/hooks/useOs';
import type { Note } from '@/types/os';
import { cn, relativeTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Skeleton, Textarea } from '@/components/ui/primitives';
import { ConfirmDialog, EmptyState } from '@/components/shared/Glyphs';

export function NotesPage() {
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);
  const [form, setForm] = useState({ title: '', content: '', tags: '' });

  const { data: notes, isLoading } = useNotes({
    search: search.trim() || undefined,
    tag: activeTag || undefined,
  });
  const mutations = useOsMutations();

  const allTags = useMemo(() => {
    const set = new Set<string>();
    (notes ?? []).forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [notes]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', content: '', tags: '' });
    setDialogOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setForm({
      title: note.title,
      content: note.content,
      tags: note.tags.join(', '),
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const tags = form.tags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    if (editing) {
      await mutations.updateNote.mutateAsync({
        id: editing.id,
        title: form.title.trim(),
        content: form.content,
        tags,
      });
      toast.success('Note updated');
    } else {
      await mutations.createNote.mutateAsync({
        title: form.title.trim(),
        content: form.content,
        tags,
      });
    }
    setDialogOpen(false);
  };

  const handleCopy = async (content: string) => {
    await navigator.clipboard.writeText(content);
    toast.success('Copied to clipboard');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-[340px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" strokeWidth={1.5} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes & snippets…"
            className="h-8 w-full rounded-lg border border-border-strong bg-surface pl-8 pr-3 text-[12.5px] text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          New Note
        </Button>
      </div>

      {/* Tag filter bar */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTag('')}
            className={cn(
              'h-6 rounded-[6px] px-2 font-mono text-[11px] transition-colors',
              !activeTag ? 'bg-accent-muted text-accent border border-accent-border' : 'text-muted hover:bg-hover hover:text-foreground'
            )}
          >
            all
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(activeTag === tag ? '' : tag)}
              className={cn(
                'h-6 rounded-[6px] px-2 font-mono text-[11px] transition-colors',
                activeTag === tag
                  ? 'bg-accent-muted text-accent border border-accent-border'
                  : 'border border-border bg-surface text-foreground-secondary hover:bg-hover'
              )}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-[10px]" />
          ))}
        </div>
      ) : !notes || notes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-4 w-4" strokeWidth={1.5} />}
          title="No notes yet"
          description='Save commands, snippets, or specs here — or type "note: prisma migrate status" in Life Inbox.'
          action={<Button size="sm" onClick={openCreate}>Create note</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <article
              key={note.id}
              className="group flex flex-col rounded-[10px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] transition-colors hover:border-border-strong"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(note)}
                  className="text-left text-[14px] font-semibold tracking-tight text-foreground hover:text-accent transition-colors"
                >
                  {note.title}
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    title={note.isPinned ? 'Unpin' : 'Pin'}
                    onClick={() =>
                      mutations.updateNote.mutate({ id: note.id, isPinned: !note.isPinned })
                    }
                    className={cn(
                      'rounded-[6px] p-1 transition-colors',
                      note.isPinned ? 'text-accent' : 'text-muted hover:text-foreground opacity-0 group-hover:opacity-100'
                    )}
                  >
                    <Pin className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    title="Copy content"
                    onClick={() => void handleCopy(note.content)}
                    className="rounded-[6px] p-1 text-muted hover:bg-hover hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    title="Delete note"
                    onClick={() => setDeleting(note)}
                    className="rounded-[6px] p-1 text-muted hover:bg-semantic-red/10 hover:text-semantic-red opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <pre className="mt-2.5 flex-1 whitespace-pre-wrap break-words rounded-lg border border-border bg-canvas/70 p-2.5 font-mono text-[11.5px] leading-relaxed text-foreground-secondary max-h-[180px] overflow-y-auto">
                {note.content}
              </pre>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {note.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-[6px] border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[10px] text-muted tabular-nums">
                  {relativeTime(note.updatedAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          title={editing ? 'Edit Note' : 'New Note / Snippet'}
          description="Markdown & CLI command vault stored in Neon PostgreSQL."
        >
          <form onSubmit={handleSave} className="space-y-3 p-4">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Note title"
              required
              autoFocus
            />
            <Textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Markdown, commands, or technical notes…"
              className="min-h-[180px] font-mono text-[12px]"
            />
            <Input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="Tags (comma separated): prisma, docker, ops"
              className="font-mono text-[12px]"
            />
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save changes' : 'Save note'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting?.title}"?`}
        description="This removes the note permanently from PostgreSQL."
        confirmLabel="Delete note"
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await mutations.deleteNote.mutateAsync(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
