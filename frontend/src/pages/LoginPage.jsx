import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Code2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';
import { GoogleAuthButton } from '../components/GoogleAuthButton';

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState(() => searchParams.get('oauthError') || '');
  const [submitting, setSubmitting] = useState(false);
  const [slowHint, setSlowHint] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (searchParams.get('oauthError')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setError('');
    setSlowHint(false);
    setSubmitting(true);
    submittingRef.current = true;

    const slowTimer = setTimeout(() => {
      setSlowHint(true);
    }, 5000);

    try {
      await login(cleanEmail, password, rememberMe);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg =
        err?.response?.status === 401
          ? 'Invalid email or password.'
          : getErrorMessage(err, 'Unable to log in. Please try again.');
      setError(msg);
    } finally {
      clearTimeout(slowTimer);
      submittingRef.current = false;
      setSubmitting(false);
      setSlowHint(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F7] px-4 py-12 text-stone-900">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 transition hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to DevConnect
        </Link>

        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E60023] text-white">
            <Code2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-stone-900">Log in to DevConnect</h1>
          <p className="mt-1 text-sm text-stone-500">
            Access your project channels, tasks, and code reviews
          </p>
        </div>

        <AlertBanner type="error" message={error} onDismiss={() => setError('')} />

        <GoogleAuthButton
          disabled={submitting}
          onUnavailable={(msg) => setError(msg)}
        />

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-stone-200" />
          <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            or continue with email
          </span>
          <div className="flex-grow border-t border-stone-200" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
              placeholder="name@example.com"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] py-2.5 pl-4 pr-11 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-500 hover:bg-stone-200/70 hover:text-stone-800"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-[#E60023] focus:ring-[#E60023]"
            />
            Keep me signed in on this browser
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E60023] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#AD081B] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Logging in...' : 'Log in'}</span>
          </button>

          {slowHint && submitting && (
            <p className="text-center text-xs font-medium text-stone-500">
              Waking up the server—this can take a few seconds on first request...
            </p>
          )}
        </form>

        <p className="text-center text-sm text-stone-600">
          New to DevConnect?{' '}
          <Link to="/register" className="font-bold text-[#E60023] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
