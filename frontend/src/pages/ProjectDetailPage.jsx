import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CheckSquare,
  Edit3,
  GitPullRequest,
  Hash,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/Avatar';

const ACTIVITY_BANDS = [
  'bg-[#111827] text-white',
  'bg-[#1D4ED8] text-white',
  'bg-[#047857] text-white',
  'bg-[#D97706] text-white',
  'bg-[#6D28D9] text-white',
];

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const { isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('stream');

  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState('ACTIVE');
  const [editSelfApproval, setEditSelfApproval] = useState(false);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get(`/projects/${projectId}`);
      setProject(data);
      setEditName(data.name);
      setEditDesc(data.description || '');
      setEditStatus(data.status);
      setEditSelfApproval(data.allowSelfApproval);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load channel details'));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const isLeader = isAdmin || project?.myProjectRole === 'LEADER';

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.put(`/projects/${projectId}`, {
        name: editName,
        description: editDesc,
        status: editStatus,
        allowSelfApproval: editSelfApproval,
      });
      setEditing(false);
      setSuccess('Channel settings updated.');
      await loadProject();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update channel'));
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-stone-500">Loading channel pinboard...</div>;
  }

  if (!project) {
    return <AlertBanner type="error" message={error || 'Project channel not found'} />;
  }

  const m = project.metrics;
  const channelSlug = project.name.toLowerCase().replace(/\s+/g, '-');
  const bars = [
    { label: 'To Do', count: m.todoCount, color: 'bg-stone-500' },
    { label: 'In Progress', count: m.inProgressCount, color: 'bg-[#1D4ED8]' },
    { label: 'In Review', count: m.inReviewCount, color: 'bg-[#D97706]' },
    { label: 'Completed', count: m.completedCount, color: 'bg-[#047857]' },
    { label: 'Blocked', count: m.blockedCount, color: 'bg-[#E60023]' },
  ];

  return (
    <div className="space-y-6">
      {/* Channel Header Card */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E60023] text-white">
                <Hash className="h-4 w-4" />
              </span>
              <h1 className="text-xl font-black text-stone-900 sm:text-2xl">{channelSlug}</h1>
              <StatusBadge value={project.status} />
              {project.myProjectRole && <StatusBadge value={project.myProjectRole} />}
            </div>
            <p className="mt-2 text-sm text-stone-600">{project.description || 'No channel topic set.'}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-500">
              <span>Owner: {project.ownerName}</span>
              <span className="inline-flex items-center gap-1 text-[#047857]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Self-approval: {project.allowSelfApproval ? 'Allowed' : 'Blocked (Default)'}
              </span>
              <div className="flex items-center gap-1.5">
                <div className="flex -space-x-1.5">
                  {project.members.slice(0, 4).map((mem) => (
                    <Avatar key={mem.id} name={mem.name} size="sm" />
                  ))}
                </div>
                <span>{project.members.length} members</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/projects/${projectId}/tasks`}
              className="flex items-center gap-1.5 rounded-full bg-[#EFECE8] px-4 py-2 text-xs font-bold text-stone-800 hover:bg-stone-200"
            >
              <CheckSquare className="h-4 w-4" />
              Task Board ({m.totalTasks})
            </Link>
            <Link
              to={`/projects/${projectId}/members`}
              className="flex items-center gap-1.5 rounded-full bg-[#EFECE8] px-4 py-2 text-xs font-bold text-stone-800 hover:bg-stone-200"
            >
              <Users className="h-4 w-4" />
              Members
            </Link>
            {isLeader && project.status === 'ACTIVE' && (
              <Link
                to={`/projects/${projectId}/tasks/new`}
                className="flex items-center gap-1.5 rounded-full bg-[#E60023] px-4 py-2 text-xs font-bold text-white hover:bg-[#AD081B]"
              >
                <Plus className="h-4 w-4" />
                New Task
              </Link>
            )}
            {isLeader && (
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="flex items-center gap-1.5 rounded-full bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-stone-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Settings
              </button>
            )}
          </div>
        </div>

        {/* Channel View Pills */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
          {[
            { id: 'stream', label: 'Channel Pinboard', icon: Activity },
            { id: 'pulse', label: 'Pulse & Metrics', icon: BarChart3 },
            { id: 'submissions', label: `Submissions (${project.recentSubmissions.length})`, icon: GitPullRequest },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#FAF9F7] text-stone-600 hover:bg-[#EFECE8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      {editing && isLeader && (
        <form onSubmit={handleSave} className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-stone-900">Edit Channel Settings</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600">Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-stone-600">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2 text-sm"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-stone-600">Channel Topic / Description</label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={editSelfApproval}
              onChange={(e) => setEditSelfApproval(e.target.checked)}
            />
            Allow submitters to self-approve submissions
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-full bg-[#EFECE8] px-4 py-2 text-sm font-bold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#E60023] px-5 py-2 text-sm font-bold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      )}

      {activeTab === 'stream' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Pinterest Masonry Activity Pins */}
          <section className="lg:col-span-2">
            <h2 className="mb-4 text-base font-extrabold text-stone-900">Channel Collaboration Stream</h2>
            {project.recentActivity.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-10 text-center text-sm text-stone-500">
                No activity pinned in this channel yet.
              </div>
            ) : (
              <div className="columns-1 gap-4 space-y-4 sm:columns-2">
                {project.recentActivity.map((a, idx) => {
                  const linkTarget =
                    a.relatedEntityType === 'TASK'
                      ? `/tasks/${a.relatedEntityId}`
                      : a.relatedEntityType === 'SUBMISSION'
                        ? `/submissions/${a.relatedEntityId}`
                        : null;
                  return (
                    <article
                      key={a.id}
                      className="break-inside-avoid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm"
                    >
                      <div className={`px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider ${ACTIVITY_BANDS[idx % ACTIVITY_BANDS.length]}`}>
                        {a.actionType.replace(/_/g, ' ')}
                      </div>
                      <div className="p-4">
                        <p className="text-sm font-medium text-stone-800">{a.description}</p>
                        <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={a.actorName} size="sm" />
                            <div>
                              <p className="text-xs font-bold text-stone-900">{a.actorName}</p>
                              <p className="text-[10px] text-stone-400">
                                {new Date(a.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          {linkTarget && (
                            <Link
                              to={linkTarget}
                              className="rounded-full bg-[#EFECE8] px-3 py-1 text-xs font-bold text-stone-800 hover:bg-[#E60023] hover:text-white"
                            >
                              Open
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Channel Quick Pulse Sidebar */}
          <aside className="space-y-4">
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-stone-900">Channel Pulse</h3>
                <span className={`text-xs font-bold ${m.overdueCount > 0 ? 'text-[#E60023]' : 'text-[#047857]'}`}>
                  {m.overdueCount} overdue
                </span>
              </div>
              <div className="space-y-2.5">
                {bars.map((b) => {
                  const pct = m.totalTasks > 0 ? Math.round((b.count / m.totalTasks) * 100) : 0;
                  return (
                    <div key={b.label}>
                      <div className="mb-1 flex justify-between text-xs font-semibold text-stone-600">
                        <span>{b.label}</span>
                        <span>{b.count}</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE8]">
                        <div className={`h-full rounded-full ${b.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-extrabold text-stone-900">Recent Review Pins</h3>
              {project.recentSubmissions.length === 0 ? (
                <p className="text-xs text-stone-500">No code submissions yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {project.recentSubmissions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF9F7] p-3">
                      <div className="min-w-0">
                        <Link
                          to={`/submissions/${s.id}`}
                          className="block truncate text-xs font-bold text-stone-900 hover:text-[#E60023]"
                        >
                          {s.taskTitle} (v{s.versionNumber})
                        </Link>
                        <p className="text-[11px] text-stone-500">{s.submittedByName}</p>
                      </div>
                      <StatusBadge value={s.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {activeTab === 'pulse' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-stone-900">Task Progress ({m.totalTasks} total)</h2>
              <span className={`text-xs font-bold ${m.overdueCount > 0 ? 'text-[#E60023]' : 'text-stone-500'}`}>
                {m.overdueCount} overdue
              </span>
            </div>
            <div className="space-y-3">
              {bars.map((b) => {
                const pct = m.totalTasks > 0 ? Math.round((b.count / m.totalTasks) * 100) : 0;
                return (
                  <div key={b.label}>
                    <div className="mb-1 flex justify-between text-xs font-semibold text-stone-600">
                      <span>{b.label}</span>
                      <span>
                        {b.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFECE8]">
                      <div className={`h-full rounded-full ${b.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-base font-extrabold text-stone-900">Contribution Summary</h2>
            <p className="mb-4 text-xs text-stone-500">
              Recorded platform activity counts (context-free metrics).
            </p>
            <div className="space-y-2.5">
              {m.memberContributions.map((c) => (
                <div key={c.userId} className="flex items-center justify-between rounded-2xl bg-[#FAF9F7] px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Avatar name={c.userName} size="sm" />
                    <span className="font-bold text-stone-800">{c.userName}</span>
                  </div>
                  <span className="font-semibold text-stone-600">
                    {c.tasksCompleted} tasks · {c.reviewsCompleted} reviews
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'submissions' && (
        <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-extrabold text-stone-900">Recent Submissions</h2>
          {project.recentSubmissions.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-500">No submissions recorded yet.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {project.recentSubmissions.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={s.submittedByName} size="sm" />
                    <div>
                      <Link
                        to={`/submissions/${s.id}`}
                        className="text-sm font-bold text-stone-900 hover:text-[#E60023]"
                      >
                        {s.taskTitle} (v{s.versionNumber})
                      </Link>
                      <p className="text-xs text-stone-500">
                        Submitted by {s.submittedByName} · {s.submissionType.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge value={s.status} />
                    <Link
                      to={`/submissions/${s.id}`}
                      className="rounded-full bg-[#111827] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#E60023]"
                    >
                      Open Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
