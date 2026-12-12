import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Code2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';
import { GoogleAuthButton } from '../components/GoogleAuthButton';

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('DEVELOPER');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slowHint, setSlowHint] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validate = () => {
    const errs = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 100) {
      errs.name = 'Full name must be between 2 and 100 characters.';
    }
    if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
      errs.email = 'Please enter a valid email address (for example, name@gmail.com).';
    }
    if (password.length < 8 || password.length > 100) {
      errs.password = 'Password must be at least 8 characters long.';
    }
    if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setError('');
    if (!validate()) return;

    setSubmitting(true);
    setSlowHint(false);
    submittingRef.current = true;

    const slowTimer = setTimeout(() => {
      setSlowHint(true);
    }, 5000);

    try {
      await register(name.trim(), email.trim().toLowerCase(), password, role);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const serverFields = err?.response?.data?.fieldErrors;
      if (serverFields && typeof serverFields === 'object') {
        setFieldErrors((prev) => ({ ...prev, ...serverFields }));
      }
      setError(getErrorMessage(err, 'Unable to create your account. Please try again.'));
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
          <h1 className="text-2xl font-black tracking-tight text-stone-900">Create your account</h1>
          <p className="mt-1 text-sm text-stone-500">
            Start collaborating on projects, tasks, and code reviews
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
            or sign up with email
          </span>
          <div className="flex-grow border-t border-stone-200" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Your full name"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
            {fieldErrors.name && <p className="mt-1 text-xs font-semibold text-[#E60023]">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
              }}
              placeholder="name@example.com"
              className="mt-1.5 block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] px-4 py-2.5 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
            />
            {fieldErrors.email && <p className="mt-1 text-xs font-semibold text-[#E60023]">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Password (minimum 8 characters)
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="At least 8 characters"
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
            {fieldErrors.password && <p className="mt-1 text-xs font-semibold text-[#E60023]">{fieldErrors.password}</p>}
          </div>

          <div>
            <label htmlFor="reg-confirm-password" className="block text-xs font-bold uppercase tracking-wide text-stone-600">
              Confirm password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                }}
                placeholder="Re-enter your password"
                className="block w-full rounded-2xl border border-stone-300 bg-[#FAF9F7] py-2.5 pl-4 pr-11 text-sm text-stone-900 focus:border-[#E60023] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-500 hover:bg-stone-200/70 hover:text-stone-800"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-semibold text-[#E60023]">{fieldErrors.confirmPassword}</p>
            )}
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
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E60023] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#AD081B] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
          </button>

          {slowHint && submitting && (
            <p className="text-center text-xs font-medium text-stone-500">
              Waking up the server—this can take a few seconds on first request...
            </p>
          )}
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
