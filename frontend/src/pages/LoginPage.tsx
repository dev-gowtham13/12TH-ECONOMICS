import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { user, login, register, loginWithGoogle, googleEnabled } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password, rememberMe);
      } else {
        await register(fullName.trim(), email.trim(), password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError((err as Error).message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError((err as Error).message || 'Google sign-in is unavailable right now.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[#F0EADA]">
      <div className="max-w-4xl w-full grid md:grid-cols-2 bg-cream border border-sand-border rounded-3xl shadow-editorial-lg overflow-hidden">
        {/* Left Branding Panel */}
        <div className="bg-espresso text-ivory p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-champagne/40 p-2 flex items-center justify-center shrink-0">
                <img
                  src="/magizh-logo.png"
                  alt="Magizh Technologies logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-display text-lg font-bold text-champagne tracking-tight">
                  Magizh Technologies
                </div>
                <div className="text-xs font-medium text-[#E3D8CA]">
                  Tamil Nadu State Board • 2026–2027
                </div>
              </div>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug mb-3 text-ivory">
              Class 12 Economics Exam & Learning Platform
            </h1>
            <p className="text-[#E3D8CA] text-sm mb-8">
              Tamil Medium Content with English Interface — 12 Chapters, 395 Official Questions (240 MCQs, 104 Two-Marks, 51 Five-Marks).
            </p>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-ivory">5-Question Retry & Match Learning</div>
                  <div className="text-[#D2C6B8] text-xs">
                    Wrongly answered questions repeat in a retry queue until all questions in the batch are mastered.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-ivory">Auto-Save & Seamless Resume</div>
                  <div className="text-[#D2C6B8] text-xs">
                    Learning sessions, bookmarks, and exam progress persist across browser refreshes.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-champagne shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-ivory">Realistic Timed Examination</div>
                  <div className="text-[#D2C6B8] text-xs">
                    Full-screen exam portal with countdown timer, question palette, and chapter-wise results.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-white/15 text-[11px] text-[#C6B9AA]">
            Magizh Technologies • Tamil Nadu Class 12 Economics (Tamil Medium Study Content)
          </div>
        </div>

        {/* Right Sign-In Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-espresso mb-1.5">
              {mode === 'login' ? 'Welcome Back' : 'Create Student Account'}
            </h2>
            <p className="text-sm text-espresso-secondary">
              {mode === 'login'
                ? 'Sign in to access your Class 12 Economics dashboard and progress.'
                : 'Register to save your learning progress and mock examination history.'}
            </p>
          </div>

          <div className="flex gap-1.5 p-1 rounded-xl bg-sand-hover border border-sand-border mb-5">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-espresso text-ivory shadow-sm' : 'text-espresso-secondary hover:text-espresso'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(null); }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signup' ? 'bg-espresso text-ivory shadow-sm' : 'text-espresso-secondary hover:text-espresso'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-espresso mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-sand-border bg-ivory text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-sand-border bg-ivory text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-sand-border bg-ivory text-sm"
              />
            </div>

            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-espresso-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
                <Link to="/forgot-password" className="font-semibold text-espresso hover:underline">
                  Forgot Password?
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl font-semibold text-sm btn-primary flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-4 text-xs text-taupe">
            <span className="h-px flex-1 bg-sand-border" />
            OR
            <span className="h-px flex-1 bg-sand-border" />
          </div>
          <button
            type="button"
            onClick={handleGoogle}
            className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-espresso font-semibold text-sm transition-all"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>
          {!googleEnabled && (
            <p className="mt-2 text-[11px] text-taupe text-center">
              Google OAuth status is still checking or requires backend connection.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
