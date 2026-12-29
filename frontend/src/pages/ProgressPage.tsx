import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { fetchAllStudyData } from '../lib/data';
import {
  clearAllProgress,
  countGotIt,
  countPractice,
  getLast7DaysActivity,
  loadProgress,
  type ProgressMap,
} from '../lib/progress';
import {
  getQuestionReadingStages,
  hydrateSmartLearningFromServer,
  loadSmartLearningState,
  saveSmartLearningState,
} from '../lib/smartLearning';
import type { Chapter, MarkType, Question, SmartLearningState } from '../types';

export function ProgressPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [smartState, setSmartState] = useState<SmartLearningState>(() =>
    loadSmartLearningState()
  );

  useEffect(() => {
    let active = true;
    Promise.all([fetchAllStudyData(), hydrateSmartLearningFromServer()])
      .then(([res, remoteSmart]) => {
        if (!active) return;
        setChapters(res.chapters);
        setQuestions(res.questions);
        setSmartState(remoteSmart);
        setProgress(loadProgress());
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'தரவுகளை ஏற்ற முடியவில்லை.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    function onSwitch() {
      setSmartState(loadSmartLearningState());
      setProgress(loadProgress());
    }
    window.addEventListener('tn12-student-switched', onSwitch);
    return () => {
      active = false;
      window.removeEventListener('tn12-student-switched', onSwitch);
    };
  }, []);

  const allIds = useMemo(() => questions.map((q) => q.id), [questions]);
  const doneAll = countGotIt(progress, allIds);
  const practiceAll = countPractice(progress, allIds);
  const remainingAll = Math.max(0, allIds.length - doneAll);
  const pctAll = allIds.length > 0 ? Math.round((doneAll / allIds.length) * 100) : 0;

  // Smart learning metrics (1M & 2M)
  const twoMarkQs = useMemo(
    () => questions.filter((q) => q.mark_type === '2m'),
    [questions]
  );

  const readingStats = useMemo(() => {
    let stagesCompleted = 0;
    let fullyRead3x = 0;
    for (const q of twoMarkQs) {
      const s = getQuestionReadingStages(smartState, q.id);
      const count = Number(s[0]) + Number(s[1]) + Number(s[2]);
      stagesCompleted += count;
      if (count === 3) fullyRead3x += 1;
    }
    const totalStages = twoMarkQs.length * 3;
    const pct = totalStages > 0 ? Math.round((stagesCompleted / totalStages) * 100) : 0;
    return { stagesCompleted, totalStages, fullyRead3x, pct };
  }, [twoMarkQs, smartState]);

  const oneMarkPoolCount = useMemo(() => {
    if (smartState.oneMark.selectedUnits.length === 0) return 0;
    const sel = new Set(smartState.oneMark.selectedUnits);
    return questions.filter((q) => q.mark_type === '1m' && sel.has(q.chapter_id)).length;
  }, [questions, smartState.oneMark.selectedUnits]);

  const twoMarkPoolCount = useMemo(() => {
    if (smartState.twoMark.selectedUnits.length === 0) return 0;
    const sel = new Set(smartState.twoMark.selectedUnits);
    return twoMarkQs.filter((q) => sel.has(q.chapter_id)).length;
  }, [twoMarkQs, smartState.twoMark.selectedUnits]);

  const avgTestScore = useMemo(() => {
    const history = smartState.twoMark.testHistory;
    if (history.length === 0) return null;
    const sumPct = history.reduce(
      (acc, h) => acc + (h.total > 0 ? (h.score / h.total) * 100 : 0),
      0
    );
    return Math.round(sumPct / history.length);
  }, [smartState.twoMark.testHistory]);

  const byMark = useMemo(() => {
    const marks: MarkType[] = ['1m', '2m', '5m'];
    return marks.map((m) => {
      const ids = questions.filter((q) => q.mark_type === m).map((q) => q.id);
      const done = countGotIt(progress, ids);
      const practice = countPractice(progress, ids);
      return {
        mark: m,
        label:
          m === '1m'
            ? '1 மதிப்பெண் · MCQ'
            : m === '2m'
            ? '2 மதிப்பெண் · குறுவினா'
            : '5 மதிப்பெண் · பெருவினா',
        total: ids.length,
        done,
        practice,
        pct: ids.length > 0 ? Math.round((done / ids.length) * 100) : 0,
      };
    });
  }, [questions, progress]);

  const activity = useMemo(() => getLast7DaysActivity(), [progress]);
  const maxDay = Math.max(1, ...activity.map((d) => d.count));

  function handleReset() {
    const ok = window.confirm(
      'உன்னுடைய அனைத்துப் படிப்பு முன்னேற்றத்தையும் அழிக்கவா?'
    );
    if (!ok) return;
    setProgress(clearAllProgress());
    const resetSmart: SmartLearningState = {
      ...smartState,
      oneMark: {
        selectedUnits: [],
        currentBatchIndex: 0,
        masteredIds: [],
        retryQueue: [],
      },
      twoMark: {
        selectedUnits: [],
        currentBatchIndex: 0,
        readingStages: {},
        testHistory: [],
      },
      updatedAt: new Date().toISOString(),
    };
    setSmartState(resetSmart);
    saveSmartLearningState(resetSmart);
  }

  return (
    <AppShell breadcrumbCurrent="My Progress">
      {loading && <DashboardSkeleton />}
      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && (
        <div className="animate-fade-up space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                <BarChart3 className="h-3.5 w-3.5" />
                தேர்வுத் தயார்நிலை · {smartState.studentName}
              </div>
              <h1 className="mt-2.5 text-2xl font-bold text-heading sm:text-[28px]">
                My Progress
              </h1>
              <p className="mt-1 text-sm text-subtle">
                ஒவ்வொரு பாடம், தொகுதி (Batch), வாசிப்பு மற்றும் தேர்வு மதிப்பெண்களின் முழு விவரம்.
              </p>
            </div>

            {(doneAll + practiceAll > 0 ||
              smartState.oneMark.masteredIds.length > 0 ||
              readingStats.stagesCompleted > 0) && (
              <button
                type="button"
                onClick={handleReset}
                className="press-feedback tap-target inline-flex items-center gap-2 rounded-xl border border-danger-border bg-white px-4 text-xs font-semibold text-danger-dark hover:bg-danger-soft"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                முன்னேற்றத்தை மீட்டமை
              </button>
            )}
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card-surface flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-soft text-success">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-subtle">முடித்தவை (Mastered)</p>
                <p className="text-2xl font-extrabold text-heading">
                  {doneAll} / {allIds.length} ({pctAll}%)
                </p>
              </div>
            </div>

            <div className="card-surface flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning-soft text-warning">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-subtle">நிலுவை (Pending)</p>
                <p className="text-2xl font-extrabold text-heading">
                  {remainingAll}
                </p>
                <p className="text-[11px] text-subtle">
                  மீண்டும் முயற்சி: {smartState.oneMark.retryQueue.length}
                </p>
              </div>
            </div>

            <div className="card-surface flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <BookOpenCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-subtle">2M 3-முறை வாசிப்பு</p>
                <p className="text-2xl font-extrabold text-heading">
                  {readingStats.fullyRead3x} / {twoMarkQs.length}
                </p>
                <p className="text-[11px] text-subtle">
                  மொத்த வாசிப்புகள்: {readingStats.stagesCompleted}/{readingStats.totalStages}
                </p>
              </div>
            </div>

            <div className="card-surface flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-subtle">2M தேர்வு சராசரி</p>
                <p className="text-2xl font-extrabold text-heading">
                  {avgTestScore !== null ? `${avgTestScore}%` : '—'}
                </p>
                <p className="text-[11px] text-subtle">
                  எழுதிய தேர்வுகள்: {smartState.twoMark.testHistory.length}
                </p>
              </div>
            </div>
          </div>

          {/* Batch Completion Status */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="card-surface flex items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-heading">1M Smart Batch நிலை</p>
                  <p className="mt-0.5 text-xs text-subtle">
                    {oneMarkPoolCount > 0
                      ? `தொகுதி ${smartState.oneMark.currentBatchIndex + 1} / ${Math.max(
                          1,
                          Math.ceil(oneMarkPoolCount / 5)
                        )} · தேர்ந்தெடுத்த பாடங்கள்: ${smartState.oneMark.selectedUnits.length}`
                      : 'இன்னும் பாடங்கள் தேர்வு செய்யப்படவில்லை'}
                  </p>
                </div>
              </div>
              <Link
                to="/practice/1m"
                className="shrink-0 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2 text-xs font-bold text-brand-dark hover:bg-brand hover:text-white"
              >
                தொடர்க →
              </Link>
            </div>

            <div className="card-surface flex items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-heading">2M Batch Learning நிலை</p>
                  <p className="mt-0.5 text-xs text-subtle">
                    {twoMarkPoolCount > 0
                      ? `தொகுதி ${smartState.twoMark.currentBatchIndex + 1} / ${Math.max(
                          1,
                          Math.ceil(twoMarkPoolCount / 5)
                        )} · தேர்ந்தெடுத்த பாடங்கள்: ${smartState.twoMark.selectedUnits.length}`
                      : 'இன்னும் பாடங்கள் தேர்வு செய்யப்படவில்லை'}
                  </p>
                </div>
              </div>
              <Link
                to="/practice/2m"
                className="shrink-0 rounded-xl border border-brand-border bg-accent-soft px-3.5 py-2 text-xs font-bold text-accent-dark hover:bg-accent hover:text-white"
              >
                தொடர்க →
              </Link>
            </div>
          </div>

          {/* Mark breakdown + Weekly activity */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="card-surface space-y-5 p-6 xl:col-span-7">
              <h2 className="text-[16px] font-bold text-heading">
                மதிப்பெண் பிரிவு வாரியான முன்னேற்றம்
              </h2>
              <div className="space-y-4">
                {byMark.map((row) => (
                  <div key={row.mark} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-heading">{row.label}</span>
                      <span className="text-xs font-bold text-brand">
                        {row.done} / {row.total} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          row.mark === '1m'
                            ? 'bg-gradient-to-r from-[#62A7EA] to-[#3B82F6]'
                            : row.mark === '2m'
                            ? 'bg-gradient-to-r from-[#0C1B48] to-[#62A7EA]'
                            : 'bg-gradient-to-r from-success to-emerald-400'
                        }`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-surface p-6 xl:col-span-5">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-warning" />
                <h2 className="text-[16px] font-bold text-heading">
                  கடந்த 7 நாட்கள் பயிற்சி
                </h2>
              </div>
              <div className="mt-6 flex h-36 items-end justify-between gap-2">
                {activity.map((d) => {
                  const h = d.count === 0 ? 8 : Math.max(16, Math.round((d.count / maxDay) * 100));
                  return (
                    <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-subtle">
                        {d.count > 0 ? d.count : ''}
                      </span>
                      <div className="flex h-24 w-full items-end justify-center">
                        <div
                          className={`w-full max-w-[30px] rounded-t-lg transition-all duration-500 ${
                            d.count === 0
                              ? 'bg-slate-100'
                              : d.isToday
                              ? 'bg-gradient-to-t from-brand to-accent'
                              : 'bg-brand/45'
                          }`}
                          style={{ height: `${h}%` }}
                        />
                      </div>
                      <span className={`text-[11px] font-semibold ${d.isToday ? 'text-brand' : 'text-subtle'}`}>
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2M Fill-in-the-Blanks Test Scores History */}
          {smartState.twoMark.testHistory.length > 0 && (
            <div className="card-surface p-6">
              <div className="mb-4 flex items-center gap-2">
                <History className="h-4 w-4 text-brand" />
                <h2 className="text-[16px] font-bold text-heading">
                  2M கோடிட்ட இடத் தேர்வு மதிப்பெண்கள்
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {smartState.twoMark.testHistory.slice(0, 8).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="rounded-xl border border-line bg-slate-50 px-4 py-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-heading">
                        Batch {attempt.batchIndex + 1}
                      </span>
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-extrabold text-brand">
                        {attempt.score}/{attempt.total}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-subtle">
                      {new Date(attempt.createdAt).toLocaleDateString('ta-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unit-wise progress across all 12 chapters */}
          <div className="card-surface overflow-hidden">
            <div className="border-b border-line px-6 py-4">
              <h2 className="text-[16px] font-bold text-heading">
                பாடவாரியான முன்னேற்றம் (12 பாடங்கள்)
              </h2>
            </div>
            <div className="divide-y divide-line">
              {chapters.map((ch) => {
                const qIds = questions
                  .filter((q) => q.chapter_id === ch.id)
                  .map((q) => q.id);
                const done = countGotIt(progress, qIds);
                const practice = countPractice(progress, qIds);
                const pct = qIds.length > 0 ? Math.round((done / qIds.length) * 100) : 0;

                return (
                  <div
                    key={ch.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-xs font-bold text-brand">
                          {String(ch.chapter_no).padStart(2, '0')}
                        </span>
                        <p className="truncate text-sm font-bold text-heading">
                          {ch.title_ta}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:w-[340px]">
                      <div className="flex-1">
                        <div className="mb-1 flex justify-between text-[11px] text-subtle">
                          <span>
                            {done}/{qIds.length} நிறைவு
                            {practice > 0 ? ` · ${practice} பயிற்சி` : ''}
                          </span>
                          <span className="font-bold text-heading">{pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              pct === 100
                                ? 'bg-success'
                                : 'bg-gradient-to-r from-brand to-accent'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <Link
                        to={`/chapter/${ch.id}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-brand hover:border-brand-border hover:bg-brand-soft"
                        aria-label={`பாடம் ${ch.chapter_no} திற`}
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
