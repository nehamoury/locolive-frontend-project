import { useState } from 'react';
import type { FormEvent } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAdminMe } from '../../hooks/useAdmin';
import {
  LayoutDashboard,
  Users,
  Film,
  Flag,
  Settings,
  Activity,
  Shield,
  MessageSquare,
  Footprints,
  Bell,
  Menu,
  X,
  Search,
  ChevronDown,
  Sparkles,
  KeyRound,
  Megaphone,
  Home,
} from 'lucide-react';

const dashboardSubItems = [
  { to: '/admin', label: 'Overview', end: true, permission: 'analytics.view' },
  { to: '/admin/analytics', label: 'Analytics', permission: 'analytics.view' },
  { to: '/admin/live-map', label: 'Live Map', permission: 'users.view' },
  { to: '/admin/crossings', label: 'Crossings', permission: 'users.view' },
];

const mainNavItems = [
  { to: '/admin/users', icon: Users, label: 'Users', permission: 'users.view' },
  { to: '/admin/content', icon: Film, label: 'Content', permission: 'content.view' },
  { to: '/admin/ads', icon: Megaphone, label: 'Ads', permission: 'ads.view' },
  { to: '/admin/advertisers', icon: Users, label: 'Advertisers', permission: 'ads.view' },
  { to: '/admin/reports', icon: Flag, label: 'Reports', permission: 'reports.view' },
  { to: '/admin/comments', icon: MessageSquare, label: 'Comments', permission: 'content.view' },
  { to: '/admin/notifications', icon: Bell, label: 'Notifications', permission: 'notifications.view' },
  { to: '/admin/admins', icon: Shield, label: 'Admins', permission: 'admins.view' },
  { to: '/admin/roles', icon: KeyRound, label: 'Roles', permission: 'admins.view' },
];

const bottomItems = [
  { to: '/admin/logs', icon: Activity, label: 'Logs', permission: 'logs.view' },
  { to: '/admin/system', icon: Settings, label: 'System', permission: 'system.view' },
];

export function AdminSidebar() {
  const [open, setOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const navigate = useNavigate();
  const { data: identity } = useAdminMe();

  const close = () => setOpen(false);

  // Navigation filter only. The API enforces the same permissions, so a role
  // without an item can still not reach its data by typing the URL.
  const can = (permission: string) => {
    if (!identity) return true; // still loading — avoid an empty sidebar flash
    return identity.is_super_admin || identity.permissions.includes(permission);
  };

  const visibleDashboardItems = dashboardSubItems.filter((item) => can(item.permission));
  const visibleMainItems = mainNavItems.filter((item) => can(item.permission));
  const visibleBottomItems = bottomItems.filter((item) => can(item.permission));

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const query = sidebarSearch.trim();
    navigate(query ? `/admin/users?q=${encodeURIComponent(query)}` : '/admin/users');
    close();
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-[var(--admin-elevated)] text-[var(--admin-text)]'
        : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-card)]'
    }`;

  const subLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center px-3 py-2 pl-9 rounded-md text-[13px] font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-[var(--admin-elevated)] text-[var(--admin-text)] border-l-2 border-[#CB3CFF]'
        : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-card)]'
    }`;

  return (
    <>
      {/* Mobile trigger */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed top-2.5 left-4 z-40 w-9 h-9 flex items-center justify-center bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg"
        aria-label="Open admin menu"
      >
        <Menu className="w-5 h-5 text-[var(--admin-muted)]" />
      </button>

      {/* Mobile backdrop */}
      {open && (
        <div
          onClick={close}
          className="lg:hidden fixed inset-0 bg-black/60 z-40"
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-60 h-screen bg-[var(--admin-bg)] border-r border-[var(--admin-border)] flex flex-col fixed left-0 top-0 z-50 transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center shadow-[0_0_14px_rgba(203,60,255,0.4)]">
              <Sparkles className="w-4 h-4 text-[var(--admin-text)]" />
            </div>
            <span className="text-[16px] font-semibold text-[var(--admin-text)] tracking-tight">Locolive X</span>
          </div>
          <button
            onClick={close}
            className="lg:hidden p-1.5 rounded-md text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-card)]"
            aria-label="Close admin menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search input */}
        <div className="px-4 mb-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search for..."
              className="w-full bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md pl-8 pr-3 py-2 text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF] transition-colors"
            />
          </form>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto no-scrollbar">
          {/* Collapsible Dashboard Section */}
          <div>
            <button
              type="button"
              onClick={() => setDashboardOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-md text-[13px] font-medium text-[var(--admin-text)] hover:bg-[var(--admin-card)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4 text-[#CB3CFF]" />
                <span>Dashboard</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform duration-150 ${
                  dashboardOpen ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            {dashboardOpen && visibleDashboardItems.length > 0 && (
              <div className="mt-1 space-y-0.5">
                {visibleDashboardItems.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.end} onClick={close} className={subLinkClass}>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            )}
          </div>

          <div className="pt-1 space-y-0.5">
            {visibleMainItems.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={close} className={linkClass}>
                <item.icon className="w-4 h-4 shrink-0 opacity-80" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>

          <div className="my-3 border-t border-[var(--admin-border)]" />

          <div className="space-y-0.5">
            {visibleBottomItems.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={close} className={linkClass}>
                <item.icon className="w-4 h-4 shrink-0 opacity-80" />
                <span>{item.label}</span>
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                close();
                navigate('/dashboard/home');
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-card)] transition-colors duration-150"
            >
              <Home className="w-4 h-4 shrink-0 text-[#CB3CFF]" />
              <span>User Dashboard</span>
            </button>
          </div>
        </nav>

        {/* Bottom Status */}
        <div className="p-4 border-t border-[var(--admin-border)]">
          <div className="flex items-center justify-between text-[11px] text-[var(--admin-muted)]">
            <span className="flex items-center gap-1.5">
              <Footprints className="w-3.5 h-3.5 text-[#CB3CFF]" />
              <span>Admin v1.0</span>
            </span>
            <div className="flex items-center gap-1.5 text-[#14CA74]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#14CA74] animate-pulse" />
              <span>Online</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default AdminSidebar;
