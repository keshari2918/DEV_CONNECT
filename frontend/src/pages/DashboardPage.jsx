import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckSquare, GitPullRequest, Hash, Plus, Users } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/Avatar';

const STATUS_OPTIONS = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED'];
const CHANNEL_BANDS = [
  'bg-[#E60023] text-white',
  'bg-[#111827] text-white',
  'bg-[#1D4ED8] text-white',
  'bg-[#047857] text-white',
  'bg-[#D97706] text-white',
  'bg-[#6D28D9] text-white',
];

export function DashboardPage() {
  const { user, canCreateProject } = useAuth();
  const [data, setData] = useState(null);
  const [pinFilter, setPinFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiClient.get('/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load workspace pinboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickTaskStatus = async (taskId, nextStatus) => {
    setError('');
    try {
      await apiClient.patch(`/tasks/${taskId}/status`, { status: nextStatus });
      await loadDashboard();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update task status'));
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-stone-500">Loading your pinboard...</div>;
  }

  const showChannels = pinFilter === 'ALL' || pinFilter === 'CHANNELS';
  const showTasks = pinFilter === 'ALL' || pinFilter === 'TASKS';
  const showReviews = pinFilter === 'ALL' || pinFilter === 'REVIEWS';

  return (
    <div className="space-y-6">
      {/* Solid Ink Header Card */}
      <div className="rounded-3xl bg-[#111827] p-6 text-white sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={user?.name} size="lg" />
            <div>
              <span className="inline-block rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-stone-200">
                {user?.platformRole?.replace(/_/g, ' ')}
              </span>
              <h1 className="mt-1.5 text-2xl font-black tracking-tight">
                {user?.name}&apos;s Collaboration Pinboard
              </h1>
              <p className="mt-0.5 text-sm text-stone-300">
                Your #channels, focus tasks, and review threads pinned in one place.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/reviews"
              className="rounded-full bg-white px-4 py-2 text-xs font-bold text-stone-900 transition hover:bg-stone-100"
            >
              Review Queue
            </Link>
            {canCreateProject && (
              <Link
                to="/projects?new=1"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E60023] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#AD081B]"
              >
                <Plus className="h-4 w-4" /> New Channel
              </Link>
            )}
          </div>
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {data && (
        <>
          {/* Solid Accent KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Project Channels" value={data.accessibleProjectCount} icon={Hash} to="/projects" badgeBg="bg-[#E60023] text-white" />
            <StatCard title="Assigned Tasks" value={data.assignedTaskCount} icon={CheckSquare} to="/tasks" badgeBg="bg-[#1D4ED8] text-white" />
            <StatCard title="Pending Reviews" value={data.pendingReviewCount} icon={GitPullRequest} to="/reviews" badgeBg="bg-[#D97706] text-white" />
            <StatCard title="Unread Alerts" value={data.unreadNotificationCount} icon={Bell} to="/notifications" badgeBg="bg-[#047857] text-white" />
          </div>

          {/* Pinterest Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Pins' },
              { id: 'CHANNELS', label: `# Channels (${data.projects.length})` },
              { id: 'TASKS', label: `Tasks (${data.assignedTasks.length})` },
              { id: 'REVIEWS', label: `Pending Reviews (${data.pendingReviews.length})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setPinFilter(pill.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  pinFilter === pill.id
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#EFECE8] text-stone-700 hover:bg-stone-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Masonry Pinboard */}
          <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
            {showChannels &&
              data.projects.map((p, idx) => (
                <article
                  key={`ch-${p.id}`}
                  className="break-inside-avoid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className={`flex items-center justify-between px-5 py-3 ${CHANNEL_BANDS[idx % CHANNEL_BANDS.length]}`}>
                    <span className="flex items-center gap-1.5 truncate text-xs font-extrabold uppercase tracking-wide">
                      <Hash className="h-3.5 w-3.5" />
                      {p.name.toLowerCase().replace(/\s+/g, '-')}
                    </span>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                      {p.status}
                    </span>
                  </div>
                  <div className="p-5">
                    <Link to={`/projects/${p.id}`} className="text-base font-extrabold text-stone-900 hover:text-[#E60023]">
                      {p.name}
                    </Link>
                    <p className="mt-1.5 text-sm text-stone-600">
                      {p.description || 'Collaborative channel workspace for tasks and code reviews.'}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs font-semibold text-stone-500">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" /> {p.memberCount} members
                      </span>
                      <span>{p.taskCount} tasks</span>
                      {p.myProjectRole && <StatusBadge value={p.myProjectRole} />}
                    </div>
                  </div>
                </article>
              ))}

            {showTasks &&
              data.assignedTasks.map((t) => (
                <article
                  key={`task-${t.id}`}
                  className="break-inside-avoid overflow-hidden rounded-3xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EFECE8] px-3 py-1 text-[11px] font-bold text-stone-700">
                      TASK · #{t.projectName.toLowerCase().replace(/\s+/g, '-')}
                    </span>
                    <StatusBadge value={t.priority} />
                  </div>
                  <Link
                    to={`/tasks/${t.id}`}
                    className="mt-3 block text-base font-extrabold text-stone-900 hover:text-[#E60023]"
                  >
                    {t.title}
                  </Link>
                  {t.description && <p className="mt-1.5 line-clamp-3 text-sm text-stone-600">{t.description}</p>}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                    <span className="text-xs font-medium text-stone-500">
                      {t.dueDate ? `Due ${t.dueDate}` : 'No due date'}
                    </span>
                    <select
                      aria-label={`Quick status for ${t.title}`}
                      value={t.status}
                      onChange={(e) => handleQuickTaskStatus(t.id, e.target.value)}
                      className="rounded-full border border-stone-200 bg-[#FAF9F7] px-3 py-1 text-xs font-bold text-stone-800"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))}

            {showReviews &&
              data.pendingReviews.map((s) => (
                <article
                  key={`rev-${s.id}`}
                  className="break-inside-avoid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center justify-between bg-[#D97706] px-5 py-2.5 text-white">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">
                      Awaiting Review · v{s.versionNumber}
                    </span>
                    <span className="text-[11px] font-bold">{s.submissionType.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="p-5">
                    <Link
                      to={`/submissions/${s.id}`}
                      className="text-base font-extrabold text-stone-900 hover:text-[#E60023]"
                    >
                      {s.taskTitle}
                    </Link>
                    <p className="mt-1 text-xs font-medium text-stone-500">
                      #{s.projectName.toLowerCase().replace(/\s+/g, '-')}
                    </p>
                    {s.description && <p className="mt-2 text-sm text-stone-600">{s.description}</p>}
                    <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={s.submittedByName} size="sm" />
                        <span className="text-xs font-bold text-stone-700">{s.submittedByName}</span>
                      </div>
                      <Link
                        to={`/submissions/${s.id}`}
                        className="rounded-full bg-[#111827] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#E60023]"
                      >
                        Review
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
          </div>

          {data.projects.length === 0 && data.assignedTasks.length === 0 && data.pendingReviews.length === 0 && (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-12 text-center text-sm text-stone-500">
              Your pinboard is empty. Join a project channel or create one to get started!
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, to, badgeBg }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-stone-500">{title}</p>
        <p className="mt-1 text-2xl font-black text-stone-900">{value}</p>
      </div>
      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${badgeBg}`}>
        <Icon className="h-5 w-5" />
      </div>
    </Link>
  );
}
