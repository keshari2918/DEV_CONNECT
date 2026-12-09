import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckSquare,
  GitPullRequest,
  Hash,
  LayoutDashboard,
  Plus,
  Search,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function CommandPalette({ open, onClose, projects = [] }) {
  const navigate = useNavigate();
  const { isAdmin, canCreateProject } = useAuth();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const actions = useMemo(() => {
    const base = [
      { id: 'nav-dashboard', label: 'Go to Home Pinboard', hint: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { id: 'nav-projects', label: 'Browse Channel Boards', hint: 'Projects', to: '/projects', icon: Hash },
      { id: 'nav-tasks', label: 'All Accessible Tasks', hint: 'Tasks', to: '/tasks', icon: CheckSquare },
      { id: 'nav-reviews', label: 'Open Review Queue', hint: 'Code Reviews', to: '/reviews', icon: GitPullRequest },
      { id: 'nav-notif', label: 'View Inbox & Notifications', hint: 'Alerts', to: '/notifications', icon: Bell },
      { id: 'nav-profile', label: 'Edit Profile Settings', hint: 'Account', to: '/profile', icon: User },
    ];
    if (canCreateProject) {
      base.push({
        id: 'act-new-proj',
        label: 'Create New Project Channel',
        hint: 'Action',
        to: '/projects?new=1',
        icon: Plus,
      });
    }
    if (isAdmin) {
      base.push({
        id: 'nav-admin',
        label: 'Platform Overview (Admin)',
        hint: 'Admin',
        to: '/admin',
        icon: Shield,
      });
    }
    const channelItems = projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `# ${p.name.toLowerCase().replace(/\s+/g, '-')}`,
      hint: `${p.taskCount} tasks · ${p.status}`,
      to: `/projects/${p.id}`,
      icon: Hash,
    }));
    return [...channelItems, ...base];
  }, [projects, isAdmin, canCreateProject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 10);
    return actions.filter(
      (item) => item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    );
  }, [actions, query]);

  if (!open) return null;

  const handleSelect = (to) => {
    onClose();
    navigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-stone-950/50 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-stone-200 px-5 py-3.5">
          <Search className="h-4 w-4 text-[#E60023]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered[0]) handleSelect(filtered[0].to);
            }}
            placeholder="Jump to #channel, tasks, reviews, or actions..."
            className="flex-1 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-full p-1 text-stone-400 hover:bg-[#EFECE8] hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-500">No matching channels or actions.</p>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.to)}
                  className="flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm transition hover:bg-[#FFE4E6]/60"
                >
                  <span className="flex items-center gap-3 font-bold text-stone-800">
                    <Icon className="h-4 w-4 text-[#E60023]" />
                    {item.label}
                  </span>
                  <span className="rounded-full bg-[#FAF9F7] px-2.5 py-0.5 text-xs font-semibold text-stone-500">
                    {item.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-stone-100 bg-[#FAF9F7] px-5 py-2.5 text-[11px] font-semibold text-stone-500">
          <span>Enter to open top match</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
