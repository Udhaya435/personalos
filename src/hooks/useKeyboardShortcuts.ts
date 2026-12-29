import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    Boolean(target.closest('[role="combobox"]'))
  );
}

export function useKeyboardShortcuts() {
  const navigate = useNavigate();
  const chordTimer = useRef<number | null>(null);
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    openQuickCreate,
    quickCreateOpen,
    closeQuickCreate,
    selectedTaskId,
    closeTaskDrawer,
    notificationsOpen,
    setNotificationsOpen,
    shortcutsOpen,
    setShortcutsOpen,
    chordPending,
    setChordPending,
  } = useAppStore();

  useEffect(() => {
    const clearChord = () => {
      if (chordTimer.current) {
        window.clearTimeout(chordTimer.current);
        chordTimer.current = null;
      }
      setChordPending(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Global Cmd/Ctrl + K always opens Command Palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        clearChord();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      // Escape closes top-most overlay
      if (e.key === 'Escape') {
        clearChord();
        if (commandPaletteOpen) setCommandPaletteOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        else if (quickCreateOpen) closeQuickCreate();
        else if (notificationsOpen) setNotificationsOpen(false);
        else if (selectedTaskId) closeTaskDrawer();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) {
        return;
      }

      const key = e.key.toLowerCase();

      // Handle G + <key> navigation chord
      if (chordPending) {
        clearChord();
        const routes: Record<string, string> = {
          d: '/',
          t: '/tasks',
          k: '/kanban',
          p: '/projects',
          c: '/calendar',
          f: '/finance',
          a: '/analytics',
          n: '/notes',
          m: '/automations',
          s: '/settings',
        };
        if (routes[key]) {
          e.preventDefault();
          navigate(routes[key]);
        }
        return;
      }

      if (key === 'g' && !commandPaletteOpen && !quickCreateOpen) {
        e.preventDefault();
        setChordPending(true);
        chordTimer.current = window.setTimeout(() => {
          setChordPending(false);
        }, 1200);
        return;
      }

      if (key === 'c' && !commandPaletteOpen && !quickCreateOpen) {
        e.preventDefault();
        openQuickCreate();
        return;
      }

      if (e.key === '?' && !commandPaletteOpen) {
        e.preventDefault();
        setShortcutsOpen(!shortcutsOpen);
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (chordTimer.current) window.clearTimeout(chordTimer.current);
    };
  }, [
    chordPending,
    closeQuickCreate,
    closeTaskDrawer,
    commandPaletteOpen,
    navigate,
    notificationsOpen,
    openQuickCreate,
    quickCreateOpen,
    selectedTaskId,
    setChordPending,
    setCommandPaletteOpen,
    setNotificationsOpen,
    setShortcutsOpen,
    shortcutsOpen,
  ]);
}
