import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export default function AuthCallbackPage() {
  const { completeOAuthToken } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      const hash = window.location.hash.replace(/^#/, '');
      const params = new URLSearchParams(hash);
      const token = params.get('token');
      const errParam = params.get('error');

      if (errParam) {
        if (active) setError(errParam);
        return;
      }

      if (token) {
        // Clear token from URL hash immediately
        window.history.replaceState(null, '', window.location.pathname);
        try {
          await completeOAuthToken(token);
          if (active) navigate('/', { replace: true });
        } catch (err) {
          if (active) {
            setError(
              err instanceof Error ? err.message : 'Google உள்நுழைவு அமர்வு சரிபார்க்க முடியவில்லை.'
            );
          }
        }
        return;
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error: sbErr } = await supabase.auth.getSession();
        if (sbErr || !data.session) {
          if (active) setError(sbErr?.message || 'OAuth அமர்வு கிடைக்கவில்லை.');
          return;
        }
        if (active) navigate('/', { replace: true });
        return;
      }

      if (active) {
        setError('செல்லுபடியாகும் உள்நுழைவு டோக்கன் கிடைக்கவில்லை.');
      }
    }

    void handleCallback();
    return () => {
      active = false;
    };
  }, [completeOAuthToken, navigate]);

  return (
    <AuthLayout
      title="Google உள்நுழைவு"
      subtitle="உங்கள் கணக்கு பாதுகாப்பாக இணைக்கப்படுகிறது..."
    >
      {error ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <Link
            to="/login"
            className="btn-primary w-full py-2.5 text-sm flex items-center justify-center"
          >
            உள்நுழைவுப் பக்கத்திற்குத் திரும்பு
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 gap-3 text-[#0C1B48]">
          <Loader2 className="w-7 h-7 animate-spin text-[#62A7EA]" />
          <p className="text-sm font-semibold">சரிபார்க்கப்படுகிறது...</p>
        </div>
      )}
    </AuthLayout>
  );
}
