import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2, UserPlus } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/AlertBanner';
import { StatusBadge } from '../components/StatusBadge';

export function ProjectMembersPage() {
  const { projectId } = useParams();
  const { isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [newRole, setNewRole] = useState('DEVELOPER');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, memRes, usersRes] = await Promise.all([
        apiClient.get(`/projects/${projectId}`),
        apiClient.get(`/projects/${projectId}/members`),
        apiClient.get('/users', { params: { size: 50 } }),
      ]);
      setProject(projRes.data);
      setMembers(memRes.data);
      setDirectoryUsers(usersRes.data.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load team members'));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isLeader = isAdmin || project?.myProjectRole === 'LEADER';

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post(`/projects/${projectId}/members`, {
        email: selectedEmail,
        projectRole: newRole,
      });
      setSelectedEmail('');
      setSuccess('Member added to project.');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to add member'));
    }
  };

  const handleRoleChange = async (userId, projectRole) => {
    setError('');
    setSuccess('');
    try {
      await apiClient.patch(`/projects/${projectId}/members/${userId}`, { projectRole });
      setSuccess('Member role updated.');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update role'));
    }
  };

  const handleRemove = async (userId, name) => {
    setError('');
    setSuccess('');
    try {
      await apiClient.delete(`/projects/${projectId}/members/${userId}`);
      setSuccess(`Removed ${name} from project.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to remove member'));
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading team members...</div>;
  }

  const memberIds = new Set(members.map((m) => m.userId));
  const candidates = directoryUsers.filter((u) => !memberIds.has(u.id) && u.active);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to={`/projects/${projectId}`}
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {project?.name || 'Project'}
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Team Members</h1>
        </div>
      </div>

      <AlertBanner type="error" message={error} onDismiss={() => setError('')} />
      <AlertBanner type="success" message={success} onDismiss={() => setSuccess('')} />

      {isLeader && project?.status === 'ACTIVE' && (
        <form onSubmit={handleAddMember} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <UserPlus className="h-4 w-4 text-brand-600" /> Add Project Member
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="md:col-span-1">
              <label htmlFor="member-email" className="block text-xs font-medium text-slate-600">
                User Email
              </label>
              <input
                id="member-email"
                list="user-suggestions"
                type="email"
                required
                value={selectedEmail}
                onChange={(e) => setSelectedEmail(e.target.value)}
                placeholder="user@example.com"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <datalist id="user-suggestions">
                {candidates.map((u) => (
                  <option key={u.id} value={u.email}>
                    {u.name} ({u.platformRole})
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="member-role" className="block text-xs font-medium text-slate-600">
                Project Role
              </label>
              <select
                id="member-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="DEVELOPER">DEVELOPER</option>
                <option value="REVIEWER">REVIEWER</option>
                <option value="LEADER">LEADER</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Add Member
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Member</th>
              <th className="px-5 py-3">Platform Role</th>
              <th className="px-5 py-3">Project Role</th>
              <th className="px-5 py-3">Joined</th>
              {isLeader && <th className="px-5 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3">
                  <p className="font-medium text-slate-900">{m.name}</p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </td>
                <td className="px-5 py-3">
                  <StatusBadge value={m.platformRole} />
                </td>
                <td className="px-5 py-3">
                  {isLeader && project?.ownerId !== m.userId ? (
                    <select
                      aria-label={`Project role for ${m.name}`}
                      value={m.projectRole}
                      onChange={(e) => handleRoleChange(m.userId, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium"
                    >
                      <option value="LEADER">LEADER</option>
                      <option value="DEVELOPER">DEVELOPER</option>
                      <option value="REVIEWER">REVIEWER</option>
                    </select>
                  ) : (
                    <StatusBadge value={m.projectRole} />
                  )}
                </td>
                <td className="px-5 py-3 text-xs text-slate-500">
                  {new Date(m.joinedAt).toLocaleDateString()}
                </td>
                {isLeader && (
                  <td className="px-5 py-3 text-right">
                    {project?.ownerId !== m.userId && (
                      <button
                        type="button"
                        onClick={() => handleRemove(m.userId, m.name)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
