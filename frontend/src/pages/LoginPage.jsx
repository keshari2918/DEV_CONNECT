import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Code2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

const DEMO_USERS = [
  { label: 'Team Leader', badge: 'LEADER', badgeCls: 'bg-[#E60023] text-white', email: 'leader@devconnect.local' },
  { label: 'Developer', badge: 'DEV', badgeCls: 'bg-[#1D4ED8] text-white', email: 'dev@devconnect.local' },
  { label: 'Reviewer', badge: 'REVIEW', badgeCls: 'bg-[#047857] text-white', email: 'reviewer@devconnect.local' },
  { label: 'Admin', badge: 'ADMIN', badgeCls: 'bg-[#111827] text-white', email: 'admin@devconnect.local' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('DevConnect@2026');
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
          <h1 className="text-2xl font-black tracking-tight text-stone-900">Welcome to DevConnect</h1>
          <p className="mt-1 text-sm text-stone-500">
            Log in to open your #project-channels and review boards
          </p>
        </div>

        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#E60023] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#AD081B] disabled:opacity-60"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <div className="border-t border-stone-100 pt-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-stone-400">
            <Sparkles className="h-3.5 w-3.5 text-[#E60023]" /> Local Seed Quick Fill
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_USERS.map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => fillDemo(demo.email)}
                className="flex items-center justify-between rounded-2xl bg-[#FAF9F7] px-3 py-2 text-xs font-bold text-stone-800 transition hover:bg-[#EFECE8]"
              >
                <span>{demo.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${demo.badgeCls}`}>
                  {demo.badge}
                </span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-stone-600">
          New here?{' '}
          <Link to="/register" className="font-bold text-[#E60023] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
