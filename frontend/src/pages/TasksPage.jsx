import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Columns3, List, Plus, Search } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export function TasksPage() {
  const { projectId } = useParams();
  const { isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [viewMode, setViewMode] = useState('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [dueBefore, setDueBefore] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');

  useEffect(() => {
    if (!projectId) {
      setProject(null);
      return;
    }
    apiClient
      .get(`/projects/${projectId}`)
      .then((res) => setProject(res.data))
      .catch(() => {});
  }, [projectId]);

  const loadTasks = useCallback(
    async (page = 0) => {
      setLoading(true);
      try {
        const params = { page, size: viewMode === 'board' ? 50 : 15, sortBy, sortDir };
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;
        if (priorityFilter) params.priority = priorityFilter;
        if (assigneeFilter) params.assigneeId = assigneeFilter;
        if (dueBefore) params.dueBefore = dueBefore;

        const endpoint = projectId ? `/projects/${projectId}/tasks` : '/tasks';
        const { data } = await apiClient.get(endpoint, { params });
        setTasks(data.items);
        setPageInfo({
          page: data.page,
          totalPages: data.totalPages,
          totalElements: data.totalElements,
        });
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load tasks'));
      } finally {
        setLoading(false);
      }
    },
    [projectId, viewMode, search, statusFilter, priorityFilter, assigneeFilter, dueBefore, sortBy, sortDir]
  );

  useEffect(() => {
    loadTasks(0);
  }, [loadTasks]);

  const isLeader = isAdmin || project?.myProjectRole === 'LEADER';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {projectId && (
            <Link
              to={`/projects/${projectId}`}
              className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to {project?.name || 'Project'}
            </Link>
          )}
          <h1 className="text-2xl font-bold text-slate-900">
            {project ? `${project.name} — Tasks` : 'All Accessible Tasks'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium ${
                viewMode === 'board' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Board
            </button>
          </div>
          {projectId && isLeader && project?.status === 'ACTIVE' && (
            <Link
              to={`/projects/${projectId}/tasks/new`}
              className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" /> Create Task
            </Link>
          )}
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        {project?.members ? (
          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Assignees</option>
            {project.members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="date"
            aria-label="Due before"
            value={dueBefore}
            onChange={(e) => setDueBefore(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        )}
        <select
          aria-label="Sort tasks"
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [sb, sd] = e.target.value.split(':');
            setSortBy(sb);
            setSortDir(sd);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="dueDate:asc">Due date (earliest)</option>
          <option value="priority:desc">Priority</option>
          <option value="title:asc">Title (A-Z)</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          No tasks match the selected filters.
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
          {STATUSES.map((colStatus) => {
            const colTasks = tasks.filter((t) => t.status === colStatus);
            return (
              <div key={colStatus} className="rounded-xl border border-slate-200 bg-slate-100/70 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    {colStatus.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <Link
                      key={t.id}
                      to={`/tasks/${t.id}`}
                      className="block rounded-lg border border-slate-200 bg-white p-3 shadow-sm hover:border-brand-300"
                    >
                      <p className="text-sm font-medium text-slate-900">{t.title}</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                        <StatusBadge value={t.priority} />
                        <span className="text-xs text-slate-500">{t.assigneeName || 'Unassigned'}</span>
                      </div>
                      {t.dueDate && <p className="mt-1.5 text-[11px] text-slate-400">Due {t.dueDate}</p>}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Task</th>
                {!projectId && <th className="px-5 py-3">Project</th>}
                <th className="px-5 py-3">Assignee</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Due Date</th>
                <th className="px-5 py-3 text-right">Submissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3">
                    <Link to={`/tasks/${t.id}`} className="font-medium text-slate-900 hover:text-brand-600">
                      {t.title}
                    </Link>
                  </td>
                  {!projectId && (
                    <td className="px-5 py-3 text-xs text-slate-600">
                      <Link to={`/projects/${t.projectId}`} className="hover:underline">
                        {t.projectName}
                      </Link>
                    </td>
                  )}
                  <td className="px-5 py-3 text-xs text-slate-600">{t.assigneeName || 'Unassigned'}</td>
                  <td className="px-5 py-3">
                    <StatusBadge value={t.priority} />
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge value={t.status} />
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">{t.dueDate || '—'}</td>
                  <td className="px-5 py-3 text-right text-xs text-slate-600">{t.submissionCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'list' && pageInfo.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">{pageInfo.totalElements} total tasks</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pageInfo.page === 0}
              onClick={() => loadTasks(pageInfo.page - 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pageInfo.page + 1 >= pageInfo.totalPages}
              onClick={() => loadTasks(pageInfo.page + 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
