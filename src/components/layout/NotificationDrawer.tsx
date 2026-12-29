import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck, Clock, Trash2, X } from 'lucide-react';
import { useReminderMutations, useReminders } from '@/hooks/useApi';
import { useAppStore } from '@/store/useAppStore';
import { formatTaskCode, relativeTime } from '@/lib/utils';
import { Badge } from '@/components/ui/primitives';

export function NotificationDrawer() {
  const { notificationsOpen, setNotificationsOpen, openTaskDrawer } = useAppStore();
  const { data } = useReminders();
  const mutations = useReminderMutations();

  const items = data?.data ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <AnimatePresence>
      {notificationsOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={() => setNotificationsOpen(false)}
            className="fixed inset-0 z-40 bg-black/45"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[380px] flex-col border-l border-border-strong bg-surface shadow-modal"
          >
            <div className="flex h-11 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2">
                <Bell className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
                <span className="text-[13px] font-semibold text-foreground">Reminders</span>
                {unreadCount > 0 && <Badge variant="accent">{unreadCount} unread</Badge>}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => mutations.markAllRead.mutate()}
                    className="flex h-6 items-center gap-1 rounded px-2 text-[11px] text-muted hover:bg-hover hover:text-foreground"
                  >
                    <CheckCheck className="h-3 w-3" strokeWidth={1.5} />
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-hover hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-border">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <Clock className="mb-2 h-6 w-6 text-muted/60" strokeWidth={1.5} />
                  <p className="text-[12.5px] font-medium text-foreground">No reminders scheduled</p>
                  <p className="mt-1 text-[11.5px] text-muted">
                    Open any task drawer to schedule persistent PostgreSQL reminders.
                  </p>
                </div>
              ) : (
                items.map((rem) => {
                  const isUnread = rem.status === 'SENT' && !rem.isRead;
                  return (
                    <div
                      key={rem.id}
                      className={`group px-4 py-3 transition-colors hover:bg-hover ${
                        isUnread ? 'bg-accent-muted/40' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {isUnread && (
                              <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                            )}
                            <span className="truncate text-[12.5px] font-medium text-foreground">
                              {rem.title}
                            </span>
                          </div>
                          {rem.message && (
                            <p className="mt-0.5 text-[11.5px] text-foreground-secondary leading-relaxed">
                              {rem.message}
                            </p>
                          )}
                          <div className="mt-1.5 flex items-center gap-2 text-[10.5px] text-muted font-mono tabular-nums">
                            <span
                              className={
                                rem.status === 'SENT'
                                  ? 'text-semantic-emerald'
                                  : rem.status === 'FAILED'
                                    ? 'text-semantic-red'
                                    : 'text-muted'
                              }
                            >
                              {rem.status}
                            </span>
                            <span>·</span>
                            <span>{relativeTime(rem.remindAt)}</span>
                            {rem.task && (
                              <>
                                <span>·</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNotificationsOpen(false);
                                    openTaskDrawer(rem.task!.id);
                                  }}
                                  className="text-accent hover:underline"
                                >
                                  {formatTaskCode(rem.task.taskNumber)}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          {isUnread && (
                            <button
                              type="button"
                              title="Mark read"
                              onClick={() =>
                                mutations.update.mutate({ id: rem.id, isRead: true })
                              }
                              className="rounded p-1 text-muted hover:bg-elevated hover:text-foreground"
                            >
                              <CheckCheck className="h-3 w-3" strokeWidth={1.5} />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete reminder"
                            onClick={() => mutations.remove.mutate(rem.id)}
                            className="rounded p-1 text-muted hover:bg-elevated hover:text-semantic-red"
                          >
                            <Trash2 className="h-3 w-3" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
