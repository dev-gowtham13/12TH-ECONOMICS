import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | undefined>(undefined);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setResetUrl(undefined);

    if (!email.trim()) {
      setError('உங்கள் மின்னஞ்சலை உள்ளிடவும்.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await forgotPassword(email.trim());
      setSuccessMessage(result.message);
      setResetUrl(result.resetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'கோரிக்கை தோல்வியடைந்தது.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="கடவுச்சொல் மீட்டமைப்பு"
      subtitle="உங்கள் பதிவு செய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும். புதிய கடவுச்சொல் அமைப்பதற்கான இணைப்பு வழங்கப்படும்."
    >
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs sm:text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </motion.div>
      )}

      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs sm:text-sm text-emerald-800 space-y-2"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          {resetUrl && (
            <div className="pt-1">
              <Link
                to={resetUrl.replace(window.location.origin, '')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C1B48] text-white text-xs font-bold hover:bg-[#172B6B] transition-colors"
              >
                இப்போதே கடவுச்சொல்லை மாற்றவும்
              </Link>
            </div>
          )}
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="block text-xs font-bold text-[#0C1B48] mb-1.5">
            மின்னஞ்சல் (Email)
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0C1B48] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#62A7EA] focus:ring-2 focus:ring-[#62A7EA]/25 outline-none transition-all"
              required
            />
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          type="submit"
          disabled={submitting}
          className="w-full btn-primary py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              அனுப்பப்படுகிறது...
            </>
          ) : (
            'மீட்டமைப்பு இணைப்பைப் பெறுக'
          )}
        </motion.button>
      </form>

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0C1B48] hover:text-[#1D6FD6]"
        >
          <ArrowLeft className="w-4 h-4" />
          உள்நுழைவுப் பக்கத்திற்குத் திரும்பு
        </Link>
      </div>
    </AuthLayout>
  );
}
