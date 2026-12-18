import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, type ThemeMode } from './components/AppShell';
import { ActiveTriagePage } from './pages/ActiveTriagePage';
import { IncidentDetailPage } from './pages/IncidentDetailPage';
import { ServiceStatusPage } from './pages/ServiceStatusPage';
import { SystemHealthPage } from './pages/SystemHealthPage';

function getInitialTheme(): ThemeMode {
  const stored = window.localStorage.getItem('incident-hub-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'light';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('incident-hub-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <BrowserRouter>
      <AppShell theme={theme} onToggleTheme={toggleTheme}>
        <Routes>
          <Route path="/" element={<ActiveTriagePage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
          <Route path="/status" element={<ServiceStatusPage />} />
          <Route path="/health" element={<SystemHealthPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
