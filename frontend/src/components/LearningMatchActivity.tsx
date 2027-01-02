import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Lightbulb,
  RefreshCw,
  Shuffle,
  Sparkles,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { CelebrationEffects } from './CelebrationEffects';
import { RichAnswerText } from './RichAnswerText';
import type { LearningPendingBatchMatch } from '../types/platform';
import { buildMatchBatchForSession, recordQuestionAttempt } from '../services/platformApi';
import { QUESTION_TYPE_LABELS } from '../utils/format';

interface LearningMatchActivityProps {
  sessionId: string;
  chapterTitle: string;
  totalBatches: number;
  totalQuestions: number;
  completedCount: number;
  pendingMatch: LearningPendingBatchMatch;
  userId?: string;
  onUpdateMatch: (updated: LearningPendingBatchMatch) => void;
  onBatchComplete: (matchedQids: string[]) => void;
}

export const LearningMatchActivity: React.FC<LearningMatchActivityProps> = ({
  sessionId,
  chapterTitle,
  totalBatches,
  totalQuestions,
  completedCount,
  pendingMatch,
  userId,
  onUpdateMatch,
  onBatchComplete,
}) => {
  const [liveMatch, setLiveMatch] = useState<LearningPendingBatchMatch>(pendingMatch);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [selectedAnswerKey, setSelectedAnswerKey] = useState<string | null>(null);
  const [openHintQid, setOpenHintQid] = useState<string | null>(null);
  const [pairFeedback, setPairFeedback] = useState<{
    type: 'correct' | 'wrong';
    message: string;
  } | null>(null);
  const [wrongFlashPair, setWrongFlashPair] = useState<{
    questionId: string;
    answerKey: string;
  } | null>(null);
  const [retryCount, setRetryCount] = useState<number | null>(null);
  const [batchDone, setBatchDone] = useState(false);

  useEffect(() => {
    setLiveMatch(pendingMatch);
    setSelectedQuestionId(null);
    setSelectedAnswerKey(null);
    setOpenHintQid(null);
    setPairFeedback(null);
    setWrongFlashPair(null);
    setRetryCount(null);
    setBatchDone(false);
  }, [pendingMatch.batch_number, pendingMatch.round_number, sessionId]);

  useEffect(() => {
    if (!wrongFlashPair) return;
    const t = window.setTimeout(() => setWrongFlashPair(null), 1000);
    return () => window.clearTimeout(t);
  }, [wrongFlashPair]);

  const answerByKey = useMemo(
    () => new Map(liveMatch.shuffled_answers.map((a) => [a.answer_key, a])),
    [liveMatch.shuffled_answers]
  );

  const matchedQids = new Set(liveMatch.matched_qids);
  const matchedAnswerKeys = new Set(liveMatch.matched_answer_keys);
  const wrongQidsSet = new Set(liveMatch.wrong_qids);

  const attemptPairMatch = (questionId: string, answerKey: string) => {
    if (retryCount !== null || batchDone) return;
    const isCorrect = questionId === answerKey;
    recordQuestionAttempt(questionId, isCorrect, userId);

    setSelectedQuestionId(null);
    setSelectedAnswerKey(null);

    if (isCorrect) {
      const nextMatchedQids = [...liveMatch.matched_qids, questionId];
      const nextMatchedAns = [...liveMatch.matched_answer_keys, answerKey];
      const updatedQuestions = liveMatch.questions.map((q) =>
        q.question_id === questionId ? { ...q, is_matched: true, matched_answer_key: answerKey } : q
      );
      const updatedAnswers = liveMatch.shuffled_answers.map((a) =>
        a.answer_key === answerKey ? { ...a, is_matched: true } : a
      );
      const nextMatch: LearningPendingBatchMatch = {
        ...liveMatch,
        matched_qids: nextMatchedQids,
        matched_answer_keys: nextMatchedAns,
        total_match_attempts: liveMatch.total_match_attempts + 1,
        questions: updatedQuestions,
        shuffled_answers: updatedAnswers,
      };
      setLiveMatch(nextMatch);
      onUpdateMatch(nextMatch);

      if (nextMatchedQids.length >= liveMatch.total_pairs) {
        if (nextMatch.wrong_qids.length > 0) {
          setRetryCount(nextMatch.wrong_qids.length);
          setPairFeedback(null);
        } else {
          setBatchDone(true);
          setPairFeedback(null);
        }
      } else {
        const ansObj = answerByKey.get(answerKey);
        const qObj = liveMatch.questions.find((q) => q.question_id === questionId);
        setPairFeedback({
          type: 'correct',
          message: `Correct Match! Q${qObj?.order_in_batch ?? ''} & Answer ${ansObj?.label ?? ''} struck out.`,
        });
      }
    } else {
      const nextWrongQids = liveMatch.wrong_qids.includes(questionId)
        ? liveMatch.wrong_qids
        : [...liveMatch.wrong_qids, questionId];
      const nextMatch: LearningPendingBatchMatch = {
        ...liveMatch,
        wrong_qids: nextWrongQids,
        wrong_attempts_count: liveMatch.wrong_attempts_count + 1,
        total_match_attempts: liveMatch.total_match_attempts + 1,
      };
      setLiveMatch(nextMatch);
      onUpdateMatch(nextMatch);
      setWrongFlashPair({ questionId, answerKey });
      setPairFeedback({
        type: 'wrong',
        message: `Incorrect Match (Attempt #${nextMatch.wrong_attempts_count}) — this question will repeat after all ${liveMatch.total_pairs} matches finish.`,
      });
    }
  };

  const handleQuestionTap = (questionId: string) => {
    if (matchedQids.has(questionId) || retryCount !== null || batchDone) return;
    if (selectedAnswerKey && !matchedAnswerKeys.has(selectedAnswerKey)) {
      attemptPairMatch(questionId, selectedAnswerKey);
      return;
    }
    setSelectedQuestionId((prev) => (prev === questionId ? null : questionId));
  };

  const handleAnswerTap = (answerKey: string) => {
    if (matchedAnswerKeys.has(answerKey) || retryCount !== null || batchDone) return;
    if (selectedQuestionId && !matchedQids.has(selectedQuestionId)) {
      attemptPairMatch(selectedQuestionId, answerKey);
      return;
    }
    setSelectedAnswerKey((prev) => (prev === answerKey ? null : answerKey));
  };

  const handleStartRetryRound = () => {
    const nextRetry = buildMatchBatchForSession(
      liveMatch.wrong_qids,
      liveMatch.batch_number,
      liveMatch.round_number + 1
    );
    setLiveMatch(nextRetry);
    onUpdateMatch(nextRetry);
    setRetryCount(null);
    setPairFeedback(null);
  };

  const selectedQuestion = liveMatch.questions.find((q) => q.question_id === selectedQuestionId) || null;
  const selectedAnswer = selectedAnswerKey ? answerByKey.get(selectedAnswerKey) || null : null;

  if (retryCount !== null) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="card-editorial p-6 sm:p-8 border-2 border-red-300 space-y-5">
          <div className="flex items-start gap-3">
            <RefreshCw className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-espresso-secondary">{chapterTitle}</div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-espresso mt-0.5">
                Batch {liveMatch.batch_number} • Match Round {liveMatch.round_number} Done
              </h1>
              <p className="text-sm text-espresso-secondary mt-1">
                You missed <strong className="text-red-700">{retryCount} question(s)</strong> during this round.
                Repeat only the missed pairs until you match them cleanly with zero errors!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleStartRetryRound}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold btn-primary"
          >
            <RefreshCw className="w-4 h-4" />
            Repeat {retryCount} Missed Match{retryCount === 1 ? '' : 'es'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (batchDone) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <CelebrationEffects
          triggerKey={`match-${sessionId}-${liveMatch.batch_number}`}
          intensity={liveMatch.batch_number >= totalBatches ? 'high' : 'medium'}
        />
        <div className="card-editorial border-2 border-emerald-400 bg-emerald-50 p-6 sm:p-8 space-y-5 animate-celebration-pop">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            Batch {liveMatch.batch_number} Matched 100%!
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-xl font-bold text-emerald-950">
                Batch {liveMatch.batch_number} Matching Complete!
              </h2>
              <p className="text-sm text-emerald-900 mt-1">
                Every pair in this batch matched cleanly with zero errors.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onBatchComplete(liveMatch.questions.map((q) => q.question_id))}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold btn-primary"
          >
            {liveMatch.batch_number >= totalBatches ? (
              <>
                View Final Results <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4" />
                Proceed to Batch {liveMatch.batch_number + 1}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 sm:space-y-5">
      <div className="card-editorial p-4 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-espresso text-ivory text-xs font-bold">
                <Shuffle className="w-3.5 h-3.5 text-champagne" />
                Batch {liveMatch.batch_number} of {totalBatches} • Round {liveMatch.round_number}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ivory border border-sand-border text-espresso text-xs font-semibold tabular-nums">
                Overall: {completedCount} / {totalQuestions}
              </span>
            </div>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-espresso mt-2">
              Match the Correct Answer
            </h1>
            <p className="text-xs sm:text-sm text-espresso-secondary mt-0.5">
              Tap any Question and then its matching Shuffled Answer. Correct pairs strike out immediately.
            </p>
          </div>
          <div className="flex sm:flex-col gap-2 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-ivory border border-sand-border text-center">
              <div className="text-[11px] text-espresso-secondary">Matched</div>
              <div className="font-display text-base font-bold text-emerald-700 tabular-nums">
                {matchedQids.size} / {liveMatch.total_pairs}
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-ivory border border-sand-border text-center">
              <div className="text-[11px] text-espresso-secondary">Wrong</div>
              <div className={`font-display text-base font-bold tabular-nums ${liveMatch.wrong_attempts_count > 0 ? 'text-red-700' : 'text-espresso'}`}>
                {liveMatch.wrong_attempts_count}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Selection Bar */}
      <div className="sticky top-[3.75rem] z-10">
        {selectedQuestion ? (
          <div className="rounded-2xl border-2 border-espresso bg-espresso text-ivory px-4 py-3 shadow-editorial-lg flex items-center justify-between gap-3">
            <div className="min-w-0 text-xs sm:text-sm">
              <span className="font-bold text-champagne mr-1.5">Selected Q{selectedQuestion.order_in_batch}:</span>
              <span className="truncate inline-block max-w-full align-bottom">{selectedQuestion.question_text}</span>
              <div className="text-[11px] text-[#E7DCCB] mt-0.5">Now tap the matching Shuffled Answer</div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedQuestionId(null)}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold shrink-0"
            >
              Cancel
            </button>
          </div>
        ) : selectedAnswer ? (
          <div className="rounded-2xl border-2 border-espresso bg-espresso text-ivory px-4 py-3 shadow-editorial-lg flex items-center justify-between gap-3">
            <div className="min-w-0 text-xs sm:text-sm">
              <span className="font-bold text-champagne mr-1.5">Selected Answer {selectedAnswer.label}</span>
              <div className="text-[11px] text-[#E7DCCB] mt-0.5">Now tap the matching Question</div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAnswerKey(null)}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold shrink-0"
            >
              Cancel
            </button>
          </div>
        ) : pairFeedback ? (
          <div
            className={`rounded-2xl border-2 px-4 py-3 shadow-editorial flex items-start gap-2.5 text-xs sm:text-sm font-semibold ${
              pairFeedback.type === 'correct'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : 'border-red-400 bg-red-50 text-red-950'
            }`}
          >
            {pairFeedback.type === 'correct' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span>{pairFeedback.message}</span>
          </div>
        ) : (
          <div className="rounded-2xl border border-sand-border bg-ivory/95 px-4 py-2.5 text-xs sm:text-sm text-espresso-secondary flex items-center gap-2 shadow-editorial">
            <AlertCircle className="w-4 h-4 text-champagne shrink-0" />
            <span>Tap any Question, then tap its matching Answer (or vice versa).</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 items-start">
        {/* Questions */}
        <div className="card-editorial p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-sand-border">
            <h2 className="font-display text-sm sm:text-base font-bold text-espresso">
              Questions ({liveMatch.total_pairs - matchedQids.size} remaining)
            </h2>
          </div>
          <div className="space-y-2.5">
            {liveMatch.questions.map((q) => {
              const isMatched = matchedQids.has(q.question_id);
              const isSelected = selectedQuestionId === q.question_id;
              const isFlashingWrong = wrongFlashPair?.questionId === q.question_id;
              const hadWrongEarlier = wrongQidsSet.has(q.question_id);
              const isHintOpen = !isMatched && openHintQid === q.question_id;
              return (
                <div
                  key={q.question_id}
                  onClick={() => handleQuestionTap(q.question_id)}
                  className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all space-y-2 cursor-pointer ${
                    isMatched
                      ? 'border-emerald-300 bg-emerald-50/75 opacity-65 cursor-default'
                      : isFlashingWrong
                        ? 'border-red-500 bg-red-50 ring-2 ring-red-200'
                        : isSelected
                          ? 'border-espresso bg-sand-selected ring-2 ring-champagne/60 shadow-sm'
                          : 'border-sand-border bg-ivory hover:border-champagne'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className={`px-2 py-0.5 rounded-lg font-bold ${isMatched ? 'bg-emerald-600 text-white' : isSelected ? 'bg-espresso text-ivory' : 'bg-sand-selected text-espresso'}`}>
                        Q{q.order_in_batch}
                      </span>
                      <span className="text-[11px] text-espresso-secondary">
                        Ch {q.chapter_number} • {QUESTION_TYPE_LABELS[q.question_type]?.short}
                      </span>
                    </div>
                    {isMatched ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        <Check className="w-3 h-3" /> Matched
                      </span>
                    ) : isFlashingWrong ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[11px] font-bold">
                        <X className="w-3 h-3" /> Wrong
                      </span>
                    ) : hadWrongEarlier ? (
                      <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-semibold">
                        Will repeat
                      </span>
                    ) : null}
                  </div>
                  <p className={`text-sm font-bold leading-relaxed ${isMatched ? 'line-through decoration-2 decoration-emerald-700 text-emerald-950/75' : 'text-espresso'}`}>
                    {q.question_text}
                  </p>
                  {!isMatched && q.hint && (
                    <div onClick={(e) => e.stopPropagation()} className="pt-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => setOpenHintQid((prev) => (prev === q.question_id ? null : q.question_id))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold"
                      >
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                        {isHintOpen ? 'Hide Hint' : 'Show Hint'}
                      </button>
                      {isHintOpen && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900">
                          <div className="font-semibold">{q.hint.summary}</div>
                          {q.hint.clues.map((c, ci) => (
                            <div key={ci} className="mt-1">• {c}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Shuffled Answers */}
        <div className="card-editorial p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-sand-border">
            <h2 className="font-display text-sm sm:text-base font-bold text-espresso">Shuffled Answers</h2>
          </div>
          <div className="space-y-2.5">
            {liveMatch.shuffled_answers.map((ans) => {
              const isMatched = matchedAnswerKeys.has(ans.answer_key);
              const isSelected = selectedAnswerKey === ans.answer_key;
              const isFlashingWrong = wrongFlashPair?.answerKey === ans.answer_key;
              return (
                <button
                  key={ans.answer_key}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleAnswerTap(ans.answer_key)}
                  className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all space-y-2 ${
                    isMatched
                      ? 'border-emerald-300 bg-emerald-50/75 opacity-65 cursor-default'
                      : isFlashingWrong
                        ? 'border-red-500 bg-red-50 ring-2 ring-red-200'
                        : isSelected
                          ? 'border-espresso bg-sand-selected ring-2 ring-champagne/60 shadow-sm'
                          : 'border-sand-border bg-ivory hover:border-champagne'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${isMatched ? 'bg-emerald-600 text-white' : isSelected ? 'bg-espresso text-ivory' : 'bg-sand-selected text-espresso'}`}>
                      Answer {ans.label}
                    </span>
                    {isMatched ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        <Check className="w-3 h-3" /> Matched
                      </span>
                    ) : isSelected ? (
                      <span className="text-[11px] font-bold text-espresso">Selected</span>
                    ) : null}
                  </div>
                  <div className={isMatched ? 'line-through opacity-75' : ''}>
                    <RichAnswerText text={ans.answer_text} className="text-sm" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
