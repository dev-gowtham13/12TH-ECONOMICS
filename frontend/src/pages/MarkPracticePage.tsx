import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CreditCard,
  Layers,
  ListChecks,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CardSkeleton } from '../components/LoadingSkeleton';
import { McqCard } from '../components/McqCard';
import { FlashCard } from '../components/FlashCard';
import { SmartOneMarkBatch } from '../components/SmartOneMarkBatch';
import { SmartTwoMarkBatch } from '../components/SmartTwoMarkBatch';
import { fetchAllStudyData } from '../lib/data';
import {
  countGotIt,
  loadBookmarks,
  loadProgress,
  setQuestionStatus,
  toggleBookmark,
  type ProgressMap,
} from '../lib/progress';
import {
  hydrateSmartLearningFromServer,
  loadSmartLearningState,
} from '../lib/smartLearning';
import type { Chapter, MarkType, ProgressStatus, Question, SmartLearningState } from '../types';

const MARK_TITLES: Record<MarkType, { title: string; subtitle: string }> = {
  '1m': {
    title: '1 மதிப்பெண் வினாக்கள்',
    subtitle: 'அனைத்து 12 பாடங்களின் ஒரு மதிப்பெண் MCQ மற்றும் அட்டைப் பயிற்சி.',
  },
  '2m': {
    title: '2 மதிப்பெண் வினாக்கள்',
    subtitle: 'தேர்வில் எளிதாக எழுத சுருக்கமான முக்கியக் குறிப்பு அட்டைகள்.',
  },
  '5m': {
    title: '5 மதிப்பெண் வினாக்கள்',
    subtitle: 'எண்ணிடப்பட்ட புள்ளிகள் மற்றும் தடித்த முக்கிய வார்த்தைகளுடன் பெருவினா பயிற்சி.',
  },
};

export function MarkPracticePage() {
  const { mark } = useParams<{ mark: string }>();
  const activeMark: MarkType =
    mark === '2m' || mark === '5m' ? mark : '1m';

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'important' | 'practice' | 'bookmarked'>('all');
  const [query, setQuery] = useState('');
  const [oneMarkView, setOneMarkView] = useState<'mcq' | 'card'>('mcq');
  const [index, setIndex] = useState(0);

  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [smartState, setSmartState] = useState<SmartLearningState>(() =>
    loadSmartLearningState()
  );
  const [practiceMode, setPracticeMode] = useState<'smart' | 'browse'>('smart');

  useEffect(() => {
    let active = true;
    hydrateSmartLearningFromServer().then((remote) => {
      if (active) {
        setSmartState(remote);
        setProgress(loadProgress());
        setBookmarks(loadBookmarks());
      }
    });
    function onStudentSwitch() {
      setSmartState(loadSmartLearningState());
      setProgress(loadProgress());
      setBookmarks(loadBookmarks());
    }
    window.addEventListener('tn12-student-switched', onStudentSwitch);
    return () => {
      active = false;
      window.removeEventListener('tn12-student-switched', onStudentSwitch);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAllStudyData()
      .then((res) => {
        if (!active) return;
        setChapters(res.chapters);
        setQuestions(res.questions);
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

  const chapterMap = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters]
  );

  const markQuestions = useMemo(
    () => questions.filter((q) => q.mark_type === activeMark),
    [questions, activeMark]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return markQuestions.filter((item) => {
      if (chapterFilter !== 'all' && item.chapter_id !== chapterFilter) return false;
      if (statusFilter === 'important' && !item.is_important) return false;
      if (statusFilter === 'practice' && progress[item.id] !== 'practice') return false;
      if (statusFilter === 'bookmarked' && !bookmarks.includes(item.id)) return false;
      if (q && !item.question_ta.toLowerCase().includes(q) && !item.answer_ta.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [markQuestions, chapterFilter, statusFilter, query, progress, bookmarks]);

  useEffect(() => {
    setIndex(0);
  }, [activeMark, chapterFilter, statusFilter, query, oneMarkView]);

  const safeIndex = filtered.length > 0 ? Math.min(index, filtered.length - 1) : 0;
  const current = filtered[safeIndex] ?? null;
  const doneCount = countGotIt(progress, markQuestions.map((q) => q.id));
  const pct =
    markQuestions.length > 0
      ? Math.round((doneCount / markQuestions.length) * 100)
      : 0;

  function handleMarkStatus(questionId: string, status: ProgressStatus) {
    setProgress((prev) => setQuestionStatus(prev, questionId, status));
  }

  function handleMarkAndNext(questionId: string, status: ProgressStatus) {
    setProgress((prev) => setQuestionStatus(prev, questionId, status));
    if (safeIndex < filtered.length - 1) {
      setIndex(safeIndex + 1);
    }
  }

  function handleToggleBookmark(questionId: string) {
    setBookmarks((prev) => {
      const next = toggleBookmark(prev, questionId);
      window.dispatchEvent(new Event('tn12-bookmarks-updated'));
      return next;
    });
  }

  const info = MARK_TITLES[activeMark];
  const currentChapter = current ? chapterMap.get(current.chapter_id) : undefined;

  return (
    <AppShell breadcrumbCurrent={info.title}>
      {loading && <CardSkeleton />}

      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && (
        <div className="animate-fade-up space-y-5">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-heading sm:text-[28px]">
                {info.title}
              </h1>
              <p className="mt-1 text-sm text-subtle">{info.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {(activeMark === '1m' || activeMark === '2m') && (
                <div className="inline-flex rounded-xl border border-line bg-white p-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setPracticeMode('smart')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      practiceMode === 'smart'
                        ? 'bg-gradient-to-r from-brand to-accent text-white shadow-sm'
                        : 'text-subtle hover:text-heading'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Smart Batch
                  </button>
                  <button
                    type="button"
                    onClick={() => setPracticeMode('browse')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                      practiceMode === 'browse'
                        ? 'bg-heading text-white shadow-sm'
                        : 'text-subtle hover:text-heading'
                    }`}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    Browse All
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-sm">
                <div>
                  <p className="text-[11px] font-semibold text-subtle">மொத்த நிறைவு</p>
                  <p className="text-sm font-extrabold text-heading">
                    {doneCount} / {markQuestions.length} ({pct}%)
                  </p>
                </div>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand to-success transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {activeMark === '1m' && practiceMode === 'smart' ? (
            <SmartOneMarkBatch
              chapters={chapters}
              allOneMarkQuestions={markQuestions}
              smartState={smartState}
              onUpdateSmartState={setSmartState}
            />
          ) : activeMark === '2m' && practiceMode === 'smart' ? (
            <SmartTwoMarkBatch
              chapters={chapters}
              allTwoMarkQuestions={markQuestions}
              smartState={smartState}
              onUpdateSmartState={setSmartState}
            />
          ) : (
            <>

          {/* Filter toolbar */}
          <div className="card-surface flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <select
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                aria-label="பாடம் தேர்வு"
                className="tap-target rounded-xl border border-line bg-slate-50 px-3 text-sm font-medium text-heading focus:border-brand focus:bg-white focus:outline-none sm:max-w-[240px]"
              >
                <option value="all">அனைத்துப் பாடங்கள் (12)</option>
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {String(ch.chapter_no).padStart(2, '0')}. {ch.title_ta}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="கேள்வி தேடு..."
                  className="tap-target w-full rounded-xl border border-line bg-slate-50 pl-9 pr-3 text-sm text-heading placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none sm:w-56"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === 'all'
                    ? 'border-brand bg-brand-soft text-brand-dark'
                    : 'border-line bg-white text-subtle'
                }`}
              >
                அனைத்தும்
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('important')}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === 'important'
                    ? 'border-warning-border bg-warning-soft text-warning-dark'
                    : 'border-line bg-white text-subtle'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                முக்கியம்
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('practice')}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === 'practice'
                    ? 'border-danger-border bg-danger-soft text-danger-dark'
                    : 'border-line bg-white text-subtle'
                }`}
              >
                <RotateCcw className="h-3 w-3" />
                மீண்டும் படி
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('bookmarked')}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  statusFilter === 'bookmarked'
                    ? 'border-warning-border bg-warning-soft text-warning-dark'
                    : 'border-line bg-white text-subtle'
                }`}
              >
                <Bookmark className="h-3 w-3" />
                சேமித்தவை
              </button>

              {activeMark === '1m' && (
                <div className="ml-auto inline-flex rounded-xl border border-line bg-slate-50 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setOneMarkView('mcq')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 ${
                      oneMarkView === 'mcq'
                        ? 'bg-heading text-white'
                        : 'text-subtle'
                    }`}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    MCQ
                  </button>
                  <button
                    type="button"
                    onClick={() => setOneMarkView('card')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 ${
                      oneMarkView === 'card'
                        ? 'bg-heading text-white'
                        : 'text-subtle'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    அட்டை
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Active Card */}
          <div className="mx-auto max-w-4xl space-y-4">
            {!current ? (
              <div className="card-surface p-10 text-center text-subtle">
                தேர்வு செய்த வடிகட்டலில் வினாக்கள் இல்லை.
              </div>
            ) : activeMark === '1m' && oneMarkView === 'mcq' ? (
              <McqCard
                question={current}
                questionNumber={safeIndex + 1}
                totalQuestions={filtered.length}
                chapterLabel={
                  currentChapter ? `பாடம் ${currentChapter.chapter_no}` : undefined
                }
                status={progress[current.id]}
                bookmarked={bookmarks.includes(current.id)}
                onToggleBookmark={() => handleToggleBookmark(current.id)}
                onMarkStatus={(status) => handleMarkStatus(current.id, status)}
                onNext={() =>
                  setIndex((i) => Math.min(i + 1, filtered.length - 1))
                }
                isLast={safeIndex >= filtered.length - 1}
              />
            ) : (
              <FlashCard
                question={current}
                questionNumber={safeIndex + 1}
                totalQuestions={filtered.length}
                chapterLabel={
                  currentChapter ? `பாடம் ${currentChapter.chapter_no}` : undefined
                }
                status={progress[current.id]}
                bookmarked={bookmarks.includes(current.id)}
                onToggleBookmark={() => handleToggleBookmark(current.id)}
                onMarkAndNext={(status) =>
                  handleMarkAndNext(current.id, status)
                }
              />
            )}

            {filtered.length > 1 && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIndex((i) => Math.max(0, i - 1))}
                  disabled={safeIndex === 0}
                  className="press-feedback tap-target inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-heading hover:border-brand-border disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  முந்தையது
                </button>
                <span className="text-xs font-semibold text-subtle">
                  {safeIndex + 1} / {filtered.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setIndex((i) => Math.min(filtered.length - 1, i + 1))
                  }
                  disabled={safeIndex >= filtered.length - 1}
                  className="press-feedback tap-target inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-heading hover:border-brand-border disabled:opacity-40"
                >
                  அடுத்தது
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          </>
          )}
        </div>
      )}
    </AppShell>
  );
}
