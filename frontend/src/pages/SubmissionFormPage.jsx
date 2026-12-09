import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

export function SubmissionFormPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [reviewers, setReviewers] = useState([]);
  const [submissionType, setSubmissionType] = useState('GITHUB_URL');
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [pullRequestUrl, setPullRequestUrl] = useState('');
  const [codeContent, setCodeContent] = useState('');
  const [description, setDescription] = useState('');
  const [reviewerId, setReviewerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const { data: taskData } = await apiClient.get(`/tasks/${taskId}`);
        setTask(taskData);
        if (taskData.reviewerId) setReviewerId(String(taskData.reviewerId));
        const { data: members } = await apiClient.get(`/projects/${taskData.projectId}/members`);
        setReviewers(members.filter((m) => m.projectRole === 'REVIEWER' || m.projectRole === 'LEADER'));
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load task'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [taskId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        submissionType,
        repositoryUrl: repositoryUrl || null,
        pullRequestUrl: submissionType === 'GITHUB_URL' ? pullRequestUrl : null,
        codeContent: submissionType === 'CODE_SNIPPET' ? codeContent : null,
        description,
        reviewerId: reviewerId ? Number(reviewerId) : null,
      };
      const { data } = await apiClient.post(`/tasks/${taskId}/submissions`, payload);
      navigate(`/submissions/${data.id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit code'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading submission form...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={`/tasks/${taskId}`}
          className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {task?.title || 'Task'}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">Submit Code for Review</h1>
        <p className="mt-1 text-sm text-slate-500">
          Each submission creates a new version while preserving previous review history.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-xs text-slate-700">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
        <span>
          Guardrail: DevConnect stores and displays PR links and code snippets safely as text. Submitted code is never executed or compiled.
        </span>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <span className="block text-sm font-medium text-slate-700">Submission Type</span>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSubmissionType('GITHUB_URL')}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold ${
                submissionType === 'GITHUB_URL'
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              GitHub Pull Request URL
            </button>
            <button
              type="button"
              onClick={() => setSubmissionType('CODE_SNIPPET')}
              className={`rounded-lg border px-4 py-2.5 text-sm font-semibold ${
                submissionType === 'CODE_SNIPPET'
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Code Snippet
            </button>
          </div>
        </div>

        {submissionType === 'GITHUB_URL' ? (
          <>
            <div>
              <label htmlFor="pr-url" className="block text-sm font-medium text-slate-700">
                GitHub Pull Request URL
              </label>
              <input
                id="pr-url"
                type="url"
                required
                value={pullRequestUrl}
                onChange={(e) => setPullRequestUrl(e.target.value)}
                placeholder="https://github.com/org/repo/pull/42"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="repo-url" className="block text-sm font-medium text-slate-700">
                Repository URL (optional)
              </label>
              <input
                id="repo-url"
                type="url"
                value={repositoryUrl}
                onChange={(e) => setRepositoryUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </>
        ) : (
          <div>
            <div className="flex justify-between">
              <label htmlFor="code-snippet" className="block text-sm font-medium text-slate-700">
                Code Snippet
              </label>
              <span className="text-xs text-slate-400">{codeContent.length} / 50,000</span>
            </div>
            <textarea
              id="code-snippet"
              required
              rows={10}
              maxLength={50000}
              value={codeContent}
              onChange={(e) => setCodeContent(e.target.value)}
              placeholder="Paste your code snippet here..."
              className="mt-1 block w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
            />
          </div>
        )}

        <div>
          <label htmlFor="sub-reviewer" className="block text-sm font-medium text-slate-700">
            Reviewer
          </label>
          <select
            id="sub-reviewer"
            value={reviewerId}
            onChange={(e) => setReviewerId(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Notify All Project Reviewers</option>
            {reviewers.map((r) => (
              <option key={r.userId} value={r.userId}>
                {r.name} ({r.projectRole})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sub-desc" className="block text-sm font-medium text-slate-700">
            Submission Notes (optional)
          </label>
          <textarea
            id="sub-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize what changed and what reviewers should focus on..."
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Link
            to={`/tasks/${taskId}`}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit for Review'}
          </button>
        </div>
      </form>
    </div>
  );
}
