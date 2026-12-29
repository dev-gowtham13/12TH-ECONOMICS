import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  GripVertical,
  History,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { BoldBullets } from './BoldBullets';
import { CelebrationPopper } from './CelebrationPopper';
import { UnitSelector } from './UnitSelector';
import { buildFillBlanksForBatch, type FillBlankItem } from '../lib/fillBlanks';
import { loadProgress, setQuestionStatus } from '../lib/progress';
import {
  appendTwoMarkTestAttempt,
  getQuestionReadingStages,
  saveSmartLearningState,
  toggleReadingStage,
} from '../lib/smartLearning';
import type { Chapter, Question, SmartLearningState } from '../types';

const BATCH_SIZE = 5;

const READING_LABELS: [string, string, string] = [
  '1. முதல் முறை படித்துவிட்டேன்.',
  '2. இரண்டாவது முறை படித்துவிட்டேன்.',
  '3. மூன்றாவது முறை படித்துவிட்டேன்.',
];

interface SmartTwoMarkBatchProps {
  chapters: Chapter[];
  allTwoMarkQuestions: Question[];
  smartState: SmartLearningState;
  onUpdateSmartState: (next: SmartLearningState) => void;
}

export function SmartTwoMarkBatch({
  chapters,
  allTwoMarkQuestions,
  smartState,
  onUpdateSmartState,
}: SmartTwoMarkBatchProps) {
  const [importantOnly, setImportantOnly] = useState(false);
  const [stage, setStage] = useState<'units' | 'learn' | 'test'>(() =>
    smartState.twoMark.selectedUnits.length > 0 ? 'learn' : 'units'
  );

  // Fill-in-the-blanks test state: questionId -> { blankIndex: chosenWord }
  const [testItems, setTestItems] = useState<FillBlankItem[]>([]);
  const [testAnswers, setTestAnswers] = useState<
    Record<string, Record<number, string>>
  >({});
  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const selectedSet = useMemo(
    () => new Set(smartState.twoMark.selectedUnits),
    [smartState.twoMark.selectedUnits]
  );

  const pool = useMemo(() => {
    return allTwoMarkQuestions.filter((q) => {
      if (!selectedSet.has(q.chapter_id)) return false;
      if (importantOnly && !q.is_important) return false;
      return true;
    });
  }, [allTwoMarkQuestions, selectedSet, importantOnly]);

  const totalBatches = Math.max(1, Math.ceil(pool.length / BATCH_SIZE));
  const safeBatchIndex = Math.min(
    smartState.twoMark.currentBatchIndex,
    Math.max(0, totalBatches - 1)
  );

  const batchQuestions = useMemo(() => {
    const start = safeBatchIndex * BATCH_SIZE;
    return pool.slice(start, start + BATCH_SIZE);
  }, [pool, safeBatchIndex]);

  const fullyReadSet = useMemo(() => {
    const set = new Set<string>();
    for (const q of allTwoMarkQuestions) {
      const stages = getQuestionReadingStages(smartState, q.id);
      if (stages[0] && stages[1] && stages[2]) {
        set.add(q.id);
      }
    }
    return set;
  }, [allTwoMarkQuestions, smartState]);

  // Overall reading progress for the current 5-question batch
  const batchReadingDone = useMemo(() => {
    let count = 0;
    for (const q of batchQuestions) {
      const s = getQuestionReadingStages(smartState, q.id);
      count += Number(s[0]) + Number(s[1]) + Number(s[2]);
    }
    return count;
  }, [batchQuestions, smartState]);

  const batchReadingTotal = batchQuestions.length * 3;
  const batchReadingPct =
    batchReadingTotal > 0
      ? Math.round((batchReadingDone / batchReadingTotal) * 100)
      : 0;

  useEffect(() => {
    setSubmitted(false);
    setTestAnswers({});
    setSelectedChip(null);
  }, [safeBatchIndex, smartState.studentId]);

  function handleUnitsChange(nextUnits: string[]) {
    const next: SmartLearningState = {
      ...smartState,
      twoMark: {
        ...smartState.twoMark,
        selectedUnits: nextUnits,
        currentBatchIndex: 0,
      },
    };
    onUpdateSmartState(next);
    saveSmartLearningState(next);
  }

  function handleReadingClick(questionId: string, stageIdx: 0 | 1 | 2) {
    const next = toggleReadingStage(smartState, questionId, stageIdx);
    if (next === smartState) return;
    onUpdateSmartState(next);

    // If all 3 readings completed, reflect got_it in progressMap
    const stages = getQuestionReadingStages(next, questionId);
    if (stages[0] && stages[1] && stages[2]) {
      setQuestionStatus(loadProgress(), questionId, 'got_it');
    }
  }

  function handleBatchChange(nextIdx: number) {
    const clamped = Math.max(0, Math.min(totalBatches - 1, nextIdx));
    const next: SmartLearningState = {
      ...smartState,
      twoMark: {
        ...smartState.twoMark,
        currentBatchIndex: clamped,
      },
    };
    onUpdateSmartState(next);
    saveSmartLearningState(next);
    setStage('learn');
  }

  function startBatchTest(onlyIds?: string[]) {
    const targetQs = onlyIds
      ? batchQuestions.filter((q) => onlyIds.includes(q.id))
      : batchQuestions;
    const candidatePool = pool.length >= targetQs.length ? pool : allTwoMarkQuestions;
    const generated = buildFillBlanksForBatch(targetQs, candidatePool);
    setTestItems(generated);
    setTestAnswers({});
    setSelectedChip(null);
    setSubmitted(false);
    setStage('test');
  }

  function assignBlank(questionId: string, blankIdx: number, word: string) {
    if (submitted) return;
    setTestAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] ?? {}),
        [blankIdx]: word,
      },
    }));
    setSelectedChip(null);
  }

  function clearBlank(questionId: string, blankIdx: number) {
    if (submitted) return;
    setTestAnswers((prev) => {
      const current = { ...(prev[questionId] ?? {}) };
      delete current[blankIdx];
      return { ...prev, [questionId]: current };
    });
  }

  function isItemFullyCorrect(item: FillBlankItem): boolean {
    const ans = testAnswers[item.questionId] ?? {};
    return (
      item.blanks.length > 0 &&
      item.blanks.every((b) => ans[b.index] === b.correctKeyword)
    );
  }

  function handleSubmitTest() {
    const wrongIds: string[] = [];
    let score = 0;

    for (const item of testItems) {
      if (isItemFullyCorrect(item)) {
        score += 1;
      } else {
        wrongIds.push(item.questionId);
      }
    }

    setSubmitted(true);
    if (testItems.length > 0 && score === testItems.length) {
      setCelebrateKey((k) => k + 1);
    }

    const next = appendTwoMarkTestAttempt(smartState, {
      id: `test-${Date.now().toString(36)}`,
      batchIndex: safeBatchIndex,
      score,
      total: testItems.length,
      wrongQuestionIds: wrongIds,
      createdAt: new Date().toISOString(),
    });
    onUpdateSmartState(next);
  }

  const chapterMap = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters]
  );

  const scoreCount = testItems.filter((i) => isItemFullyCorrect(i)).length;
  const wrongIdsInTest = testItems
    .filter((i) => !isItemFullyCorrect(i))
    .map((i) => i.questionId);
  const totalBlanksCount = testItems.reduce((acc, i) => acc + i.blanks.length, 0);
  const filledBlanksCount = testItems.reduce((acc, i) => {
    const ans = testAnswers[i.questionId] ?? {};
    return acc + i.blanks.filter((b) => Boolean(ans[b.index])).length;
  }, 0);

  return (
    <div className="space-y-5">
      <CelebrationPopper
        trigger={celebrateKey}
        count={55}
        greeting={`அருமை! ${scoreCount}/${testItems.length} சரியான விடைகள் 🎉`}
      />

      {/* Top status bar */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-accent-soft px-3 py-1 text-xs font-bold text-accent-dark">
            தொகுதி (Batch) {safeBatchIndex + 1} / {totalBatches}
          </span>
          <span className="rounded-lg border border-line bg-slate-50 px-2.5 py-1 text-xs font-semibold text-heading">
            வாசிப்பு: {batchReadingDone} / {batchReadingTotal} ({batchReadingPct}%)
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-slate-50 px-3 py-1 text-xs font-semibold text-heading">
            <input
              type="checkbox"
              checked={importantOnly}
              onChange={(e) => setImportantOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#0C1B48]"
            />
            முக்கியம் மட்டும்
          </label>
        </div>

        <button
          type="button"
          onClick={() => setStage(stage === 'units' ? 'learn' : 'units')}
          className="rounded-xl border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-heading hover:border-brand-border hover:text-brand"
        >
          {stage === 'units'
            ? 'படிப்பிற்குத் திரும்பு'
            : `பாடங்களை மாற்று (${smartState.twoMark.selectedUnits.length})`}
        </button>
      </div>

      {stage === 'units' && (
        <UnitSelector
          chapters={chapters}
          questions={allTwoMarkQuestions}
          markType="2m"
          selectedUnits={smartState.twoMark.selectedUnits}
          masteredSet={fullyReadSet}
          onChange={handleUnitsChange}
          onStart={() => {
            if (pool.length > 0) setStage('learn');
          }}
          startLabel="5-வினா தொகுதியைப் படி"
        />
      )}

      {stage === 'learn' && (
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
          ) : (
            <div className="space-y-5">
              {/* Batch reading progress bar */}
              <div className="card-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-heading">
                    <BookOpenCheck className="h-4 w-4 text-brand" />
                    இந்தத் தொகுதியின் 3-முறை வாசிப்பு முன்னேற்றம்
                  </span>
                  <span className="font-bold text-brand">
                    {batchReadingDone} / {batchReadingTotal} ({batchReadingPct}%)
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand to-success transition-all duration-300"
                    style={{ width: `${batchReadingPct}%` }}
                  />
                </div>
              </div>

              {/* 5 Questions in current batch */}
              <div className="space-y-4">
                {batchQuestions.map((q, idx) => {
                  const stages = getQuestionReadingStages(smartState, q.id);
                  const readCount =
                    Number(stages[0]) + Number(stages[1]) + Number(stages[2]);
                  const ch = chapterMap.get(q.chapter_id);

                  return (
                    <article
                      key={q.id}
                      className="card-surface overflow-hidden"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50/70 px-5 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-heading px-2.5 py-1 text-xs font-bold text-white">
                            வினா {idx + 1} / {batchQuestions.length}
                          </span>
                          {ch && (
                            <span className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-subtle">
                              பாடம் {ch.chapter_no}
                            </span>
                          )}
                          {q.is_important && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-dark">
                              <Sparkles className="h-3 w-3" />
                              முக்கியம்
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            readCount === 3
                              ? 'bg-success-soft text-success-dark'
                              : readCount > 0
                              ? 'bg-brand-soft text-brand-dark'
                              : 'bg-slate-100 text-subtle'
                          }`}
                        >
                          {readCount}/3 முறை படித்தது
                        </span>
                      </div>

                      <div className="space-y-4 p-5 sm:p-6">
                        <h3 className="study-text-q font-bold text-heading">
                          {q.question_ta}
                        </h3>

                        <div className="rounded-2xl border border-line bg-slate-50/60 p-4 sm:p-5">
                          <BoldBullets text={q.answer_ta} numbered />
                        </div>

                        {/* Three-Time Reading Tracker */}
                        <div className="pt-1">
                          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-subtle">
                            வாசிப்புப் பதிவு (ஒவ்வொரு முறை படித்த பிறகும் அழுத்தவும்):
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {([0, 1, 2] as const).map((stageIdx) => {
                              const done = stages[stageIdx];
                              return (
                                <button
                                  key={stageIdx}
                                  type="button"
                                  disabled={done}
                                  onClick={() =>
                                    handleReadingClick(q.id, stageIdx)
                                  }
                                  className={`press-feedback tap-target flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                                    done
                                      ? 'border-success-border bg-success-soft text-success-dark cursor-default'
                                      : 'border-line bg-white text-heading hover:border-brand-border hover:bg-brand-soft/45'
                                  }`}
                                >
                                  <CheckCircle2
                                    className={`h-4 w-4 shrink-0 ${
                                      done ? 'text-success' : 'text-slate-300'
                                    }`}
                                  />
                                  <span>{READING_LABELS[stageIdx]}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Footer: Launch Fill-in-Blanks test + Prev/Next batch */}
              <div className="card-surface flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeBatchIndex === 0}
                    onClick={() => handleBatchChange(safeBatchIndex - 1)}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-xs font-semibold text-heading hover:border-brand-border disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    முந்தைய தொகுதி
                  </button>
                  <button
                    type="button"
                    disabled={safeBatchIndex >= totalBatches - 1}
                    onClick={() => handleBatchChange(safeBatchIndex + 1)}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-xs font-semibold text-heading hover:border-brand-border disabled:opacity-40"
                  >
                    அடுத்த தொகுதி
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => startBatchTest()}
                  className="btn-primary tap-target inline-flex items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  இந்த 5 வினாக்களுக்கான தேர்வு (Fill in Blanks)
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {stage === 'test' && (
        <div className="animate-fade-up space-y-5">
          <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 className="text-lg font-bold text-heading">
                கோடிட்ட இடங்களை நிரப்புக (Drag &amp; Drop / Tap)
              </h2>
              <p className="mt-0.5 text-xs text-subtle">
                சரியான சொல்லை இழுத்து கோடிட்ட இடத்தில் விடு — அல்லது மொபைலில் சொல்லைத்
                தட்டி பின்னர் காலி இடத்தைத் தட்டவும்.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStage('learn')}
              className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-heading hover:border-brand-border"
            >
              ← விடைகளுக்குத் திரும்பு
            </button>
          </div>

          {submitted && (
            <div className="card-surface flex flex-col gap-4 border-brand-border bg-brand-soft/45 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-accent text-white">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-lg font-extrabold text-heading">
                    மதிப்பெண்: {scoreCount} / {testItems.length}
                  </p>
                  <p className="text-xs text-subtle">
                    தேர்வு வரலாறு தானாகச் சேமிக்கப்பட்டது.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {wrongIdsInTest.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startBatchTest(wrongIdsInTest)}
                    className="btn-primary tap-target inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    தவறான {wrongIdsInTest.length} வினாக்களை மீண்டும் செய்
                  </button>
                )}
                {safeBatchIndex < totalBatches - 1 && (
                  <button
                    type="button"
                    onClick={() => handleBatchChange(safeBatchIndex + 1)}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-brand bg-white px-4 text-xs font-bold text-brand"
                  >
                    அடுத்த தொகுதி (Batch {safeBatchIndex + 2})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {testItems.map((item, idx) => {
              const ansMap = testAnswers[item.questionId] ?? {};
              const isRight = submitted && isItemFullyCorrect(item);
              const isWrong = submitted && !isItemFullyCorrect(item);
              const usedWords = new Set(Object.values(ansMap));

              return (
                <div key={item.questionId} className="card-surface space-y-4 p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#0C1B48]">
                      வினா {idx + 1}: {item.originalQuestion}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0C1B48]">
                        {item.blanks.length} கோடிட்ட இடங்கள்
                      </span>
                      {isRight && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success-dark">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          சரி
                        </span>
                      )}
                      {isWrong && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-bold text-danger-dark">
                          <XCircle className="h-3.5 w-3.5" />
                          தவறு
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Sentence with Multiple Drop / Tap Blank Zones */}
                  <div className="study-text-body rounded-2xl border border-line bg-slate-50/70 p-4 leading-loose text-heading">
                    {item.segments.map((seg, segIdx) => {
                      const blank = item.blanks[segIdx];
                      if (!blank) {
                        return <span key={segIdx}>{seg}</span>;
                      }
                      const chosen = ansMap[blank.index] ?? '';
                      const blankRight =
                        submitted && chosen === blank.correctKeyword;
                      const blankWrong =
                        submitted && chosen !== blank.correctKeyword;

                      return (
                        <span key={segIdx}>
                          <span>{seg}</span>
                          <button
                            type="button"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              const word = e.dataTransfer.getData('text/plain');
                              if (word) assignBlank(item.questionId, blank.index, word);
                            }}
                            onClick={() => {
                              if (selectedChip) {
                                assignBlank(item.questionId, blank.index, selectedChip);
                              } else if (chosen && !submitted) {
                                clearBlank(item.questionId, blank.index);
                              }
                            }}
                            className={`mx-1.5 inline-flex min-h-[34px] min-w-[110px] items-center justify-center rounded-xl border-2 border-dashed px-3 py-0.5 text-sm font-bold transition-all ${
                              blankRight
                                ? 'border-success bg-success-soft text-success-dark border-solid'
                                : blankWrong
                                ? 'border-danger bg-danger-soft text-danger-dark border-solid'
                                : chosen
                                ? 'border-[#62A7EA] bg-[#EFF6FF] text-[#0C1B48] border-solid'
                                : selectedChip
                                ? 'border-[#62A7EA] bg-[#EFF6FF] text-[#1D6FD6] animate-pulse'
                                : 'border-slate-300 bg-white text-subtle'
                            }`}
                          >
                            {chosen || `(${blank.index + 1}) ______`}
                          </button>
                        </span>
                      );
                    })}
                  </div>

                  {isWrong && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                      சரியான விடைகள்:{' '}
                      {item.blanks
                        .map((b, i) => `(${i + 1}) ${b.correctKeyword}`)
                        .join(' · ')}
                    </div>
                  )}

                  {/* Draggable & Tap-to-Select Options */}
                  <div className="flex flex-wrap gap-2">
                    {item.options.map((opt, optIdx) => {
                      const activeChip = selectedChip === opt;
                      const usedHere = usedWords.has(opt);
                      return (
                        <button
                          key={`${opt}-${optIdx}`}
                          type="button"
                          draggable={!submitted}
                          disabled={submitted}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', opt);
                          }}
                          onClick={() => {
                            if (submitted) return;
                            if (selectedChip === opt) {
                              setSelectedChip(null);
                            } else {
                              setSelectedChip(opt);
                            }
                          }}
                          className={`press-feedback inline-flex cursor-grab items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:cursor-grabbing ${
                            usedHere
                              ? 'border-[#0C1B48] bg-[#0C1B48] text-white shadow-sm'
                              : activeChip
                              ? 'border-[#62A7EA] bg-[#EFF6FF] text-[#0C1B48] ring-2 ring-[#62A7EA]/40'
                              : 'border-line bg-white text-heading hover:border-[#62A7EA] hover:bg-slate-50'
                          }`}
                        >
                          <GripVertical className="h-3.5 w-3.5 opacity-55" />
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {!submitted && testItems.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmitTest}
                disabled={filledBlanksCount < totalBlanksCount}
                className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-7 text-sm font-semibold disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                தேர்வைச் சமர்ப்பி ({filledBlanksCount}/{totalBlanksCount})
              </button>
            </div>
          )}

          {/* Preserved Test History */}
          {smartState.twoMark.testHistory.length > 0 && (
            <div className="card-surface p-5">
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-brand" />
                <h3 className="text-sm font-bold text-heading">
                  முந்தைய தேர்வு வரலாறு
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {smartState.twoMark.testHistory.slice(0, 6).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex items-center justify-between rounded-xl border border-line bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-heading">
                      Batch {attempt.batchIndex + 1}
                    </span>
                    <span className="font-bold text-brand">
                      {attempt.score} / {attempt.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
