import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Code2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('DEVELOPER');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name, email, password, role);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F7] px-4 py-12 text-stone-900">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 transition hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Pinboard
        </Link>

        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E60023] text-white">
            <Code2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-stone-900">Join DevConnect</h1>
          <p className="mt-1 text-sm text-stone-500">Create your collaboration &amp; code review account</p>
        </div>

        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Chen"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@example.com"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="role" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Primary role
            </label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            >
              <option value="DEVELOPER">Developer</option>
              <option value="TEAM_LEADER">Team Leader</option>
              <option value="REVIEWER">Reviewer</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#E60023] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#AD081B] disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <p className="text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#E60023] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
