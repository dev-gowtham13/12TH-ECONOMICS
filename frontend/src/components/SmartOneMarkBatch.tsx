import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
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
import { saveSmartLearningState } from '../lib/smartLearning';
import type {
  Chapter,
  OneMarkBatchAttempt,
  Question,
  SmartLearningState,
} from '../types';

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
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [lastAttempt, setLastAttempt] = useState<OneMarkBatchAttempt | null>(
    null
  );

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
  const unlockedBatchIndex = Math.min(
    smartState.oneMark.unlockedBatchIndex ?? 0,
    Math.max(0, totalBatches - 1)
  );
  const safeBatchIndex = Math.min(
    smartState.oneMark.currentBatchIndex,
    unlockedBatchIndex
  );

  const completedBatchesSet = useMemo(
    () => new Set(smartState.oneMark.completedBatches ?? []),
    [smartState.oneMark.completedBatches]
  );

  const currentBatchQuestions = useMemo(() => {
    const start = safeBatchIndex * BATCH_SIZE;
    return pool.slice(start, start + BATCH_SIZE);
  }, [pool, safeBatchIndex]);

  // Temporary draft answers persisted per batch index during the attempt
  const batchKey = String(safeBatchIndex);
  const draftAnswers: Record<string, number> = useMemo(
    () => smartState.oneMark.draftAnswers?.[batchKey] ?? {},
    [smartState.oneMark.draftAnswers, batchKey]
  );

  const answeredCount = currentBatchQuestions.filter(
    (q) => typeof draftAnswers[q.id] === 'number'
  ).length;
  const allBatchAnswered =
    currentBatchQuestions.length > 0 &&
    answeredCount === currentBatchQuestions.length;

  useEffect(() => {
    setRoundIdx(0);
    setLastAttempt(null);
  }, [safeBatchIndex, smartState.studentId]);

  function handleUnitsChange(nextUnits: string[]) {
    const next: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        selectedUnits: nextUnits,
        currentBatchIndex: 0,
        unlockedBatchIndex: 0,
        completedBatches: [],
        retryQueue: [],
        draftAnswers: {},
      },
    };
    onUpdateSmartState(next);
    saveSmartLearningState(next);
    setLastAttempt(null);
  }

  function handleStartBatchSession() {
    if (pool.length === 0) return;
    setRoundIdx(0);
    setLastAttempt(null);
    setStage('quiz');
  }

  function handleSelectBadge(idx: number) {
    if (idx > unlockedBatchIndex || idx < 0 || idx >= totalBatches) return;
    const nextState: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        currentBatchIndex: idx,
      },
    };
    onUpdateSmartState(nextState);
    saveSmartLearningState(nextState);
    setRoundIdx(0);
    setLastAttempt(null);
    setStage('quiz');
  }

  function handleSelectOption(q: Question, optIdx: number) {
    // Save answer temporarily without revealing correctness
    const prevDrafts = smartState.oneMark.draftAnswers ?? {};
    const nextBatchDraft = {
      ...(prevDrafts[batchKey] ?? {}),
      [q.id]: optIdx,
    };

    const nextState: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        draftAnswers: {
          ...prevDrafts,
          [batchKey]: nextBatchDraft,
        },
      },
    };
    onUpdateSmartState(nextState);
    saveSmartLearningState(nextState);
  }

  function handleSubmitBatch() {
    if (!allBatchAnswered) return;

    const correctIds: string[] = [];
    const wrongIds: string[] = [];
    const progress = loadProgress();

    for (const q of currentBatchQuestions) {
      const chosen = draftAnswers[q.id];
      const ok = chosen === q.correct_option;
      if (ok) {
        correctIds.push(q.id);
        setQuestionStatus(progress, q.id, 'got_it');
      } else {
        wrongIds.push(q.id);
        setQuestionStatus(progress, q.id, 'practice');
      }
    }

    const score = correctIds.length;
    const total = currentBatchQuestions.length;
    const passed = wrongIds.length === 0 && total > 0;

    const attempt: OneMarkBatchAttempt = {
      id: `1m-${Date.now().toString(36)}`,
      batchIndex: safeBatchIndex,
      score,
      total,
      correctIds,
      wrongIds,
      answers: { ...draftAnswers },
      createdAt: new Date().toISOString(),
    };

    const nextMastered = new Set(smartState.oneMark.masteredIds);
    const nextCompleted = new Set(smartState.oneMark.completedBatches ?? []);
    let nextUnlocked = unlockedBatchIndex;

    if (passed) {
      for (const id of correctIds) nextMastered.add(id);
      nextCompleted.add(safeBatchIndex);
      if (safeBatchIndex + 1 < totalBatches) {
        nextUnlocked = Math.max(nextUnlocked, safeBatchIndex + 1);
      }
      setCelebrateKey((k) => k + 1);
    }

    const prevDrafts = { ...(smartState.oneMark.draftAnswers ?? {}) };
    delete prevDrafts[batchKey];

    const nextState: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        masteredIds: Array.from(nextMastered),
        retryQueue: wrongIds,
        unlockedBatchIndex: nextUnlocked,
        completedBatches: Array.from(nextCompleted),
        draftAnswers: prevDrafts,
        attemptHistory: [
          attempt,
          ...(smartState.oneMark.attemptHistory ?? []),
        ].slice(0, 50),
      },
    };

    onUpdateSmartState(nextState);
    saveSmartLearningState(nextState);
    setLastAttempt(attempt);
    setStage('summary');
  }

  function handleRepeatEntireBatch() {
    // Repeat ALL 5 questions in the same batch
    const prevDrafts = { ...(smartState.oneMark.draftAnswers ?? {}) };
    delete prevDrafts[batchKey];

    const nextState: SmartLearningState = {
      ...smartState,
      oneMark: {
        ...smartState.oneMark,
        draftAnswers: prevDrafts,
      },
    };
    onUpdateSmartState(nextState);
    saveSmartLearningState(nextState);
    setLastAttempt(null);
    setRoundIdx(0);
    setStage('quiz');
  }

  function handleGoToNextBadge() {
    const nextIdx = safeBatchIndex + 1;
    if (nextIdx > unlockedBatchIndex || nextIdx >= totalBatches) return;
    handleSelectBadge(nextIdx);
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

  const currentQ = currentBatchQuestions[roundIdx] ?? null;
  const chosenOpt = currentQ ? draftAnswers[currentQ.id] : undefined;
  const isAllBadgesDone =
    pool.length > 0 && completedBatchesSet.size >= totalBatches;

  return (
    <div className="space-y-5">
      <CelebrationPopper
        trigger={celebrateKey}
        count={60}
        greeting={`அருமை! ${currentBatchQuestions.length}/${currentBatchQuestions.length} சரியான விடைகள் 🎉`}
      />

      {/* Top status bar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#0C1B48] border border-[#62A7EA]/40">
            Badge {safeBatchIndex + 1} / {totalBatches}
          </span>
          <span className="rounded-lg border border-line bg-slate-50 px-2.5 py-1 text-xs font-semibold text-heading">
            பதிலளித்தது: {answeredCount} / {currentBatchQuestions.length}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-slate-50 px-3 py-1 text-xs font-semibold text-heading">
            <input
              type="checkbox"
              checked={importantOnly}
              onChange={(e) => {
                setImportantOnly(e.target.checked);
                setRoundIdx(0);
                setLastAttempt(null);
              }}
              className="h-3.5 w-3.5 accent-[#0C1B48]"
            />
            முக்கியம் மட்டும்
          </label>
        </div>

        <button
          type="button"
          onClick={() => setStage(stage === 'units' ? 'quiz' : 'units')}
          className="rounded-xl border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-heading hover:border-[#62A7EA] hover:text-[#0C1B48]"
        >
          {stage === 'units'
            ? 'பயிற்சிக்குத் திரும்பு'
            : `பாடங்களை மாற்று (${smartState.oneMark.selectedUnits.length})`}
        </button>
      </div>

      {/* Sequential Badge Lock Grid */}
      {stage !== 'units' && pool.length > 0 && (
        <div className="card-surface p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0C1B48]">
              தொகுதி நிலைகள் (Badge Lock System)
            </p>
            <span className="text-xs font-semibold text-subtle">
              நிறைவுற்றவை: {completedBatchesSet.size} / {totalBatches}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: totalBatches }, (_, idx) => {
              const startNum = idx * BATCH_SIZE + 1;
              const endNum = Math.min((idx + 1) * BATCH_SIZE, pool.length);
              const isCompleted = completedBatchesSet.has(idx);
              const isLocked = idx > unlockedBatchIndex;
              const isActive = idx === safeBatchIndex;

              const latestForBadge = (
                smartState.oneMark.attemptHistory ?? []
              ).find((a) => a.batchIndex === idx);
              const draftForBadge =
                smartState.oneMark.draftAnswers?.[String(idx)] ?? {};
              const draftCount = Object.keys(draftForBadge).length;
              const batchLen = endNum - startNum + 1;

              let cardCls =
                'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-75';
              if (isCompleted) {
                cardCls = isActive
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400/40'
                  : 'border-emerald-300 bg-emerald-50/70 text-emerald-800 hover:border-emerald-400';
              } else if (!isLocked) {
                cardCls = isActive
                  ? 'border-[#62A7EA] bg-[#EFF6FF] text-[#0C1B48] ring-2 ring-[#62A7EA]/40 shadow-sm'
                  : 'border-[#62A7EA]/60 bg-white text-[#0C1B48] hover:bg-[#EFF6FF]';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelectBadge(idx)}
                  aria-label={`Badge ${idx + 1}: வினாக்கள் ${startNum} முதல் ${endNum}`}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${cardCls}`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-xs font-extrabold">
                      Badge {idx + 1}
                    </span>
                    {isCompleted ? (
                      <Trophy className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : isLocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <span className="h-2.5 w-2.5 rounded-full bg-[#62A7EA]" />
                    )}
                  </div>
                  <span className="mt-1 text-[11px] font-medium opacity-85">
                    வினா {startNum}–{endNum}
                  </span>
                  <span className="mt-1.5 text-[10px] font-bold">
                    {isCompleted
                      ? `${batchLen}/${batchLen} வெற்றி`
                      : isLocked
                      ? 'பூட்டப்பட்டது'
                      : draftCount > 0
                      ? `${draftCount}/${batchLen} பதிலளிப்பு`
                      : latestForBadge
                      ? `முந்தையது: ${latestForBadge.score}/${latestForBadge.total}`
                      : 'திறந்துள்ளது'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
          ) : isAllBadgesDone &&
            completedBatchesSet.has(safeBatchIndex) &&
            safeBatchIndex >= totalBatches - 1 ? (
            <div className="card-surface p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0C1B48] text-[#F7EA1E] shadow-md">
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#0C1B48]">
                அனைத்துத் தொகுதிகளும் (Badges) நிறைவடைந்தன! 🎉
              </h2>
              <p className="mt-1 text-sm text-subtle">
                தேர்ந்தெடுத்த பாடங்களிலுள்ள {pool.length} ஒரு மதிப்பெண் வினாக்களையும்
                5/5 மதிப்பெண்ணுடன் முடித்துவிட்டாய்.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRepeatEntireBatch}
                  className="rounded-xl border border-[#62A7EA] bg-white px-5 py-2.5 text-sm font-semibold text-[#0C1B48] hover:bg-[#EFF6FF]"
                >
                  இந்தத் தொகுதியை மீண்டும் பயிற்சி செய்
                </button>
                <button
                  type="button"
                  onClick={() => setStage('units')}
                  className="btn-primary tap-target rounded-xl px-6 text-sm font-semibold"
                >
                  வேறு பாடங்களைத் தேர்வு செய்
                </button>
              </div>
            </div>
          ) : currentQ ? (
            <div className="mx-auto max-w-4xl space-y-4">
              {/* Batch progress dots (NO green/red reveal before submit!) */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <div className="flex items-center gap-1.5">
                  {currentBatchQuestions.map((q, i) => {
                    const hasAns = typeof draftAnswers[q.id] === 'number';
                    let dotCls = 'bg-slate-200 text-subtle';
                    if (i === roundIdx) {
                      dotCls =
                        'bg-[#0C1B48] text-[#F7EA1E] ring-2 ring-[#62A7EA]';
                    } else if (hasAns) {
                      dotCls = 'bg-[#62A7EA] text-[#0C1B48] font-extrabold';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setRoundIdx(i)}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-all ${dotCls}`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-subtle">
                  வினா {roundIdx + 1} / {currentBatchQuestions.length} ·
                  சமர்ப்பித்த பின்னரே விடைகள் காட்டப்படும்
                </span>
              </div>

              <div className="card-surface overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50/70 px-5 py-3.5 sm:px-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#0C1B48] px-2.5 py-1 text-xs font-bold text-[#F7EA1E]">
                      Badge {safeBatchIndex + 1} · Q{roundIdx + 1}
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
                        : 'border-line bg-white text-subtle hover:text-[#62A7EA]'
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
                  <h2 className="study-text-q mb-6 font-bold text-[#0C1B48]">
                    {currentQ.question_ta}
                  </h2>

                  <div className="space-y-3">
                    {(currentQ.options_ta ?? []).map((opt, idx) => {
                      const isSelected = chosenOpt === idx;
                      const btnCls = isSelected
                        ? 'border-[#62A7EA] bg-[#EFF6FF] font-semibold text-[#0C1B48] ring-2 ring-[#62A7EA]/30'
                        : 'border-line bg-white text-heading hover:border-[#62A7EA] hover:bg-slate-50';
                      const badgeCls = isSelected
                        ? 'border-[#0C1B48] bg-[#0C1B48] text-[#F7EA1E]'
                        : 'border-line bg-slate-50 text-subtle';

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectOption(currentQ, idx)}
                          className={`press-feedback tap-target flex w-full items-center gap-4 rounded-2xl border-[1.5px] px-4 py-3.5 text-left transition-all ${btnCls}`}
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

                {/* Navigation & Submit Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-slate-50/60 px-5 py-4 sm:px-8">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={roundIdx === 0}
                      onClick={() => setRoundIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-[#0C1B48] hover:border-[#62A7EA] disabled:opacity-45"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      முந்தையது
                    </button>
                    {roundIdx < currentBatchQuestions.length - 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setRoundIdx((i) =>
                            Math.min(currentBatchQuestions.length - 1, i + 1)
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#62A7EA] bg-[#EFF6FF] px-4 py-2 text-xs font-bold text-[#0C1B48] hover:bg-[#DBEAFE]"
                      >
                        அடுத்த வினா
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!allBatchAnswered}
                    onClick={handleSubmitBatch}
                    className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-45"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    விடைகளைச் சமர்ப்பி ({answeredCount}/{currentBatchQuestions.length})
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}

      {stage === 'summary' && lastAttempt && (
        <div className="card-surface animate-fade-up mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                lastAttempt.wrongIds.length === 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {lastAttempt.wrongIds.length === 0 ? (
                <Trophy className="h-7 w-7" />
              ) : (
                <RotateCcw className="h-7 w-7" />
              )}
            </div>
            <h2 className="mt-3 text-2xl font-bold text-[#0C1B48]">
              முடிவு: {lastAttempt.score} / {lastAttempt.total}
            </h2>
            <p className="mt-1 text-sm text-subtle">
              {lastAttempt.wrongIds.length === 0
                ? `வாழ்த்துகள்! Badge ${safeBatchIndex + 1} முழுமையாகத் தேர்ச்சி பெற்றுவிட்டாய்.`
                : `அடுத்த Badge திறக்க ${lastAttempt.total}/${lastAttempt.total} மதிப்பெண் தேவை. இந்த 5 வினாக்களையும் மீண்டும் முயற்சி செய்.`}
            </p>
          </div>

          {/* Per-question evaluation */}
          <div className="space-y-2.5">
            {currentBatchQuestions.map((q, idx) => {
              const chosen = lastAttempt.answers[q.id];
              const ok = chosen === q.correct_option;
              const correctLabel =
                (q.options_ta ?? [])[q.correct_option ?? 0] ?? '';

              return (
                <div
                  key={q.id}
                  className={`rounded-xl border px-4 py-3 ${
                    ok
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-red-200 bg-red-50/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {ok ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                    )}
                    <span className="text-xs font-bold text-[#0C1B48]">
                      Q{idx + 1}
                    </span>
                    <p className="min-w-0 flex-1 text-sm font-medium text-[#0C1B48]">
                      {q.question_ta}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        ok
                          ? 'bg-emerald-600 text-white'
                          : 'bg-red-600 text-white'
                      }`}
                    >
                      {ok ? 'சரி' : 'தவறு'}
                    </span>
                  </div>
                  {!ok && (
                    <p className="mt-1.5 pl-8 text-xs font-semibold text-emerald-800">
                      சரியான விடை: {correctLabel}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-3 border-t border-line pt-4">
            {lastAttempt.wrongIds.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={handleRepeatEntireBatch}
                  className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold"
                >
                  <RotateCcw className="h-4 w-4" />
                  5 வினாக்களையும் மீண்டும் செய்
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-slate-100 px-4 py-2 text-xs font-semibold text-subtle">
                  <Lock className="h-3.5 w-3.5" />
                  Badge {safeBatchIndex + 2} பூட்டப்பட்டுள்ளது
                </span>
              </>
            ) : safeBatchIndex < totalBatches - 1 ? (
              <button
                type="button"
                onClick={handleGoToNextBadge}
                className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold"
              >
                அடுத்த தொகுதி (Badge {safeBatchIndex + 2})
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
