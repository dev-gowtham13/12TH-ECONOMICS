import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Play, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createExamSession } from '../services/platformApi';

interface PendingConfig {
  title?: string;
  examMode: 'mcq_only' | 'mixed';
  questionCount: number;
  durationMinutes: number;
  chapterIds: string[];
}

export const RealExamInstructionsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = useMemo<PendingConfig | null>(() => {
    try {
      const raw = sessionStorage.getItem('tn_econ_pending_exam');
      return raw ? (JSON.parse(raw) as PendingConfig) : null;
    } catch {
      return null;
    }
  }, []);

  if (!config) {
    return (
      <div className="max-w-xl mx-auto card-editorial p-8 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-espresso">No Exam Configured</h2>
        <p className="text-sm text-espresso-secondary">Please configure your mock exam first.</p>
        <Link to="/exam/setup" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold btn-primary">
          Go to Exam Setup
        </Link>
      </div>
    );
  }

  const handleStart = () => {
    setError(null);
    try {
      const exam = createExamSession(config, user?.id);
      sessionStorage.removeItem('tn_econ_pending_exam');
      navigate(`/exam/take/${exam.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/exam/setup"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-espresso-secondary hover:text-espresso"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Setup
      </Link>

      <div className="card-editorial p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-espresso text-champagne flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-espresso">
              Examination Instructions
            </h1>
            <p className="text-sm text-espresso-secondary mt-0.5">
              {config.examMode === 'mcq_only' ? 'MCQ Only Exam' : 'Mixed Exam (MCQ + 2M + 5M)'} •{' '}
              {config.questionCount} Questions • {config.durationMinutes} Minutes
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-3 text-sm text-espresso">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-ivory border border-sand-border">
            <Clock className="w-4 h-4 text-champagne shrink-0 mt-0.5" />
            <span>The countdown timer starts immediately once you click <strong>Begin Examination</strong>. The exam auto-submits when time runs out.</span>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-ivory border border-sand-border">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Use the <strong>Question Palette</strong> on the right to jump between questions, track answered items, or mark questions for review.</span>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-ivory border border-sand-border">
            <CheckCircle2 className="w-4 h-4 text-champagne shrink-0 mt-0.5" />
            <span>Your answers auto-save to your browser immediately, so you can safely resume if you refresh accidentally.</span>
          </div>
        </div>

        <label className="flex items-start gap-3 p-4 rounded-xl bg-sand-selected/60 border border-champagne/60 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1"
          />
          <span className="font-medium text-espresso">
            I have read and understood the examination instructions and am ready to begin.
          </span>
        </label>

        <button
          type="button"
          disabled={!agreed}
          onClick={handleStart}
          className="w-full py-3.5 rounded-xl font-bold text-sm btn-primary disabled:opacity-40 inline-flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4" /> Begin Examination
        </button>
      </div>
    </div>
  );
};
