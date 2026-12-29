import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CelebrationPopper } from './CelebrationPopper';
import { UnitSelector } from './UnitSelector';
import {
  loadBookmarks,
  loadProgress,
  setQuestionStatus,
  toggleBookmark,
} from '../lib/progress';
import {
  saveSmartLearningState,
} from '../lib/smartLearning';
import type { Chapter, Question, SmartLearningState } from '../types';

const OPTION_LABELS = ['அ', 'ஆ', 'இ', 'ஈ'];
const BATCH_SIZE = 5;

interface SmartOneMarkBatchProps {
  chapters: Chapter[];
  allOneMarkQuestions: Question[];
  smartState: SmartLearningState;
  onUpdateSmartState: (next: SmartLearningState) => void;
}

export function SmartOneMarkBatch({
  chapters,
  allOneMarkQuestions,
  smartState,
  onUpdateSmartState,
}: SmartOneMarkBatchProps) {
  const [importantOnly, setImportantOnly] = useState(false);
  const [stage, setStage] = useState<'units' | 'quiz' | 'summary'>(() =>
    smartState.oneMark.selectedUnits.length > 0 ? 'quiz' : 'units'
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [roundAnswers, setRoundAnswers] = useState<Record<string, number>>({});
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());

  const selectedSet = useMemo(
    () => new Set(smartState.oneMark.selectedUnits),
    [smartState.oneMark.selectedUnits]
  );

  const masteredSet = useMemo(
    () => new Set(smartState.oneMark.masteredIds),
    [smartState.oneMark.masteredIds]
  );

  const pool = useMemo(() => {
    return allOneMarkQuestions.filter((q) => {
      if (!selectedSet.has(q.chapter_id)) return false;
      if (importantOnly && !q.is_important) return false;
      return true;
    });
  }, [allOneMarkQuestions, selectedSet, importantOnly]);

  const totalBatches = Math.max(1, Math.ceil(pool.length / BATCH_SIZE));
  const safeBatchIndex = Math.min(
    smartState.oneMark.currentBatchIndex,
    Math.max(0, totalBatches - 1)
  );

  const currentBatchOriginals = useMemo(() => {
    const start = safeBatchIndex * BATCH_SIZE;
    return pool.slice(start, start + BATCH_SIZE);
  }, [pool, safeBatchIndex]);

  // Active round questions: either the retry queue (if non-empty & inside current batch) or unmastered questions in this batch
  const activeRoundQuestions = useMemo(() => {
    const retryIds = new Set(smartState.oneMark.retryQueue);
    const retriesInBatch = currentBatchOriginals.filter((q) =>
      retryIds.has(q.id)
    );
    if (retriesInBatch.length > 0) return retriesInBatch;

    const unmastered = currentBatchOriginals.filter(
      (q) => !masteredSet.has(q.id)
    );
    return unmastered.length > 0 ? unmastered : currentBatchOriginals;
  }, [currentBatchOriginals, smartState.oneMark.retryQueue, masteredSet]);

  const batchAllMastered =
    currentBatchOriginals.length > 0 &&
    currentBatchOriginals.every((q) => masteredSet.has(q.id)) &&
    smartState.oneMark.retryQueue.length === 0;

  useEffect(() => {
    setRoundIdx(0);
    setRoundAnswers({});
  }, [safeBatchIndex, smartState.studentId]);

  function handleUnitsChange(nextUnits: string[]) {
    const next: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        selectedUnits: nextUnits,
        currentBatchIndex: 0,
        retryQueue: [],
      },
    };
    onUpdateSmartState(next);
    saveSmartLearningState(next);
  }

  function handleStartBatchSession() {
    if (pool.length === 0) return;
    setRoundIdx(0);
    setRoundAnswers({});
    setStage('quiz');
  }

  function handleSelectOption(q: Question, optIdx: number) {
    if (typeof roundAnswers[q.id] === 'number') return;

    const isCorrect = optIdx === q.correct_option;
    const nextAnswers = { ...roundAnswers, [q.id]: optIdx };
    setRoundAnswers(nextAnswers);

    if (isCorrect) {
      setCelebrateKey((k) => k + 1);
    }

    // Update global progressMap so Dashboard & Chapters reflect real mastery
    const currentProg = loadProgress();
    setQuestionStatus(currentProg, q.id, isCorrect ? 'got_it' : 'practice');

    // Update masteredIds / retryQueue immediately for refresh persistence
    const nextMastered = new Set(smartState.oneMark.masteredIds);
    const nextRetry = new Set(smartState.oneMark.retryQueue);
    if (isCorrect) {
      nextMastered.add(q.id);
      nextRetry.delete(q.id);
    } else {
      nextMastered.delete(q.id);
      nextRetry.add(q.id);
    }

    const nextState: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        masteredIds: Array.from(nextMastered),
        retryQueue: Array.from(nextRetry),
      },
    };
    onUpdateSmartState(nextState);
    saveSmartLearningState(nextState);
  }

  function handleNextInRound() {
    if (roundIdx < activeRoundQuestions.length - 1) {
      setRoundIdx((i) => i + 1);
    } else {
      setStage('summary');
    }
  }

  function handleStartRetryRound() {
    setRoundAnswers({});
    setRoundIdx(0);
    setStage('quiz');
  }

  function handleUnlockNextBatch() {
    if (!batchAllMastered) return;
    const nextIdx = Math.min(safeBatchIndex + 1, totalBatches - 1);
    const nextState: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        currentBatchIndex: nextIdx,
        retryQueue: [],
      },
    };
    onUpdateSmartState(nextState);
    saveSmartLearningState(nextState);
    setRoundAnswers({});
    setRoundIdx(0);
    setStage('quiz');
  }

  function handleToggleBookmark(id: string) {
    setBookmarks((prev) => {
      const next = toggleBookmark(prev, id);
      window.dispatchEvent(new Event('tn12-bookmarks-updated'));
      return next;
    });
  }

  const chapterMap = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters]
  );

  const currentQ = activeRoundQuestions[roundIdx] ?? null;
  const chosenOpt = currentQ ? roundAnswers[currentQ.id] : undefined;
  const isAnswered = typeof chosenOpt === 'number';
  const isCorrect = isAnswered && chosenOpt === currentQ?.correct_option;

  const wrongInRound = activeRoundQuestions.filter(
    (q) => roundAnswers[q.id] !== q.correct_option
  );
  const correctInRound = activeRoundQuestions.length - wrongInRound.length;
  const isAllUnitsDone =
    pool.length > 0 && pool.every((q) => masteredSet.has(q.id));

  return (
    <div className="space-y-5">
      <CelebrationPopper trigger={celebrateKey} />

      {/* Top status bar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-brand-soft px-3 py-1 text-xs font-bold text-brand-dark">
            தொகுதி (Batch) {safeBatchIndex + 1} / {totalBatches}
          </span>
          {smartState.oneMark.retryQueue.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-danger-border bg-danger-soft px-2.5 py-1 text-xs font-semibold text-danger-dark">
              <RotateCcw className="h-3 w-3" />
              மீண்டும் முயற்சி: {smartState.oneMark.retryQueue.length}
            </span>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-slate-50 px-3 py-1 text-xs font-semibold text-heading">
            <input
              type="checkbox"
              checked={importantOnly}
              onChange={(e) => {
                setImportantOnly(e.target.checked);
                setRoundIdx(0);
                setRoundAnswers({});
              }}
              className="h-3.5 w-3.5 accent-[#0C1B48]"
            />
            முக்கியம் மட்டும்
          </label>
        </div>

        <button
          type="button"
          onClick={() => setStage(stage === 'units' ? 'quiz' : 'units')}
          className="rounded-xl border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-heading hover:border-brand-border hover:text-brand"
        >
          {stage === 'units'
            ? 'பயிற்சிக்குத் திரும்பு'
            : `பாடங்களை மாற்று (${smartState.oneMark.selectedUnits.length})`}
        </button>
      </div>

      {stage === 'units' && (
        <UnitSelector
          chapters={chapters}
          questions={allOneMarkQuestions}
          markType="1m"
          selectedUnits={smartState.oneMark.selectedUnits}
          masteredSet={masteredSet}
          onChange={handleUnitsChange}
          onStart={handleStartBatchSession}
          startLabel="5-வினா தொகுதியைத் தொடங்கு"
        />
      )}

      {stage === 'quiz' && (
        <>
          {pool.length === 0 ? (
            <div className="card-surface p-8 text-center">
              <p className="text-sm text-subtle">
                தொடங்குவதற்குக் குறைந்தது ஒரு பாடத்தையாவது தேர்வு செய்.
              </p>
              <button
                type="button"
                onClick={() => setStage('units')}
                className="btn-primary tap-target mt-4 rounded-xl px-5 text-sm font-semibold"
              >
                பாடங்களைத் தேர்வு செய்
              </button>
            </div>
          ) : batchAllMastered && safeBatchIndex >= totalBatches - 1 && isAllUnitsDone ? (
            <div className="card-surface p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-accent text-white shadow-brand">
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-heading">
                அனைத்துத் தொகுதிகளும் நிறைவடைந்தன! 🎉
              </h2>
              <p className="mt-1 text-sm text-subtle">
                தேர்ந்தெடுத்த பாடங்களிலுள்ள {pool.length} ஒரு மதிப்பெண் வினாக்களையும்
                சரியாக முடித்துவிட்டாய்.
              </p>
              <button
                type="button"
                onClick={() => setStage('units')}
                className="btn-primary tap-target mt-5 rounded-xl px-6 text-sm font-semibold"
              >
                வேறு பாடங்களைத் தேர்வு செய்
              </button>
            </div>
          ) : batchAllMastered ? (
            <div className="card-surface p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-soft text-success">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-heading">
                தொகுதி {safeBatchIndex + 1} முழுமையாகத் தேர்ச்சி!
              </h2>
              <p className="mt-1 text-sm text-subtle">
                இந்தத் தொகுதியின் 5 வினாக்களுக்கும் சரியான விடை அளித்துவிட்டாய்.
              </p>
              <button
                type="button"
                onClick={handleUnlockNextBatch}
                className="btn-primary tap-target mt-5 inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold"
              >
                அடுத்த 5 வினாக்கள் (Batch {safeBatchIndex + 2})
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : currentQ ? (
            <div className="mx-auto max-w-4xl space-y-4">
              {/* Batch progress dots */}
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-1.5">
                  {activeRoundQuestions.map((q, i) => {
                    const ans = roundAnswers[q.id];
                    let dotCls = 'bg-slate-200 text-subtle';
                    if (typeof ans === 'number') {
                      dotCls =
                        ans === q.correct_option
                          ? 'bg-success text-white'
                          : 'bg-danger text-white';
                    } else if (i === roundIdx) {
                      dotCls = 'bg-brand text-white ring-2 ring-brand/25';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setRoundIdx(i)}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold transition-all ${dotCls}`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-subtle">
                  வினா {roundIdx + 1} / {activeRoundQuestions.length}
                </span>
              </div>

              <div className="card-surface overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50/70 px-5 py-3.5 sm:px-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-heading px-2.5 py-1 text-xs font-bold text-white">
                      Batch {safeBatchIndex + 1} · Q{roundIdx + 1}
                    </span>
                    {chapterMap.get(currentQ.chapter_id) && (
                      <span className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-subtle">
                        பாடம் {chapterMap.get(currentQ.chapter_id)?.chapter_no}
                      </span>
                    )}
                    {currentQ.is_important && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-dark">
                        <Sparkles className="h-3 w-3" />
                        முக்கியம்
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(currentQ.id)}
                    aria-label="புக்மார்க்"
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                      bookmarks.includes(currentQ.id)
                        ? 'border-warning-border bg-warning-soft text-warning-dark'
                        : 'border-line bg-white text-subtle hover:text-brand'
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${
                        bookmarks.includes(currentQ.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                </div>

                <div className="p-5 sm:p-8">
                  <h2 className="study-text-q mb-6 font-bold text-heading">
                    {currentQ.question_ta}
                  </h2>

                  <div className="space-y-3">
                    {(currentQ.options_ta ?? []).map((opt, idx) => {
                      let btnCls =
                        'border-line bg-white text-heading hover:border-brand-border hover:bg-brand-soft/45';
                      let badgeCls = 'border-line bg-slate-50 text-subtle';

                      if (isAnswered) {
                        if (idx === currentQ.correct_option) {
                          btnCls =
                            'border-success bg-success-soft font-semibold text-[#065F46]';
                          badgeCls = 'border-success bg-success text-white';
                        } else if (idx === chosenOpt) {
                          btnCls =
                            'border-danger bg-danger-soft font-semibold text-[#991B1B]';
                          badgeCls = 'border-danger bg-danger text-white';
                        } else {
                          btnCls = 'border-line/60 bg-slate-50 text-subtle opacity-70';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectOption(currentQ, idx)}
                          className={`press-feedback tap-target flex w-full items-center gap-4 rounded-2xl border-[1.5px] px-4 py-3.5 text-left ${btnCls}`}
                        >
                          <span
                            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${badgeCls}`}
                          >
                            {OPTION_LABELS[idx] ?? idx + 1}
                          </span>
                          <span className="study-text-body flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isAnswered && (
                  <div
                    className={`flex flex-col gap-3 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 ${
                      isCorrect
                        ? 'border-success-border bg-success-soft/75'
                        : 'border-danger-border bg-danger-soft/75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 text-success-dark" />
                      ) : (
                        <XCircle className="h-5 w-5 text-danger-dark" />
                      )}
                      <p
                        className={`text-sm font-bold ${
                          isCorrect ? 'text-[#065F46]' : 'text-[#991B1B]'
                        }`}
                      >
                        {isCorrect
                          ? 'மிகச் சரி!'
                          : `தவறு — சரியான விடை: ${
                              (currentQ.options_ta ?? [])[
                                currentQ.correct_option ?? 0
                              ] ?? ''
                            }`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextInRound}
                      className="btn-primary tap-target inline-flex items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold"
                    >
                      {roundIdx < activeRoundQuestions.length - 1
                        ? 'அடுத்த வினா'
                        : 'தொகுதி முடிவைக் காண்க'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </>
      )}

      {stage === 'summary' && (
        <div className="card-surface animate-fade-up mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                wrongInRound.length === 0
                  ? 'bg-success-soft text-success'
                  : 'bg-warning-soft text-warning'
              }`}
            >
              {wrongInRound.length === 0 ? (
                <Trophy className="h-7 w-7" />
              ) : (
                <RotateCcw className="h-7 w-7" />
              )}
            </div>
            <h2 className="mt-3 text-2xl font-bold text-heading">
              முடிவு: {correctInRound} / {activeRoundQuestions.length}
            </h2>
            <p className="mt-1 text-sm text-subtle">
              {wrongInRound.length === 0
                ? 'இந்தத் தொகுதியில் உள்ள அனைத்து வினாக்களையும் சரியாக முடித்துவிட்டாய்!'
                : `${wrongInRound.length} தவறான வினாக்களை மீண்டும் சரியாகப் பதிலளித்த பின்னரே அடுத்த தொகுதி திறக்கும்.`}
            </p>
          </div>

          {/* Per-question breakdown */}
          <div className="space-y-2">
            {activeRoundQuestions.map((q, idx) => {
              const ok = roundAnswers[q.id] === q.correct_option;
              return (
                <div
                  key={q.id}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
                    ok
                      ? 'border-success-border bg-success-soft/50'
                      : 'border-danger-border bg-danger-soft/50'
                  }`}
                >
                  {ok ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-danger" />
                  )}
                  <span className="text-xs font-bold text-heading">Q{idx + 1}</span>
                  <p className="min-w-0 flex-1 truncate text-sm font-medium text-heading">
                    {q.question_ta}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      ok
                        ? 'bg-success text-white'
                        : 'bg-danger text-white'
                    }`}
                  >
                    {ok ? 'சரி' : 'தவறு'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-3 border-t border-line pt-4">
            {wrongInRound.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={handleStartRetryRound}
                  className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold"
                >
                  <RotateCcw className="h-4 w-4" />
                  தவறான {wrongInRound.length} வினாக்களை மட்டும் மீண்டும் செய்
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-slate-50 px-4 py-2 text-xs font-semibold text-subtle">
                  <Lock className="h-3.5 w-3.5" />
                  அடுத்த தொகுதி பூட்டப்பட்டுள்ளது
                </span>
              </>
            ) : safeBatchIndex < totalBatches - 1 ? (
              <button
                type="button"
                onClick={handleUnlockNextBatch}
                className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold"
              >
                அடுத்த 5 வினாக்கள் (Batch {safeBatchIndex + 2})
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStage('units')}
                className="btn-primary tap-target rounded-xl px-6 text-sm font-semibold"
              >
                வேறு பாடங்களைத் தேர்வு செய்
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
