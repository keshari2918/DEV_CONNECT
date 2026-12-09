import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckSquare, FolderPlus, Hash, Search, Users } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';

const CHANNEL_BANDS = [
  'bg-[#E60023] text-white',
  'bg-[#111827] text-white',
  'bg-[#1D4ED8] text-white',
  'bg-[#047857] text-white',
  'bg-[#D97706] text-white',
  'bg-[#6D28D9] text-white',
];

export function ProjectsPage() {
  const { canCreateProject } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [pageInfo, setPageInfo] = useState({ page: 0, totalPages: 0, totalElements: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(searchParams.get('new') === '1');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [allowSelfApproval, setAllowSelfApproval] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadProjects = useCallback(async (page = 0) => {
    setLoading(true);
    try {
      const params = { page, size: 12 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      const { data } = await apiClient.get('/projects', { params });
      setProjects(data.items);
      setPageInfo({
        page: data.page,
        totalPages: data.totalPages,
        totalElements: data.totalElements,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load channel boards'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadProjects(0);
  }, [loadProjects]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      await apiClient.post('/projects', { name, description, allowSelfApproval });
      setName('');
      setDescription('');
      setAllowSelfApproval(false);
      setShowCreate(false);
      setSearchParams({});
      await loadProjects(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create channel'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-stone-900">Channel Pinboards</h1>
          <p className="mt-1 text-sm text-stone-500">
            Explore and jump into your team&apos;s project channels.
          </p>
        </div>
        {canCreateProject && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="flex items-center gap-2 rounded-full bg-[#E60023] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#AD081B]"
          >
            <FolderPlus className="h-4 w-4" />
            {showCreate ? 'Close Form' : 'Create Channel'}
          </button>
        )}
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

      {showCreate && canCreateProject && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-base font-extrabold text-stone-900">Create New Project Channel</h2>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label htmlFor="proj-name" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
                Channel / Project Name
              </label>
              <input
                id="proj-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Auth Microservice"
                className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm focus:border-[#E60023] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="proj-desc" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
                Description
              </label>
              <textarea
                id="proj-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Scope, goals, and deliverables..."
                className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm focus:border-[#E60023] focus:bg-white focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
              <input
                type="checkbox"
                checked={allowSelfApproval}
                onChange={(e) => setAllowSelfApproval(e.target.checked)}
                className="rounded border-stone-300 text-[#E60023]"
              />
              Allow submitters to self-approve their own code submissions (off by default)
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-full bg-[#EFECE8] px-4 py-2 text-sm font-bold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-full bg-[#E60023] px-5 py-2 text-sm font-bold text-white hover:bg-[#AD081B] disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      )}

      {/* Pill Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter channels..."
            className="w-full rounded-full border border-stone-200 bg-[#FAF9F7] py-2 pl-10 pr-4 text-sm focus:border-[#E60023] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {['', 'ACTIVE', 'ARCHIVED'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                statusFilter === st
                  ? 'bg-[#111827] text-white'
                  : 'bg-[#EFECE8] text-stone-700 hover:bg-stone-200'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-stone-500">Loading channels...</div>
      ) : projects.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-12 text-center">
          <p className="text-sm font-bold text-stone-700">No project channels found</p>
          <p className="mt-1 text-xs text-stone-500">
            Adjust filters or ask a team leader to invite you to a channel.
          </p>
        </div>
      ) : (
        <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {projects.map((p, idx) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="block break-inside-avoid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`flex items-center justify-between px-5 py-3.5 ${CHANNEL_BANDS[idx % CHANNEL_BANDS.length]}`}>
                <span className="flex items-center gap-1.5 truncate font-mono text-xs font-bold">
                  <Hash className="h-3.5 w-3.5" />
                  {p.name.toLowerCase().replace(/\s+/g, '-')}
                </span>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                  {p.status}
                </span>
              </div>
              <div className="p-5">
                <h2 className="text-base font-extrabold text-stone-900">{p.name}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {p.description || 'No description provided.'}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs font-semibold text-stone-500">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {p.memberCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckSquare className="h-3.5 w-3.5" /> {p.taskCount} tasks
                  </span>
                  {p.myProjectRole && <StatusBadge value={p.myProjectRole} />}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pageInfo.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-stone-500">{pageInfo.totalElements} total channels</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pageInfo.page === 0}
              onClick={() => loadProjects(pageInfo.page - 1)}
              className="rounded-full border border-stone-200 bg-white px-4 py-1.5 text-xs font-bold disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pageInfo.page + 1 >= pageInfo.totalPages}
              onClick={() => loadProjects(pageInfo.page + 1)}
              className="rounded-full border border-stone-200 bg-white px-4 py-1.5 text-xs font-bold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
