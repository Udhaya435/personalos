import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TaskStatus } from '@/types';

export type ThemeMode = 'dark' | 'light' | 'system';

interface QuickCreatePreset {
  status?: TaskStatus;
  dueDate?: string;
  projectId?: string;
  categoryId?: string;
  startInAiMode?: boolean;
}

interface AppState {
  // Appearance
  theme: ThemeMode;
  accent: 'indigo' | 'cyan';
  sidebarCollapsed: boolean;

  // Access key (only prompted if backend returns 401 ACCESS_KEY_REQUIRED)
  accessKey: string;
  accessKeyRequired: boolean;

  // Overlays / Drawers
  commandPaletteOpen: boolean;
  quickCreateOpen: boolean;
  quickCreatePreset: QuickCreatePreset | null;
  selectedTaskId: string | null;
  notificationsOpen: boolean;
  shortcutsOpen: boolean;

  // Keyboard navigation state
  focusedRowIndex: number;
  chordPending: boolean;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setAccent: (accent: 'indigo' | 'cyan') => void;
  toggleSidebar: () => void;
  setAccessKey: (key: string) => void;
  setAccessKeyRequired: (required: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  openQuickCreate: (preset?: QuickCreatePreset) => void;
  closeQuickCreate: () => void;
  openTaskDrawer: (taskId: string) => void;
  closeTaskDrawer: () => void;
  setNotificationsOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setFocusedRowIndex: (index: number) => void;
  setChordPending: (pending: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      accent: 'indigo',
      sidebarCollapsed: false,
      accessKey: '',
      accessKeyRequired: false,

      commandPaletteOpen: false,
      quickCreateOpen: false,
      quickCreatePreset: null,
      selectedTaskId: null,
      notificationsOpen: false,
      shortcutsOpen: false,

      focusedRowIndex: 0,
      chordPending: false,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => {
        const current = get().theme;
        set({ theme: current === 'dark' ? 'light' : 'dark' });
      },
      setAccent: (accent) => set({ accent }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setAccessKey: (accessKey) => set({ accessKey, accessKeyRequired: false }),
      setAccessKeyRequired: (accessKeyRequired) => set({ accessKeyRequired }),

      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      openQuickCreate: (preset) => set({ quickCreateOpen: true, quickCreatePreset: preset ?? null }),
      closeQuickCreate: () => set({ quickCreateOpen: false, quickCreatePreset: null }),
      openTaskDrawer: (selectedTaskId) => set({ selectedTaskId }),
      closeTaskDrawer: () => set({ selectedTaskId: null }),
      setNotificationsOpen: (notificationsOpen) => set({ notificationsOpen }),
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
      setFocusedRowIndex: (focusedRowIndex) => set({ focusedRowIndex }),
      setChordPending: (chordPending) => set({ chordPending }),
    }),
    {
      name: 'taskflow-ui',
      partialize: (state) => ({
        theme: state.theme,
        accent: state.accent,
        sidebarCollapsed: state.sidebarCollapsed,
        accessKey: state.accessKey,
      }),
    }
  )
);
