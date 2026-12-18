import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ShieldWarning,
  Broadcast,
  Heartbeat,
  SidebarSimple,
  List,
  X,
  Sun,
  Moon,
  HardDrives,
} from '@phosphor-icons/react';

export type ThemeMode = 'light' | 'dark';

interface NavGroup {
  label: string;
  items: {
    to: string;
    label: string;
    Icon: typeof ShieldWarning;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { to: '/', label: 'Active Triage', Icon: ShieldWarning },
      { to: '/status', label: 'Service Status', Icon: Broadcast },
    ],
  },
  {
    label: 'Diagnostics',
    items: [{ to: '/health', label: 'System Health', Icon: Heartbeat }],
  },
];

interface AppShellProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  children: ReactNode;
}

export function AppShell({ theme, onToggleTheme, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    mobileCloseBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const closeMobile = () => {
    setMobileOpen(false);
    mobileMenuBtnRef.current?.focus();
  };

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <div className="flex flex-col gap-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!isCollapsed && (
            <p
              className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-rail-muted)' }}
            >
              {group.label}
            </p>
          )}
          <ul className="flex flex-col gap-1" role="list">
            {group.items.map(({ to, label, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  onClick={onNavigate}
                  aria-label={label}
                  title={isCollapsed ? label : undefined}
                  className={({ isActive }) =>
                    [
                      'group flex items-center gap-3 rounded-[6px] px-3 py-2.5 text-sm transition-colors duration-150',
                      isCollapsed ? 'justify-center px-2' : '',
                      isActive ? 'font-semibold' : 'font-medium',
                    ].join(' ')
                  }
                  style={({ isActive }) => ({
                    backgroundColor: isActive ? 'var(--bg-rail-active)' : 'transparent',
                    color: isActive ? 'var(--text-rail)' : 'var(--text-rail-muted)',
                  })}
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={18}
                        weight={isActive ? 'fill' : 'regular'}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      {!isCollapsed && <span className="truncate">{label}</span>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 rounded-[6px] px-4 py-2 text-sm font-semibold"
        style={{
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--text-on-accent)',
        }}
      >
        Skip to main content
      </a>

      {/* Desktop Left Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:flex-col md:justify-between shrink-0 transition-[width] duration-150 border-r"
        style={{
          width: collapsed ? '68px' : '240px',
          backgroundColor: 'var(--bg-rail)',
          color: 'var(--text-rail)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="p-3 flex flex-col gap-6">
          {collapsed ? (
            <div className="flex items-center justify-center py-1">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-expanded={false}
                aria-label="Expand navigation rail"
                title="Expand navigation rail"
                className="group relative inline-flex h-9 w-9 items-center justify-center rounded-[6px] transition-colors duration-150 hover:bg-white/10"
              >
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] transition-opacity duration-150 opacity-100 group-hover:opacity-0 group-focus-visible:opacity-0"
                  style={{
                    backgroundColor: 'var(--bg-rail-active)',
                    color: 'var(--text-rail)',
                  }}
                >
                  <HardDrives size={18} weight="regular" aria-hidden="true" />
                </span>
                <span
                  className="absolute inset-0 flex items-center justify-center transition-opacity duration-150 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                  style={{ color: 'var(--text-rail)' }}
                >
                  <SidebarSimple size={18} weight="regular" aria-hidden="true" />
                </span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 px-1 py-1.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px]"
                  style={{
                    backgroundColor: 'var(--bg-rail-active)',
                    color: 'var(--text-rail)',
                  }}
                >
                  <HardDrives size={18} weight="regular" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold tracking-tight truncate">
                  Incident Hub
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-expanded={true}
                aria-label="Collapse navigation rail"
                title="Collapse navigation rail"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] transition-colors duration-150 hover:bg-white/10"
                style={{ color: 'var(--text-rail-muted)' }}
              >
                <SidebarSimple size={18} weight="regular" aria-hidden="true" />
              </button>
            </div>
          )}

          <nav aria-label="Main routes">{renderNavLinks(collapsed)}</nav>
        </div>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
            title={theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
            className={[
              'w-full flex items-center gap-3 rounded-[6px] px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-white/10',
              collapsed ? 'justify-center px-2' : '',
            ].join(' ')}
            style={{ color: 'var(--text-rail)' }}
          >
            {theme === 'dark' ? (
              <Sun size={18} weight="regular" aria-hidden="true" className="shrink-0" />
            ) : (
              <Moon size={18} weight="regular" aria-hidden="true" className="shrink-0" />
            )}
            {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header
        className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b"
        style={{
          backgroundColor: 'var(--bg-rail)',
          color: 'var(--text-rail)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <button
            ref={mobileMenuBtnRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-sheet"
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] hover:bg-white/10"
            style={{ color: 'var(--text-rail)' }}
          >
            <List size={20} weight="regular" aria-hidden="true" />
          </button>
          <span className="text-sm font-bold tracking-tight">Incident Hub</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
          className="inline-flex h-10 items-center gap-1.5 rounded-[6px] px-3 text-xs font-medium hover:bg-white/10"
          style={{ color: 'var(--text-rail)' }}
        >
          {theme === 'dark' ? (
            <Sun size={16} weight="regular" aria-hidden="true" />
          ) : (
            <Moon size={16} weight="regular" aria-hidden="true" />
          )}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </header>

      {/* Mobile Slide-Over Sheet */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex" role="dialog" aria-modal="true" aria-label="Navigation menu" id="mobile-nav-sheet">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <div
            className="relative z-50 w-72 max-w-[85vw] flex flex-col justify-between p-4"
            style={{
              backgroundColor: 'var(--bg-rail)',
              color: 'var(--text-rail)',
              boxShadow: 'var(--shadow-drawer)',
            }}
          >
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Incident Hub</span>
                <button
                  ref={mobileCloseBtnRef}
                  type="button"
                  onClick={closeMobile}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] hover:bg-white/10"
                  style={{ color: 'var(--text-rail)' }}
                >
                  <X size={20} weight="regular" aria-hidden="true" />
                </button>
              </div>
              <nav aria-label="Mobile routes">{renderNavLinks(false, closeMobile)}</nav>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Surface */}
      <main id="main-content" className="flex-1 min-w-0">
        <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
