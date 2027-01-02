import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { CelebrationEffects } from '../components/CelebrationEffects';
import { useAuth } from '../context/AuthContext';
import { createLearningSession, getLearningSession } from '../services/platformApi';

export const LearningResultsPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const session = useMemo(
    () => (sessionId ? getLearningSession(sessionId, user?.id) : null),
    [sessionId, user?.id]
  );

  if (!session) {
    return (
      <div className="max-w-xl mx-auto card-editorial p-8 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-espresso">Results Not Found</h2>
        <Link to="/dashboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold btn-primary">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const accuracy =
    session.total_questions > 0
      ? Math.round((session.first_attempt_correct_count / session.total_questions) * 100)
      : 100;

  const handleRestart = () => {
    const fresh = createLearningSession(
      {
        chapterIds: session.chapter_ids,
        questionTypes: session.question_types,
        mode: session.mode,
        shuffleMode: session.shuffle_mode,
      },
      user?.id
    );
    navigate(`/learning/session/${fresh.id}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <CelebrationEffects triggerKey={`results-${session.id}`} intensity="high" />
      <div className="card-editorial p-6 sm:p-10 text-center space-y-5 animate-celebration-pop">
        <div className="w-16 h-16 rounded-2xl bg-espresso text-champagne mx-auto flex items-center justify-center shadow-editorial">
          <Trophy className="w-8 h-8" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5" /> Learning Session Mastered
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-espresso">
          {session.chapter_title}
        </h1>
        <p className="text-sm text-espresso-secondary">
          You completed every question in this learning session.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-4 rounded-xl bg-ivory border border-sand-border">
            <div className="font-display text-2xl font-bold text-espresso tabular-nums">
              {session.total_questions}
            </div>
            <div className="text-[11px] text-espresso-secondary mt-0.5">Total Qs</div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
              {session.completed_questions.length}
            </div>
            <div className="text-[11px] text-emerald-800 mt-0.5">Mastered</div>
          </div>
          <div className="p-4 rounded-xl bg-ivory border border-sand-border">
            <div className="font-display text-2xl font-bold text-espresso tabular-nums">
              {accuracy}%
            </div>
            <div className="text-[11px] text-espresso-secondary mt-0.5">First-Try Accuracy</div>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <div className="font-display text-2xl font-bold text-amber-800 tabular-nums">
              {session.required_retry_count}
            </div>
            <div className="text-[11px] text-amber-900 mt-0.5">Retries Needed</div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-espresso text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" /> Practice Again
          </button>
          <Link
            to="/exam/setup"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold btn-primary"
          >
            <CheckCircle2 className="w-4 h-4" /> Take Real Exam <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
