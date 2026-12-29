import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { user, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('முழு பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.');
      return;
    }
    if (password.length < 6) {
      setError('கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.');
      return;
    }
    if (password !== confirmPassword) {
      setError('கடவுச்சொல் இரண்டும் பொருந்தவில்லை.');
      return;
    }

    setSubmitting(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'பதிவு தோல்வியடைந்தது.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google பதிவு தோல்வியடைந்தது.');
      setGoogleLoading(false);
    }
  }

  return (
    <AuthLayout
      title="புதிய மாணவர் பதிவு"
      subtitle="இலவச கணக்கு உருவாக்கி உங்கள் பொருளியல் பயிற்சியைத் தொடங்குங்கள்."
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

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="signup-name" className="block text-xs font-bold text-[#0C1B48] mb-1">
            முழு பெயர் (Full Name)
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="எ.கா. கார்த்திக் குமார்"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0C1B48] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#62A7EA] focus:ring-2 focus:ring-[#62A7EA]/25 outline-none transition-all"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-xs font-bold text-[#0C1B48] mb-1">
            மின்னஞ்சல் (Email)
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="signup-email"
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

        <div>
          <label htmlFor="signup-password" className="block text-xs font-bold text-[#0C1B48] mb-1">
            கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்)
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0C1B48] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#62A7EA] focus:ring-2 focus:ring-[#62A7EA]/25 outline-none transition-all"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'கடவுச்சொல்லை மறை' : 'கடவுச்சொல்லைக் காட்டு'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0C1B48] p-1"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="signup-confirm" className="block text-xs font-bold text-[#0C1B48] mb-1">
            கடவுச்சொல்லை உறுதிப்படுத்தவும்
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="signup-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-[#0C1B48] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#62A7EA] focus:ring-2 focus:ring-[#62A7EA]/25 outline-none transition-all"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'கடவுச்சொல்லை மறை' : 'கடவுச்சொல்லைக் காட்டு'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0C1B48] p-1"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          type="submit"
          disabled={submitting}
          className="w-full btn-primary py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60 mt-1"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              கணக்கு உருவாக்கப்படுகிறது...
            </>
          ) : (
            <>
              கணக்கு உருவாக்குக
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </motion.button>
      </form>

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E2E8F0]" />
        <span className="text-xs font-medium text-[#64748B]">அல்லது</span>
        <div className="h-px flex-1 bg-[#E2E8F0]" />
      </div>

      <motion.button
        whileHover={{ scale: 1.01, backgroundColor: '#F8FAFC' }}
        whileTap={{ scale: 0.99 }}
        type="button"
        onClick={handleGoogle}
        disabled={googleLoading}
        className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0C1B48] shadow-sm hover:border-[#62A7EA] transition-all disabled:opacity-60"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#62A7EA]" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
        )}
        Google மூலம் பதிவு செய்க
      </motion.button>

      <p className="mt-5 text-center text-xs sm:text-sm text-[#64748B]">
        ஏற்கனவே கணக்கு உள்ளதா?{' '}
        <Link
          to="/login"
          className="font-bold text-[#0C1B48] hover:text-[#1D6FD6] underline decoration-[#62A7EA] underline-offset-4"
        >
          உள்நுழைக
        </Link>
      </p>
    </AuthLayout>
  );
}
