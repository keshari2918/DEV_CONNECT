import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckSquare,
  Code2,
  FolderKanban,
  GitPullRequest,
  Hash,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import { Avatar } from './Avatar';
import { CommandPalette } from './CommandPalette';

const CHANNEL_DOTS = [
  'bg-[#E60023]',
  'bg-[#1D4ED8]',
  'bg-[#047857]',
  'bg-[#D97706]',
  'bg-[#6D28D9]',
  'bg-[#111827]',
];

export function Layout() {
  const { user, isAdmin, canCreateProject, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [channels, setChannels] = useState([]);

  const refreshSidebarData = useCallback(async () => {
    try {
      const [notifRes, projRes] = await Promise.all([
        apiClient.get('/notifications', { params: { size: 1 } }),
        apiClient.get('/projects', { params: { size: 20 } }),
      ]);
      setUnreadCount(notifRes.data.unreadCount || 0);
      setChannels(projRes.data.items || []);
    } catch {
      // Ignore transient polling failures
    }
  }, []);

  useEffect(() => {
    refreshSidebarData();
    const timer = setInterval(refreshSidebarData, 25000);
    return () => clearInterval(timer);
  }, [refreshSidebarData, location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Home Pinboard', icon: LayoutDashboard },
    { to: '/projects', label: 'Channel Boards', icon: FolderKanban },
    { to: '/tasks', label: 'Tasks', icon: CheckSquare },
    { to: '/reviews', label: 'Review Queue', icon: GitPullRequest },
    { to: '/notifications', label: 'Inbox', icon: Bell, badge: unreadCount },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const adminItems = isAdmin
    ? [
        { to: '/admin', label: 'Platform Overview', icon: Shield },
        { to: '/admin/users', label: 'User Management', icon: User },
      ]
    : [];

  const renderSidebarContent = (onNavigate) => (
    <div className="flex h-full flex-col border-r border-stone-200 bg-white text-stone-800">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-stone-200 px-4">
        <Link to="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E60023] text-white">
            <Code2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-black tracking-tight text-stone-900">DevConnect</p>
            <p className="text-[11px] font-semibold text-[#047857]">● Active Workspace</p>
          </div>
        </Link>
        <Link
          to="/"
          title="Public Pinboard Landing"
          className="rounded-full bg-[#EFECE8] p-2 text-stone-700 transition hover:bg-stone-200"
        >
          <Sparkles className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Navigation + #Project Channels */}
      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <nav className="space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-full px-3.5 py-2.5 text-sm font-bold transition ${
                    isActive
                      ? 'bg-[#111827] text-white'
                      : 'text-stone-700 hover:bg-[#EFECE8] hover:text-stone-900'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="rounded-full bg-[#E60023] px-2 py-0.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* # Project Channels */}
        <div>
          <div className="mb-2 flex items-center justify-between px-3">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400">
              # Project Channels
            </span>
            {canCreateProject && (
              <Link
                to="/projects?new=1"
                onClick={onNavigate}
                title="Create new project channel"
                className="rounded-full bg-[#EFECE8] p-1 text-stone-700 transition hover:bg-[#E60023] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          {channels.length === 0 ? (
            <p className="px-3 py-2 text-xs text-stone-400">No project channels yet</p>
          ) : (
            <ul className="space-y-1">
              {channels.map((ch, idx) => {
                const slug = ch.name.toLowerCase().replace(/\s+/g, '-');
                const dotColor = CHANNEL_DOTS[idx % CHANNEL_DOTS.length];
                return (
                  <li key={ch.id}>
                    <NavLink
                      to={`/projects/${ch.id}`}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex items-center justify-between rounded-full px-3.5 py-2 text-sm transition ${
                          isActive
                            ? 'bg-[#FFE4E6] font-extrabold text-[#AD081B]'
                            : 'font-semibold text-stone-700 hover:bg-[#EFECE8]'
                        }`
                      }
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Hash className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                        <span className="truncate">{slug}</span>
                      </span>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {adminItems.length > 0 && (
          <div>
            <p className="mb-2 px-3 text-[11px] font-extrabold uppercase tracking-wider text-stone-400">
              Administration
            </p>
            <div className="space-y-1">
              {adminItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-bold transition ${
                        isActive
                          ? 'bg-[#6D28D9] text-white'
                          : 'text-stone-700 hover:bg-[#EFECE8]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* User Presence Footer */}
      <div className="border-t border-stone-200 p-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF9F7] p-2.5">
          <Link to="/profile" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
            <Avatar name={user?.name} size="md" showStatus />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-stone-900">{user?.name}</p>
              <p className="truncate text-[11px] font-medium text-stone-500">
                {user?.platformRole?.replace(/_/g, ' ')}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="rounded-full p-2 text-stone-500 transition hover:bg-[#FFE4E6] hover:text-[#E60023]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF9F7]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{renderSidebarContent()}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50 w-72 shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Pinterest-style Pill Search Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-full p-2 text-stone-600 hover:bg-[#EFECE8] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex w-full max-w-xl items-center justify-between rounded-full bg-[#EFECE8] px-4 py-2.5 text-xs font-medium text-stone-600 transition hover:bg-stone-200"
            >
              <span className="flex items-center gap-2.5">
                <Search className="h-4 w-4 text-stone-500" />
                <span>Search #channels, tasks, reviews, or jump anywhere...</span>
              </span>
              <kbd className="hidden rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-stone-500 sm:inline-block">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/notifications"
              className="relative inline-flex items-center gap-1.5 rounded-full bg-[#EFECE8] px-3.5 py-2 text-xs font-bold text-stone-800 transition hover:bg-stone-200"
            >
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Inbox</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#E60023] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              to="/reviews"
              className="hidden items-center gap-1.5 rounded-full bg-[#E60023] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#AD081B] sm:inline-flex"
            >
              <GitPullRequest className="h-3.5 w-3.5" />
              Review Queue
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        projects={channels}
      />
    </div>
  );
}
