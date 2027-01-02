import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AuthCallbackPage() {
  const { user, completeOAuthToken } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const handledRef = useRef(false);

  useEffect(() => {
    // If already signed in, go straight to dashboard
    if (user) {
      navigate('/dashboard', { replace: true });
      return;
    }

    // Prevent React StrictMode double-invocation from clearing the hash before reading it
    if (handledRef.current) return;
    handledRef.current = true;

    async function handleCallback() {
      const hash = window.location.hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(hash);
      const searchParams = new URLSearchParams(window.location.search);

      const token = hashParams.get('token') || searchParams.get('token');
      const errParam = hashParams.get('error') || searchParams.get('error');

      if (errParam) {
        setError(errParam);
        return;
      }

      if (token) {
        window.history.replaceState(null, '', window.location.pathname);
        try {
          await completeOAuthToken(token);
          navigate('/dashboard', { replace: true });
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to verify Google sign-in session.'
          );
        }
        return;
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error: sbErr } = await supabase.auth.getSession();
        if (sbErr || !data.session) {
          setError(sbErr?.message || 'No active OAuth session found.');
          return;
        }
        navigate('/dashboard', { replace: true });
        return;
      }

      // No token received (e.g. user refreshed /auth/callback directly) — send cleanly to /login
      setError('Valid sign-in token was not received. Please sign in again.');
    }

    void handleCallback();
  }, [completeOAuthToken, navigate, user]);

  return (
    <AuthLayout
      title="Google Sign-In"
      subtitle="Securely connecting your student account..."
    >
      {error ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <Link
            to="/login"
            className="btn-primary w-full py-3 text-sm font-semibold flex items-center justify-center"
          >
            Back to Sign In
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 gap-3 text-espresso">
          <Loader2 className="w-7 h-7 animate-spin text-champagne" />
          <p className="text-sm font-semibold">Verifying your account...</p>
        </div>
      )}
    </AuthLayout>
  );
}
