import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Unlock,
  XCircle,
} from 'lucide-react';
import { CelebrationEffects } from '../components/CelebrationEffects';
import { LearningMatchActivity } from '../components/LearningMatchActivity';
import { RichAnswerText } from '../components/RichAnswerText';
import { useAuth } from '../context/AuthContext';
import {
  buildMatchBatchForSession,
  getLearningSession,
  getQuestionById,
  recordQuestionAttempt,
  saveLearningSession,
} from '../services/platformApi';
import type { LearningPendingBatchMatch, LearningSession } from '../types/platform';
import { OPTION_KEYS, QUESTION_TYPE_LABELS } from '../utils/format';

export const LearningSessionPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [session, setSession] = useState<LearningSession | null>(() =>
    sessionId ? getLearningSession(sessionId, user?.id) : null
  );

  // Per-question UI states
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; explanation?: string } | null>(null);
  const [answerShown, setAnswerShown] = useState(false);
  const [interactivePlaced, setInteractivePlaced] = useState<Record<number, string>>({});
  const [showHint, setShowHint] = useState(false);
  const [roundSummary, setRoundSummary] = useState<{
    round: number;
    correct: number;
    wrong: number;
    nextCount: number;
  } | null>(null);
  const [batchSummary, setBatchSummary] = useState<{ batch: number; nextBatch: number } | null>(null);

  const persist = (next: LearningSession) => {
    setSession(next);
    saveLearningSession(next, user?.id);
  };

  const resetQuestionUi = () => {
    setSelectedOpt(null);
    setFeedback(null);
    setAnswerShown(false);
    setInteractivePlaced({});
    setShowHint(false);
  };

  const currentQuestionId = useMemo(() => {
    if (!session) return null;
    if (session.mode === 'match_following') return null;
    if (session.learning_flow === 'mcq_rounds') {
      const idx = session.round_answered_ids.length;
      return session.round_queue[idx] || null;
    }
    return session.batch_queue[0] || null;
  }, [session]);

  const currentQuestion = currentQuestionId ? getQuestionById(currentQuestionId) : null;

  const displayOptions = useMemo(() => {
    if (!currentQuestion?.options || !session) return currentQuestion?.options || [];
    const customOrder = session.option_orders[currentQuestion.id];
    if (!customOrder) return currentQuestion.options;
    const map = new Map(currentQuestion.options.map((o) => [o.key, o]));
    return customOrder
      .map((origKey, idx) => {
        const o = map.get(origKey);
        return o ? { ...o, display_key: OPTION_KEYS[idx] || o.key } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [currentQuestion, session]);

  if (!session) {
    return (
      <div className="max-w-xl mx-auto card-editorial p-8 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-espresso">Session Not Found</h2>
        <p className="text-sm text-espresso-secondary">
          This learning session could not be loaded or may have been deleted.
        </p>
        <Link to="/learning/setup" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold btn-primary">
          Start New Learning Session
        </Link>
      </div>
    );
  }

  // Match the Following mode
  if (session.mode === 'match_following' && session.pending_batch_match) {
    const handleUpdateMatch = (updated: LearningPendingBatchMatch) => {
      persist({ ...session, pending_batch_match: updated });
    };

    const handleMatchBatchComplete = (matchedQids: string[]) => {
      const mergedCompleted = Array.from(new Set([...session.completed_questions, ...matchedQids]));
      const nextBatchNum = session.current_batch + 1;
      if (nextBatchNum > session.total_batches) {
        const done: LearningSession = {
          ...session,
          completed_questions: mergedCompleted,
          status: 'completed',
          pending_batch_match: null,
        };
        persist(done);
        navigate(`/learning/results/${session.id}`);
      } else {
        const start = (nextBatchNum - 1) * session.batch_size;
        const nextBatchQids = session.question_ids.slice(start, start + session.batch_size);
        const nextSession: LearningSession = {
          ...session,
          completed_questions: mergedCompleted,
          current_batch: nextBatchNum,
          batch_question_ids: nextBatchQids,
          batch_completed_ids: [],
          pending_batch_match: buildMatchBatchForSession(nextBatchQids, nextBatchNum, 1),
        };
        persist(nextSession);
      }
    };

    return (
      <LearningMatchActivity
        sessionId={session.id}
        chapterTitle={session.chapter_title}
        totalBatches={session.total_batches}
        totalQuestions={session.total_questions}
        completedCount={session.completed_questions.length}
        pendingMatch={session.pending_batch_match}
        userId={user?.id}
        onUpdateMatch={handleUpdateMatch}
        onBatchComplete={handleMatchBatchComplete}
      />
    );
  }

  // Round Summary View (MCQ Rounds)
  if (roundSummary) {
    const isAllDone = roundSummary.nextCount === 0;
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <CelebrationEffects triggerKey={`round-${session.id}-${roundSummary.round}`} intensity={isAllDone ? 'high' : 'medium'} />
        <div className="card-editorial p-6 sm:p-8 space-y-5 text-center animate-celebration-pop">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-selected text-espresso text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-champagne" />
            Round {roundSummary.round} Complete
          </div>
          <h2 className="font-display text-2xl font-bold text-espresso">
            {isAllDone ? 'All Questions Mastered!' : `${roundSummary.nextCount} Question(s) to Retry`}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums">{roundSummary.correct}</div>
              <div className="text-xs text-emerald-800">Correct</div>
            </div>
            <div className="p-4 rounded-xl bg-red-50 border border-red-200">
              <div className="font-display text-2xl font-bold text-red-700 tabular-nums">{roundSummary.wrong}</div>
              <div className="text-xs text-red-800">Need Retry</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isAllDone) {
                navigate(`/learning/results/${session.id}`);
              } else {
                setRoundSummary(null);
                resetQuestionUi();
              }
            }}
            className="w-full py-3.5 rounded-xl font-bold text-sm btn-primary inline-flex items-center justify-center gap-2"
          >
            {isAllDone ? (
              <>View Final Results <ArrowRight className="w-4 h-4" /></>
            ) : (
              <><RefreshCw className="w-4 h-4" /> Start Round {roundSummary.round + 1}</>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Batch Summary View (5-Question Batch Mode)
  if (batchSummary) {
    const isAllDone = batchSummary.nextBatch > session.total_batches;
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <CelebrationEffects triggerKey={`batch-${session.id}-${batchSummary.batch}`} intensity={isAllDone ? 'high' : 'medium'} />
        <div className="card-editorial border-2 border-emerald-400 bg-emerald-50 p-6 sm:p-8 space-y-5 text-center animate-celebration-pop">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Batch {batchSummary.batch} Mastered!
          </div>
          <h2 className="font-display text-2xl font-bold text-emerald-950">
            {isAllDone ? 'Congratulations! Session Complete!' : `Batch ${batchSummary.nextBatch} Unlocked`}
          </h2>
          <p className="text-sm text-emerald-900">
            {isAllDone
              ? `You mastered all ${session.total_questions} questions in this session.`
              : `Great job! Every question in Batch ${batchSummary.batch} is complete.`}
          </p>
          <button
            type="button"
            onClick={() => {
              if (isAllDone) {
                navigate(`/learning/results/${session.id}`);
              } else {
                setBatchSummary(null);
                resetQuestionUi();
              }
            }}
            className="w-full py-3.5 rounded-xl font-bold text-sm btn-primary inline-flex items-center justify-center gap-2"
          >
            {isAllDone ? (
              <>View Final Results <ArrowRight className="w-4 h-4" /></>
            ) : (
              <><Unlock className="w-4 h-4" /> Continue to Batch {batchSummary.nextBatch}</>
            )}
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="max-w-xl mx-auto card-editorial p-8 text-center space-y-4">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h2 className="font-display text-xl font-bold text-espresso">Session Complete!</h2>
        <button
          onClick={() => navigate(`/learning/results/${session.id}`)}
          className="px-6 py-3 rounded-xl font-semibold text-sm btn-primary"
        >
          View Results
        </button>
      </div>
    );
  }

  const handleSubmitAnswer = (isCorrect: boolean) => {
    recordQuestionAttempt(currentQuestion.id, isCorrect, user?.id);
    setFeedback({ isCorrect, explanation: currentQuestion.answer_text });

    if (session.learning_flow === 'mcq_rounds') {
      const nextAnswered = [...session.round_answered_ids, currentQuestion.id];
      const nextCorrect = isCorrect ? [...session.round_correct_ids, currentQuestion.id] : session.round_correct_ids;
      const nextWrong = !isCorrect ? [...session.round_wrong_ids, currentQuestion.id] : session.round_wrong_ids;
      const nextCompleted = isCorrect
        ? Array.from(new Set([...session.completed_questions, currentQuestion.id]))
        : session.completed_questions;
      const nextFirstTry =
        isCorrect && session.round_number === 1
          ? session.first_attempt_correct_count + 1
          : session.first_attempt_correct_count;
      const nextRetries = !isCorrect ? session.required_retry_count + 1 : session.required_retry_count;

      persist({
        ...session,
        round_answered_ids: nextAnswered,
        round_correct_ids: nextCorrect,
        round_wrong_ids: nextWrong,
        completed_questions: nextCompleted,
        first_attempt_correct_count: nextFirstTry,
        required_retry_count: nextRetries,
        total_attempts: session.total_attempts + 1,
      });
    }
  };

  const handleAdvanceNext = () => {
    if (!feedback) return;

    if (session.learning_flow === 'mcq_rounds') {
      const roundDone = session.round_answered_ids.length >= session.round_queue.length;
      if (roundDone) {
        const wrongList = session.round_wrong_ids;
        const done = wrongList.length === 0;
        const finishedRound = session.round_number;
        const correctCount = session.round_correct_ids.length;
        const updated: LearningSession = done
          ? { ...session, status: 'completed' }
          : {
              ...session,
              round_number: session.round_number + 1,
              round_queue: wrongList,
              round_answered_ids: [],
              round_correct_ids: [],
              round_wrong_ids: [],
            };
        persist(updated);
        setRoundSummary({
          round: finishedRound,
          correct: correctCount,
          wrong: wrongList.length,
          nextCount: wrongList.length,
        });
      }
      resetQuestionUi();
      return;
    }

    // Batch-5 mode (descriptive or interactive_2m)
    const isCorrect = feedback.isCorrect;
    const remainingQueue = session.batch_queue.slice(1);
    const nextQueue = isCorrect ? remainingQueue : [...remainingQueue, currentQuestion.id];
    const nextBatchCompleted = isCorrect
      ? Array.from(new Set([...session.batch_completed_ids, currentQuestion.id]))
      : session.batch_completed_ids;
    const nextOverallCompleted = isCorrect
      ? Array.from(new Set([...session.completed_questions, currentQuestion.id]))
      : session.completed_questions;
    const firstTryMap = { ...session.batch_first_try_results };
    const isFirstTry = !(currentQuestion.id in firstTryMap);
    if (isFirstTry) firstTryMap[currentQuestion.id] = isCorrect;

    const nextFirstTryCount = isFirstTry && isCorrect
      ? session.first_attempt_correct_count + 1
      : session.first_attempt_correct_count;
    const nextRetries = !isCorrect ? session.required_retry_count + 1 : session.required_retry_count;

    if (nextQueue.length === 0) {
      const finishedBatch = session.current_batch;
      const nextBatchNum = finishedBatch + 1;
      if (nextBatchNum > session.total_batches) {
        persist({
          ...session,
          batch_queue: [],
          batch_completed_ids: nextBatchCompleted,
          batch_first_try_results: firstTryMap,
          completed_questions: nextOverallCompleted,
          first_attempt_correct_count: nextFirstTryCount,
          required_retry_count: nextRetries,
          total_attempts: session.total_attempts + 1,
          status: 'completed',
        });
      } else {
        const start = (nextBatchNum - 1) * session.batch_size;
        const nextBatchIds = session.question_ids.slice(start, start + session.batch_size);
        persist({
          ...session,
          current_batch: nextBatchNum,
          batch_question_ids: nextBatchIds,
          batch_queue: [...nextBatchIds],
          batch_completed_ids: [],
          batch_first_try_results: firstTryMap,
          completed_questions: nextOverallCompleted,
          first_attempt_correct_count: nextFirstTryCount,
          required_retry_count: nextRetries,
          total_attempts: session.total_attempts + 1,
        });
      }
      setBatchSummary({ batch: finishedBatch, nextBatch: nextBatchNum });
    } else {
      persist({
        ...session,
        batch_queue: nextQueue,
        batch_completed_ids: nextBatchCompleted,
        batch_first_try_results: firstTryMap,
        completed_questions: nextOverallCompleted,
        first_attempt_correct_count: nextFirstTryCount,
        required_retry_count: nextRetries,
        total_attempts: session.total_attempts + 1,
      });
    }
    resetQuestionUi();
  };

  const progressPct = Math.round(
    (session.completed_questions.length / Math.max(1, session.total_questions)) * 100
  );

  // Interactive 2M Check
  const handleCheckInteractive = () => {
    const spec = currentQuestion.interactive_2m;
    if (!spec) return;
    const allCorrect = spec.expected_answers.every(
      (exp, idx) => (interactivePlaced[idx] || '').trim().toLowerCase() === exp.trim().toLowerCase()
    );
    handleSubmitAnswer(allCorrect);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header Progress */}
      <div className="card-editorial p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-espresso-secondary hover:text-espresso"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Save & Exit
          </Link>
          <span className="text-xs font-bold text-espresso tabular-nums">
            {session.learning_flow === 'mcq_rounds'
              ? `Round ${session.round_number} • ${session.round_answered_ids.length}/${session.round_queue.length}`
              : `Batch ${session.current_batch}/${session.total_batches} • ${session.batch_completed_ids.length}/${session.batch_question_ids.length}`}
          </span>
        </div>
        <div className="w-full h-2 bg-sand-selected rounded-full overflow-hidden">
          <div className="h-full bg-espresso rounded-full transition-all" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex items-center justify-between text-[11px] text-espresso-secondary">
          <span className="truncate">{session.chapter_title}</span>
          <span className="font-semibold text-espresso shrink-0 tabular-nums">
            Mastered: {session.completed_questions.length}/{session.total_questions} ({progressPct}%)
          </span>
        </div>
      </div>

      {/* Question Card */}
      <div className="card-editorial p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-espresso text-ivory font-bold">
            Ch {currentQuestion.chapter_number} • Q{currentQuestion.question_number}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-sand-selected text-espresso font-semibold">
            {QUESTION_TYPE_LABELS[currentQuestion.question_type]?.short}
          </span>
          {session.learning_flow === 'batch_5' && session.batch_queue.length > 0 && (
            <span className="px-2.5 py-1 rounded-lg bg-ivory border border-sand-border text-espresso-secondary font-medium">
              {session.batch_queue.length} left in batch
            </span>
          )}
        </div>

        <h2 className="text-base sm:text-xl font-bold text-espresso leading-relaxed">
          {currentQuestion.question_text}
        </h2>

        {/* MCQ Options */}
        {currentQuestion.question_type === 'mcq' && displayOptions.length > 0 && (
          <div className="space-y-2.5">
            {displayOptions.map((opt) => {
              const chosen = selectedOpt === opt.key;
              const showCorrect = feedback && opt.key === currentQuestion.correct_answer;
              const showWrong = feedback && chosen && opt.key !== currentQuestion.correct_answer;
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => setSelectedOpt(opt.key)}
                  className={`w-full text-left p-4 rounded-xl border-2 text-sm sm:text-base transition-all flex items-start gap-3 ${
                    showCorrect
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold'
                      : showWrong
                        ? 'border-red-500 bg-red-50 text-red-950 font-semibold'
                        : chosen
                          ? 'border-espresso bg-sand-selected text-espresso font-semibold'
                          : 'border-sand-border bg-ivory hover:border-champagne text-espresso'
                  }`}
                >
                  <span className="w-7 h-7 rounded-lg bg-white border border-sand-border flex items-center justify-center text-xs font-bold shrink-0">
                    {opt.display_key || opt.key}
                  </span>
                  <span className="leading-snug">{opt.text}</span>
                </button>
              );
            })}

            {!feedback && (
              <button
                type="button"
                disabled={!selectedOpt}
                onClick={() => handleSubmitAnswer(selectedOpt === currentQuestion.correct_answer)}
                className="w-full py-3.5 rounded-xl font-bold text-sm btn-primary disabled:opacity-40"
              >
                Check Answer
              </button>
            )}
          </div>
        )}

        {/* Interactive 2M Mode */}
        {session.mode === 'interactive_2m' && currentQuestion.interactive_2m && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-ivory border border-sand-border text-sm sm:text-base leading-loose text-espresso">
              {currentQuestion.interactive_2m.segments.map((seg, idx) => {
                if (seg.type === 'text') return <span key={idx}>{seg.content}</span>;
                const bIdx = seg.blank_index ?? 0;
                const placed = interactivePlaced[bIdx];
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      if (!placed) return;
                      const copy = { ...interactivePlaced };
                      delete copy[bIdx];
                      setInteractivePlaced(copy);
                    }}
                    className={`inline-flex items-center px-3 py-0.5 mx-1 rounded-lg border-2 text-xs sm:text-sm font-bold min-w-[72px] justify-center ${
                      placed
                        ? 'border-espresso bg-sand-selected text-espresso'
                        : 'border-dashed border-champagne bg-cream text-taupe'
                    }`}
                  >
                    {placed || `Blank ${bIdx + 1}`}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              {currentQuestion.interactive_2m.options.map((chip) => {
                const used = Object.values(interactivePlaced).includes(chip.text);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={used || Boolean(feedback)}
                    onClick={() => {
                      const nextEmpty = Array.from(
                        { length: currentQuestion.interactive_2m!.blank_count },
                        (_, i) => i
                      ).find((i) => !interactivePlaced[i]);
                      if (nextEmpty !== undefined) {
                        setInteractivePlaced({ ...interactivePlaced, [nextEmpty]: chip.text });
                      }
                    }}
                    className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                      used
                        ? 'opacity-40 border-sand-border bg-sand-hover'
                        : 'border-sand-border bg-ivory hover:border-espresso text-espresso'
                    }`}
                  >
                    {chip.text}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold"
              >
                <Lightbulb className="w-3.5 h-3.5" /> {showHint ? 'Hide Hint' : 'Hint'}
              </button>
              {!feedback && (
                <button
                  type="button"
                  disabled={
                    Object.keys(interactivePlaced).length <
                    currentQuestion.interactive_2m.blank_count
                  }
                  onClick={handleCheckInteractive}
                  className="px-6 py-2.5 rounded-xl font-bold text-sm btn-primary disabled:opacity-40"
                >
                  Check Blanks
                </button>
              )}
            </div>
            {showHint && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Starting letters: <strong>{currentQuestion.interactive_2m.hint_summary}</strong>
              </div>
            )}
          </div>
        )}

        {/* Standard Descriptive (2M / 5M Self-Check) */}
        {currentQuestion.question_type !== 'mcq' && session.mode !== 'interactive_2m' && !feedback && (
          <div className="space-y-4">
            {!answerShown ? (
              <button
                type="button"
                onClick={() => setAnswerShown(true)}
                className="w-full py-3.5 rounded-xl font-bold text-sm btn-primary inline-flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" /> Reveal Official Answer
              </button>
            ) : (
              <>
                <div className="p-4 sm:p-5 rounded-2xl bg-ivory border border-sand-border">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-taupe mb-2">
                    Official Answer
                  </div>
                  <RichAnswerText text={currentQuestion.answer_text} className="text-sm sm:text-base" />
                </div>
                <div className="text-xs font-semibold text-espresso-secondary text-center">
                  Did you recall this answer accurately?
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSubmitAnswer(false)}
                    className="py-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-300 text-red-800 font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-4 h-4" /> Need Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitAnswer(true)}
                    className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" /> I Got It!
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`p-4 sm:p-5 rounded-2xl border-2 space-y-3 ${
              feedback.isCorrect
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : 'border-red-400 bg-red-50 text-red-950'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
              {feedback.isCorrect ? (
                <><CheckCircle2 className="w-5 h-5 text-emerald-600" /> Correct! Great job.</>
              ) : (
                <><XCircle className="w-5 h-5 text-red-600" /> Incorrect — added to your retry queue.</>
              )}
            </div>
            {currentQuestion.question_type !== 'mcq' && (
              <div className="p-3 rounded-xl bg-white/80 border border-sand-border">
                <RichAnswerText text={currentQuestion.answer_text} className="text-sm" />
              </div>
            )}
            <button
              type="button"
              onClick={handleAdvanceNext}
              className="w-full py-3 rounded-xl font-bold text-sm btn-primary inline-flex items-center justify-center gap-2"
            >
              Next Question <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
