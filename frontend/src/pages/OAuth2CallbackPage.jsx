import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import { AlertBanner } from '../components/AlertBanner';

export function OAuth2CallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const hash = window.location.hash || '';
    const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const token = params.get('token');

    // Strip the token from the browser URL bar immediately
    if (hash) {
      window.history.replaceState(null, '', '/oauth2/callback');
    }

    if (!token) {
      setError('Google sign-in did not return a valid session token.');
      return;
    }

    let cancelled = false;
    completeOAuthLogin(token)
      .then(() => {
        if (!cancelled) {
          navigate('/dashboard', { replace: true });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Unable to complete Google sign-in.'));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [completeOAuthLogin, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F7] px-4 py-12 text-stone-900">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E60023] text-white">
          <Code2 className="h-6 w-6" />
        </div>
        {error ? (
          <>
            <h1 className="text-xl font-black text-stone-900">Google Sign-In Failed</h1>
            <AlertBanner type="error" message={error} />
            <Link
              to="/login"
              className="inline-block rounded-full bg-[#111827] px-6 py-2.5 text-sm font-bold text-white hover:bg-stone-800"
            >
              Back to Log in
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-black text-stone-900">Signing you in with Google...</h1>
            <p className="text-sm text-stone-500">Verifying your workspace session.</p>
          </>
        )}
      </div>
    </div>
  );
}
