import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

export function TaskFormPage() {
  const { projectId, taskId } = useParams();
  const isEdit = Boolean(taskId);
  const navigate = useNavigate();

  const [resolvedProjectId, setResolvedProjectId] = useState(projectId || '');
  const [members, setMembers] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [status, setStatus] = useState('TODO');
  const [assigneeId, setAssigneeId] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        let pId = projectId;
        if (isEdit) {
          const { data: task } = await apiClient.get(`/tasks/${taskId}`);
          pId = String(task.projectId);
          setResolvedProjectId(pId);
          setTitle(task.title);
          setDescription(task.description || '');
          setPriority(task.priority);
          setStatus(task.status);
          setAssigneeId(task.assigneeId ? String(task.assigneeId) : '');
          setReviewerId(task.reviewerId ? String(task.reviewerId) : '');
          setDueDate(task.dueDate || '');
        }
        const { data: memData } = await apiClient.get(`/projects/${pId}/members`);
        setMembers(memData);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load form data'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isEdit, projectId, taskId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        priority,
        assigneeId: assigneeId ? Number(assigneeId) : null,
        reviewerId: reviewerId ? Number(reviewerId) : null,
        dueDate: dueDate || null,
      };
      if (isEdit) {
        payload.status = status;
        await apiClient.put(`/tasks/${taskId}`, payload);
        navigate(`/tasks/${taskId}`);
      } else {
        const { data } = await apiClient.post(`/projects/${resolvedProjectId}/tasks`, payload);
        navigate(`/tasks/${data.id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save task'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading task form...</div>;
  }

  const reviewers = members.filter((m) => m.projectRole === 'REVIEWER' || m.projectRole === 'LEADER');

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={isEdit ? `/tasks/${taskId}` : `/projects/${resolvedProjectId}/tasks`}
          className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Task' : 'Create New Task'}</h1>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="task-title" className="block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            id="task-title"
            type="text"
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="task-desc" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="task-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-priority" className="block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </select>
          </div>

          <div>
            <label htmlFor="task-due" className="block text-sm font-medium text-slate-700">
              Due Date (optional)
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="task-assignee" className="block text-sm font-medium text-slate-700">
              Assignee (Project Member)
            </label>
            <select
              id="task-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name} ({m.projectRole})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-reviewer" className="block text-sm font-medium text-slate-700">
              Designated Reviewer (optional)
            </label>
            <select
              id="task-reviewer"
              value={reviewerId}
              onChange={(e) => setReviewerId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Any Project Reviewer</option>
              {reviewers.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name} ({m.projectRole})
                </option>
              ))}
            </select>
          </div>

          {isEdit && (
            <div>
              <label htmlFor="task-status" className="block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="TODO">TODO</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="IN_REVIEW">IN_REVIEW</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="BLOCKED">BLOCKED</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Link
            to={isEdit ? `/tasks/${taskId}` : `/projects/${resolvedProjectId}/tasks`}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </div>
  );
}
