import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, GitPullRequest, Trash2 } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED'];

export function TaskDetailPage() {
  const { taskId } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: taskData } = await apiClient.get(`/tasks/${taskId}`);
      setTask(taskData);
      const [projRes, subRes] = await Promise.all([
        apiClient.get(`/projects/${taskData.projectId}`),
        apiClient.get(`/tasks/${taskId}/submissions`, { params: { size: 50 } }),
      ]);
      setProject(projRes.data);
      setSubmissions(subRes.data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load task details'));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (newStatus) => {
    setError('');
    setSuccess('');
    try {
      const { data } = await apiClient.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setTask(data);
      setSuccess(`Status updated to ${newStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task and its submissions?')) return;
    try {
      await apiClient.delete(`/tasks/${taskId}`);
      navigate(`/projects/${task.projectId}/tasks`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete task'));
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading task...</div>;
  }

  if (!task) {
    return <AlertBanner type="error" message={error || 'Task not found'} />;
  }

  const isLeader = isAdmin || project?.myProjectRole === 'LEADER';
  const isAssignee = task.assigneeId === user?.id;
  const canUpdateStatus = isLeader || isAssignee;
  const canSubmitCode =
    project?.status === 'ACTIVE' &&
    (isLeader || isAssignee || (!task.assigneeId && project?.myProjectRole === 'DEVELOPER'));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to={`/projects/${task.projectId}/tasks`}
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {task.projectName} Tasks
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{task.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge value={task.status} />
            <StatusBadge value={task.priority} />
            {task.dueDate && <span className="text-xs text-slate-500">Due {task.dueDate}</span>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {canSubmitCode && (
            <Link
              to={`/tasks/${task.id}/submit`}
              className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <GitPullRequest className="h-4 w-4" /> Submit Code
            </Link>
          )}
          {isLeader && project?.status === 'ACTIVE' && (
            <>
              <Link
                to={`/tasks/${task.id}/edit`}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-4 w-4" /> Edit
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </>
          )}
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Description</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-700">
              {task.description || 'No description provided.'}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Code Submissions History ({submissions.length})
              </h2>
              {canSubmitCode && (
                <Link
                  to={`/tasks/${task.id}/submit`}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  + New Version
                </Link>
              )}
            </div>
            {submissions.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">No code or PR links submitted yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {submissions.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link
                        to={`/submissions/${s.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-brand-600"
                      >
                        Submission v{s.versionNumber} · {s.submissionType.replace(/_/g, ' ')}
                      </Link>
                      <p className="text-xs text-slate-500">
                        Submitted by {s.submittedByName} on {new Date(s.createdAt).toLocaleString()}
                      </p>
                      {s.description && <p className="mt-1 text-xs text-slate-600">{s.description}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={s.status} />
                      <Link
                        to={`/submissions/${s.id}`}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Open Review
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Task Details</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Assignee</dt>
              <dd className="font-medium text-slate-900">{task.assigneeName || 'Unassigned'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Designated Reviewer</dt>
              <dd className="font-medium text-slate-900">{task.reviewerName || 'Any Project Reviewer'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Created By</dt>
              <dd className="font-medium text-slate-900">{task.createdByName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Status</dt>
              <dd className="mt-1">
                {canUpdateStatus && project?.status === 'ACTIVE' ? (
                  <select
                    aria-label="Update task status"
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                ) : (
                  <StatusBadge value={task.status} />
                )}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
