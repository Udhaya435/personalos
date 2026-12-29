import { useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAppStore } from '@/store/useAppStore';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { TasksPage } from '@/pages/TasksPage';
import { KanbanPage } from '@/pages/KanbanPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProjectDetailPage } from '@/pages/ProjectDetailPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { FinancePage } from '@/pages/FinancePage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { NotesPage } from '@/pages/NotesPage';
import { AutomationsPage } from '@/pages/AutomationsPage';
import { SettingsPage } from '@/pages/SettingsPage';

function ThemeController() {
  const theme = useAppStore((s) => s.theme);
  const accent = useAppStore((s) => s.accent);

  useEffect(() => {
    const root = document.documentElement;
    const resolveDark = () => {
      if (theme === 'dark') return true;
      if (theme === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    };
    const isDark = resolveDark();
    root.classList.toggle('dark', isDark);
    root.dataset.accent = accent;
  }, [theme, accent]);

  return null;
}

export function App() {
  const theme = useAppStore((s) => s.theme);

  return (
    <BrowserRouter>
      <ThemeController />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/kanban" element={<KanbanPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/automations" element={<AutomationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
      <Toaster
        position="bottom-right"
        theme={theme === 'light' ? 'light' : 'dark'}
        toastOptions={{
          style: {
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-strong)',
            color: 'var(--text-primary)',
            fontSize: '12.5px',
          },
        }}
      />
    </BrowserRouter>
  );
}

export default App;
