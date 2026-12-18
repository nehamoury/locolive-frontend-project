import { useState, useRef, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Search, Bell, ChevronDown, LogOut, Sun, Moon, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useAdminSystemMonitor } from '../../hooks/useAdmin';
import { useTheme } from '../../context/ThemeContext';

export function AdminHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: monitor } = useAdminSystemMonitor();
  const { theme, toggleTheme } = useTheme();
  const servicesHealthy = monitor?.dbStatus === 'ok' && monitor?.redisStatus === 'ok';
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? `/admin/users?q=${encodeURIComponent(query)}` : '/admin/users');
  };

  return (
    <header className="h-14 bg-[var(--admin-bg)] border-b border-[var(--admin-border)] flex items-center justify-between pl-16 pr-4 lg:px-6 gap-3">
      {/* Quick Search */}
      <form onSubmit={handleSearch} className="flex-1 max-w-xs hidden sm:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--admin-muted)]" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-md text-xs text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF] transition-colors"
          />
        </div>
      </form>

      {/* Right side */}
      <div className="flex items-center gap-3 ml-auto">
        <button
          onClick={() => navigate('/dashboard/home')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[#CB3CFF] rounded-md text-xs font-medium text-[var(--admin-text)] transition-colors"
          title="Open User Dashboard"
        >
          <Home className="w-3.5 h-3.5 text-[#CB3CFF]" />
          <span className="hidden sm:inline">User Dashboard</span>
        </button>

        {/* System Status */}
        <div
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium ${
            servicesHealthy
              ? 'bg-[#14CA74]/10 border-[#14CA74]/25 text-[#14CA74]'
              : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              servicesHealthy ? 'bg-[#14CA74]' : 'bg-amber-400'
            } ${monitor ? 'animate-pulse' : ''}`}
          />
          <span>
            {!monitor ? 'Checking...' : servicesHealthy ? 'System Healthy' : 'System Degraded'}
          </span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-md transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[var(--admin-muted)]" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--admin-muted)]" />
          )}
        </button>

        {/* Notifications */}
        <button
          onClick={() => navigate('/admin/notifications')}
          className="p-2 bg-[var(--admin-card)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-md transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4 text-[var(--admin-muted)]" />
        </button>

        {/* Admin Profile + Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-2.5 pl-3 border-l border-[var(--admin-border)] hover:opacity-90 transition-opacity"
          >
            <span className="sr-only">Admin menu</span>
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#CB3CFF] to-[#00C2FF] flex items-center justify-center overflow-hidden">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-semibold text-[var(--admin-text)]">
                  {user?.full_name?.[0] || 'A'}
                </span>
              )}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-medium text-[var(--admin-text)] leading-tight">{user?.full_name || 'Admin'}</p>
              <p className="text-[10px] text-[var(--admin-muted)] leading-tight">{user?.role || 'admin'}</p>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform ${
                showDropdown ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showDropdown && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-lg shadow-xl py-1 z-50">
              <div className="px-3 py-2 border-b border-[var(--admin-border)]">
                <p className="text-xs font-semibold text-[var(--admin-text)]">{user?.full_name}</p>
                <p className="text-[11px] text-[var(--admin-muted)]">@{user?.username}</p>
              </div>
              <button
                onClick={() => {
                  setShowDropdown(false);
                  navigate('/dashboard/home');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[var(--admin-text)] hover:bg-[var(--admin-elevated)] transition-colors"
              >
                <Home className="w-3.5 h-3.5 text-[#CB3CFF]" />
                User Dashboard
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#FF5A65] hover:bg-[#FF5A65]/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout (Switch Account)
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
