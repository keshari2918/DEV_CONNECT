import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';

export function ReviewsQueuePage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/dashboard')
      .then((res) => setReviews(res.data.pendingReviews || []))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load review queue')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading review queue...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Review Workspace</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pending code submissions assigned to you or your reviewable projects.
        </p>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          Your review queue is clear.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {reviews.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <Link
                  to={`/submissions/${s.id}`}
                  className="text-base font-semibold text-slate-900 hover:text-brand-600"
                >
                  {s.taskTitle} (v{s.versionNumber})
                </Link>
                <p className="mt-1 text-xs text-slate-500">
                  {s.projectName} · Submitted by {s.submittedByName} · {new Date(s.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge value={s.status} />
                <Link
                  to={`/submissions/${s.id}`}
                  className="rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Review Submission
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
