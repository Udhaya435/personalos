import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useAppStore } from '@/store/useAppStore';

const SHORTCUT_GROUPS = [
  {
    title: 'Global',
    items: [
      { keys: ['⌘', 'K'], label: 'Command palette & AI capture' },
      { keys: ['C'], label: 'Quick-create task' },
      { keys: ['?'], label: 'Toggle shortcuts guide' },
      { keys: ['Esc'], label: 'Close drawer / modal' },
    ],
  },
  {
    title: 'Navigation (G Chord)',
    items: [
      { keys: ['G', 'D'], label: 'Go to Dashboard' },
      { keys: ['G', 'T'], label: 'Go to Tasks' },
      { keys: ['G', 'K'], label: 'Go to Kanban Board' },
      { keys: ['G', 'P'], label: 'Go to Projects' },
      { keys: ['G', 'C'], label: 'Go to Calendar' },
      { keys: ['G', 'F'], label: 'Go to Finance' },
      { keys: ['G', 'A'], label: 'Go to Analytics' },
      { keys: ['G', 'S'], label: 'Go to Settings' },
    ],
  },
  {
    title: 'Task List',
    items: [
      { keys: ['J'], label: 'Focus next task row' },
      { keys: ['K'], label: 'Focus previous task row' },
      { keys: ['Space'], label: 'Toggle complete on focused task' },
      { keys: ['Enter'], label: 'Open focused task drawer' },
    ],
  },
];

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useAppStore();

  return (
    <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
      <DialogContent
        title="Keyboard Shortcuts"
        description="Keyboard-first navigation across TaskFlow."
        className="max-w-[520px]"
      >
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className={group.title === 'Navigation (G Chord)' ? 'sm:row-span-2' : ''}>
              <h4 className="mb-2 font-mono text-[10px] font-medium uppercase tracking-wider text-muted">
                {group.title}
              </h4>
              <div className="space-y-1.5">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 text-[12px] text-foreground-secondary"
                  >
                    <span>{item.label}</span>
                    <span className="flex items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd key={k} className="kbd">
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
