import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Play,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CelebrationPopper } from '../components/CelebrationPopper';
import { CardSkeleton } from '../components/LoadingSkeleton';
import { fetchAllStudyData } from '../lib/data';
import { loadProgress, setQuestionStatus } from '../lib/progress';
import type { Chapter, Question } from '../types';

const OPTION_LABELS = ['அ', 'ஆ', 'இ', 'ஈ'];

function pickQuestions(pool: Question[], count: number): Question[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function PracticeTestPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [allMcqs, setAllMcqs] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [importantOnly, setImportantOnly] = useState(false);

  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [testQuestions, setTestQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchAllStudyData()
      .then((res) => {
        if (!active) return;
        setChapters(res.chapters);
        setAllMcqs(res.questions.filter((q) => q.mark_type === '1m'));
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'தரவுகளை ஏற்ற முடியவில்லை.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pool = useMemo(() => {
    return allMcqs.filter((q) => {
      if (selectedChapter !== 'all' && q.chapter_id !== selectedChapter) return false;
      if (importantOnly && !q.is_important) return false;
      return true;
    });
  }, [allMcqs, selectedChapter, importantOnly]);

  function startTest() {
    const picked = pickQuestions(pool, questionCount);
    if (picked.length === 0) return;
    setTestQuestions(picked);
    setAnswers({});
    setCurrentIdx(0);
    setPhase('running');
  }

  function finishTest() {
    let map = loadProgress();
    let earned = 0;
    for (const q of testQuestions) {
      const chosen = answers[q.id];
      if (typeof chosen === 'number') {
        const right = chosen === q.correct_option;
        if (right) earned += 1;
        map = setQuestionStatus(map, q.id, right ? 'got_it' : 'practice');
      }
    }
    if (testQuestions.length > 0 && earned / testQuestions.length >= 0.5) {
      setCelebrateKey((k) => k + 1);
    }
    setPhase('result');
  }

  const score = testQuestions.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correct_option ? 1 : 0);
  }, 0);
  const answeredCount = Object.keys(answers).length;
  const pct =
    testQuestions.length > 0 ? Math.round((score / testQuestions.length) * 100) : 0;

  const activeQ = testQuestions[currentIdx];

  return (
    <AppShell breadcrumbCurrent="Practice Tests">
      {loading && <CardSkeleton />}
      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && phase === 'setup' && (
        <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
              <ClipboardCheck className="h-3.5 w-3.5" />
              1 மதிப்பெண் மாதிரித் தேர்வு
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-heading sm:text-[28px]">
              Practice Tests
            </h1>
            <p className="mt-1 text-sm text-subtle">
              தற்போதுள்ள 240 ஒரு மதிப்பெண் வினாக்களிலிருந்து உடனடி மாதிரித் தேர்வு எழுதிப் பார்.
            </p>
          </div>

          <div className="card-surface space-y-5 p-6 sm:p-7">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-subtle">
                பாடம் தேர்வு செய்
              </label>
              <select
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                className="tap-target w-full rounded-xl border border-line bg-slate-50 px-3.5 text-sm font-medium text-heading focus:border-brand focus:bg-white focus:outline-none"
              >
                <option value="all">அனைத்துப் பாடங்கள் (1–12)</option>
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    பாடம் {String(ch.chapter_no).padStart(2, '0')} — {ch.title_ta}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-subtle">
                வினாக்கள் எண்ணிக்கை
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[10, 20, 30].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuestionCount(num)}
                    className={`tap-target rounded-xl border text-sm font-bold transition-all ${
                      questionCount === num
                        ? 'border-brand bg-brand-soft text-brand-dark shadow-sm'
                        : 'border-line bg-slate-50 text-heading hover:border-brand-border'
                    }`}
                  >
                    {num} வினாக்கள்
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-warning-border bg-warning-soft/70 px-4 py-3 text-sm font-semibold text-warning-dark">
              <input
                type="checkbox"
                checked={importantOnly}
                onChange={(e) => setImportantOnly(e.target.checked)}
                className="h-4 w-4 accent-[#D97706]"
              />
              முக்கியமான வினாக்கள் மட்டும்
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <p className="text-xs text-subtle">
                கிடைக்கும் வினாக்கள்:{' '}
                <strong className="text-heading">{pool.length}</strong>
              </p>
              <button
                type="button"
                onClick={startTest}
                disabled={pool.length === 0}
                className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                தேர்வைத் தொடங்கு
              </button>
            </div>
          </div>
        </div>
      )}

      {!loading && !error && phase === 'running' && activeQ && (
        <div className="animate-fade-up mx-auto max-w-3xl space-y-5">
          <div className="card-surface flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="text-xs font-bold text-heading">
              வினா {currentIdx + 1} / {testQuestions.length}
            </span>
            <div className="mx-2 h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-300"
                style={{
                  width: `${Math.round((answeredCount / testQuestions.length) * 100)}%`,
                }}
              />
            </div>
            <span className="text-xs font-semibold text-subtle">
              பதில்: {answeredCount}/{testQuestions.length}
            </span>
          </div>

          <div className="card-surface p-6 sm:p-8">
            <h2 className="study-text-q mb-6 font-bold text-heading">
              {activeQ.question_ta}
            </h2>

            <div className="space-y-3">
              {(activeQ.options_ta ?? []).map((opt, idx) => {
                const selected = answers[activeQ.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }))
                    }
                    className={`press-feedback tap-target flex w-full items-center gap-4 rounded-2xl border-[1.5px] px-4 py-3.5 text-left transition-all ${
                      selected
                        ? 'border-brand bg-brand-soft font-semibold text-brand-dark shadow-sm'
                        : 'border-line bg-white text-heading hover:border-brand-border hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${
                        selected
                          ? 'border-brand bg-brand text-white'
                          : 'border-line bg-slate-50 text-subtle'
                      }`}
                    >
                      {OPTION_LABELS[idx] ?? idx + 1}
                    </span>
                    <span className="study-text-body flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              className="tap-target rounded-xl border border-line bg-white px-5 text-sm font-semibold text-heading disabled:opacity-40"
            >
              ← முந்தையது
            </button>

            {currentIdx < testQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-6 text-sm font-semibold"
              >
                அடுத்தது
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTest}
                className="tap-target inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-success to-success-dark px-6 text-sm font-bold text-white shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                தேர்வை முடி
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && phase === 'result' && (
        <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
          <CelebrationPopper
            trigger={celebrateKey}
            count={60}
            greeting={`வாழ்த்துக்கள்! ${score}/${testQuestions.length} சரியான விடைகள் 🎉`}
          />
          <div className="card-surface p-7 text-center sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-accent text-white shadow-brand">
              <Trophy className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-heading">
              தேர்வு முடிவு: {score} / {testQuestions.length}
            </h1>
            <p className="mt-1 text-sm text-subtle">
              மதிப்பெண் சதவீதம்:{' '}
              <strong className={pct >= 50 ? 'text-success-dark' : 'text-danger-dark'}>
                {pct}%
              </strong>{' '}
              · உன் முன்னேற்றத்தில் தானாகச் சேமிக்கப்பட்டது.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                புதிய தேர்வு எழுது
              </button>
            </div>
          </div>

          {/* Review list */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-heading">விடை மதிப்பாய்வு</h2>
            {testQuestions.map((q, i) => {
              const chosen = answers[q.id];
              const ok = chosen === q.correct_option;
              const options = q.options_ta ?? [];
              return (
                <div key={q.id} className="card-surface p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    {ok ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold text-heading">
                        {i + 1}. {q.question_ta}
                      </p>
                      <p className="mt-1.5 text-xs text-subtle">
                        சரியான விடை:{' '}
                        <strong className="text-success-dark">
                          {options[q.correct_option ?? 0]}
                        </strong>
                        {!ok && (
                          <>
                            {' · '}உன் தேர்வு:{' '}
                            <strong className="text-danger-dark">
                              {typeof chosen === 'number'
                                ? options[chosen]
                                : 'பதிலளிக்கவில்லை'}
                            </strong>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}
