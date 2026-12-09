import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient, { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

export function AdminOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/admin/overview')
      .then((res) => setOverview(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load platform overview')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading platform overview...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
          <p className="mt-1 text-sm text-slate-500">Administrator view across all projects and activity.</p>
        </div>
        <Link
          to="/admin/users"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Manage Users
        </Link>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {overview && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile label="Total Users" value={overview.totalUsers} />
          <MetricTile label="Active Projects" value={`${overview.activeProjects} / ${overview.totalProjects}`} />
          <MetricTile label="Total Tasks" value={overview.totalTasks} />
          <MetricTile label="Submissions / Reviews" value={`${overview.totalSubmissions} / ${overview.totalReviews}`} />
        </div>
      )}
    </div>
  );
}

function MetricTile({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
