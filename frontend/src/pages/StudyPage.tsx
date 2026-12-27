import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  CreditCard,
  ListChecks,
  RotateCcw,
  Sparkles,
  AlignLeft,
  FileStack,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { CardSkeleton } from '../components/LoadingSkeleton';
import { McqCard } from '../components/McqCard';
import { FlashCard } from '../components/FlashCard';
import { fetchChapterStudyData } from '../lib/data';
import {
  countGotIt,
  countPractice,
  loadBookmarks,
  loadProgress,
  recordRecentChapter,
  setQuestionStatus,
  toggleBookmark,
  type ProgressMap,
} from '../lib/progress';
import type {
  Chapter,
  MarkType,
  ProgressStatus,
  Question,
  StudyFilter,
} from '../types';

const MARK_TABS: { key: MarkType; label: string; short: string; sub: string; icon: JSX.Element }[] = [
  { key: '1m', label: '1 மதிப்பெண் · 1M', short: '1M', sub: 'MCQ', icon: <ListChecks className="h-4 w-4" /> },
  { key: '2m', label: '2 மதிப்பெண் · 2M', short: '2M', sub: 'குறுவினா', icon: <AlignLeft className="h-4 w-4" /> },
  { key: '5m', label: '5 மதிப்பெண் · 5M', short: '5M', sub: 'பெருவினா', icon: <FileStack className="h-4 w-4" /> },
];

type ExtendedFilter = StudyFilter | 'bookmarked';

export function StudyPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const initialFilter: ExtendedFilter =
    searchParams.get('filter') === 'important' ? 'important' : 'all';

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [markTab, setMarkTab] = useState<MarkType>('1m');
  const [filter, setFilter] = useState<ExtendedFilter>(initialFilter);
  const [oneMarkView, setOneMarkView] = useState<'mcq' | 'card'>('mcq');
  const [index, setIndex] = useState(0);
  const [completedSet, setCompletedSet] = useState(false);
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    recordRecentChapter(id);
    fetchChapterStudyData(id)
      .then((res) => {
        if (!active) return;
        setChapter(res.chapter);
        setQuestions(res.questions);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'கேள்விகளை ஏற்ற முடியவில்லை.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const byMark = useMemo(
    () => questions.filter((q) => q.mark_type === markTab),
    [questions, markTab]
  );

  const byMarkIds = useMemo(() => byMark.map((q) => q.id), [byMark]);
  const tabImportantCount = useMemo(
    () => byMark.filter((q) => q.is_important).length,
    [byMark]
  );
  const tabBookmarkedCount = useMemo(
    () => byMark.filter((q) => bookmarks.includes(q.id)).length,
    [byMark, bookmarks]
  );
  const tabPracticeCount = countPractice(progress, byMarkIds);
  const tabGotItCount = countGotIt(progress, byMarkIds);
  const tabPct =
    byMark.length > 0 ? Math.round((tabGotItCount / byMark.length) * 100) : 0;

  const filtered = useMemo(() => {
    if (filter === 'important') return byMark.filter((q) => q.is_important);
    if (filter === 'practice') {
      return byMark.filter((q) => progress[q.id] === 'practice');
    }
    if (filter === 'bookmarked') {
      return byMark.filter((q) => bookmarks.includes(q.id));
    }
    return byMark;
  }, [byMark, filter, progress, bookmarks]);

  useEffect(() => {
    setIndex(0);
    setCompletedSet(false);
  }, [markTab, filter, oneMarkView]);

  const safeIndex =
    filtered.length > 0 ? Math.min(index, filtered.length - 1) : 0;
  const current = filtered[safeIndex] ?? null;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        completedSet ||
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'ArrowRight' && safeIndex < filtered.length - 1) {
        setIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
        setIndex((i) => Math.max(0, i - 1));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, filtered.length, completedSet]);

  function handleMarkStatus(questionId: string, status: ProgressStatus) {
    setProgress((prev) => setQuestionStatus(prev, questionId, status));
  }

  function handleMarkAndNext(questionId: string, status: ProgressStatus) {
    setProgress((prev) => setQuestionStatus(prev, questionId, status));
    if (safeIndex < filtered.length - 1) {
      setIndex(safeIndex + 1);
    } else {
      setCompletedSet(true);
    }
  }

  function handleToggleBookmark(questionId: string) {
    setBookmarks((prev) => {
      const next = toggleBookmark(prev, questionId);
      window.dispatchEvent(new Event('tn12-bookmarks-updated'));
      return next;
    });
  }

  const nextMarkTab: MarkType | null =
    markTab === '1m' ? '2m' : markTab === '2m' ? '5m' : null;

  const crumbLabel = chapter
    ? `பாடம் ${String(chapter.chapter_no).padStart(2, '0')} · ${chapter.title_ta}`
    : 'பாடம்';

  return (
    <AppShell breadcrumbCurrent={crumbLabel}>
      {loading && (
        <div className="mx-auto max-w-5xl space-y-5">
          <div className="skeleton h-16 w-2/3 rounded-2xl" />
          <CardSkeleton />
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm font-medium text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && !chapter && (
        <div className="card-surface mx-auto max-w-lg p-8 text-center">
          <p className="text-[15px] text-subtle">இந்தப் பாடம் கிடைக்கவில்லை.</p>
          <Link
            to="/chapters"
            className="btn-primary tap-target mt-4 inline-flex items-center rounded-xl px-5 text-sm font-semibold"
          >
            பாடங்களுக்குச் செல்
          </Link>
        </div>
      )}

      {!loading && !error && chapter && (
        <div className="animate-fade-up space-y-5">
          {/* Chapter header card */}
          <div className="card-surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/chapters"
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-slate-50 px-2.5 py-1 text-xs font-semibold text-subtle hover:border-brand-border hover:text-brand"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  பாடங்கள்
                </Link>
                <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
                  பாடம் {String(chapter.chapter_no).padStart(2, '0')}
                </span>
              </div>
              <h1 className="mt-2.5 text-xl font-bold leading-snug text-heading sm:text-2xl">
                {chapter.title_ta}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-line bg-slate-50 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold text-subtle">
                  {markTab.toUpperCase()} முன்னேற்றம்
                </p>
                <p className="text-base font-extrabold text-heading">
                  {tabGotItCount} / {byMark.length}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-accent text-sm font-bold text-white shadow-sm">
                {tabPct}%
              </div>
            </div>
          </div>

          {/* Main 2-column study grid on desktop */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Left / Center study workspace */}
            <div className="space-y-4 xl:col-span-9">
              {/* Mark Tabs */}
              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-line bg-white p-1.5 shadow-sm">
                {MARK_TABS.map((tab) => {
                  const count = questions.filter((q) => q.mark_type === tab.key).length;
                  const active = markTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setMarkTab(tab.key)}
                      className={`press-feedback tap-target flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-center transition-all ${
                        active
                          ? 'bg-gradient-to-r from-brand to-accent text-white shadow-sm'
                          : 'text-subtle hover:bg-slate-50 hover:text-heading'
                      }`}
                    >
                      <span className="hidden sm:inline">{tab.icon}</span>
                      <span className="text-left leading-tight">
                        <span className="block text-sm font-bold">{tab.short}</span>
                        <span className="block text-[10px] opacity-90">
                          {count} · {tab.sub}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Filter pills + 1M MCQ/Card toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className={`press-feedback shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      filter === 'all'
                        ? 'border-brand bg-brand-soft text-brand-dark'
                        : 'border-line bg-white text-subtle hover:text-heading'
                    }`}
                  >
                    அனைத்தும் ({byMark.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('important')}
                    className={`press-feedback inline-flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      filter === 'important'
                        ? 'border-warning-border bg-warning-soft text-warning-dark'
                        : 'border-line bg-white text-subtle hover:text-heading'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    முக்கியம் ({tabImportantCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('practice')}
                    className={`press-feedback inline-flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      filter === 'practice'
                        ? 'border-danger-border bg-danger-soft text-danger-dark'
                        : 'border-line bg-white text-subtle hover:text-heading'
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" />
                    மீண்டும் படி ({tabPracticeCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('bookmarked')}
                    className={`press-feedback inline-flex shrink-0 items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                      filter === 'bookmarked'
                        ? 'border-warning-border bg-warning-soft text-warning-dark'
                        : 'border-line bg-white text-subtle hover:text-heading'
                    }`}
                  >
                    <Bookmark className="h-3 w-3" />
                    சேமித்தவை ({tabBookmarkedCount})
                  </button>
                </div>

                {markTab === '1m' && (
                  <div className="inline-flex rounded-xl border border-line bg-white p-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setOneMarkView('mcq')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                        oneMarkView === 'mcq'
                          ? 'bg-heading text-white'
                          : 'text-subtle hover:text-heading'
                      }`}
                    >
                      <ListChecks className="h-3.5 w-3.5" />
                      MCQ
                    </button>
                    <button
                      type="button"
                      onClick={() => setOneMarkView('card')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                        oneMarkView === 'card'
                          ? 'bg-heading text-white'
                          : 'text-subtle hover:text-heading'
                      }`}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      அட்டை
                    </button>
                  </div>
                )}
              </div>

              {/* Active progress bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-success transition-all duration-300"
                  style={{ width: `${tabPct}%` }}
                />
              </div>

              {/* Study Content */}
              {completedSet ? (
                <div className="card-surface animate-fade-up p-8 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-soft text-success">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-heading">
                    {MARK_TABS.find((t) => t.key === markTab)?.label} முடித்துவிட்டாய்!
                  </h2>
                  <p className="mt-1.5 text-sm text-subtle">
                    நிறைவு: <strong className="text-success-dark">{tabGotItCount}</strong> ·
                    மீண்டும் படி: <strong className="text-danger-dark">{tabPracticeCount}</strong>
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {tabPracticeCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setFilter('practice')}
                        className="press-feedback tap-target rounded-xl border border-danger-border bg-danger-soft px-5 text-sm font-semibold text-danger-dark"
                      >
                        மீண்டும் படி ({tabPracticeCount})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIndex(0);
                        setCompletedSet(false);
                      }}
                      className="press-feedback tap-target rounded-xl border border-line bg-white px-5 text-sm font-semibold text-heading hover:border-brand-border"
                    >
                      மீண்டும் முதல் வினா
                    </button>
                    {nextMarkTab && (
                      <button
                        type="button"
                        onClick={() => setMarkTab(nextMarkTab)}
                        className="btn-primary tap-target inline-flex items-center gap-2 rounded-xl px-5 text-sm font-semibold"
                      >
                        {nextMarkTab.toUpperCase()} பகுதிக்குச் செல்
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ) : !current ? (
                <div className="card-surface p-10 text-center text-[15px] text-subtle">
                  {byMark.length === 0
                    ? 'இந்தப் பிரிவில் இன்னும் கேள்விகள் சேர்க்கப்படவில்லை.'
                    : 'இந்த வடிகட்டலில் கேள்விகள் இல்லை.'}
                  {filter !== 'all' && byMark.length > 0 && (
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => setFilter('all')}
                        className="btn-primary tap-target rounded-xl px-5 text-sm font-semibold"
                      >
                        அனைத்துக் கேள்விகளையும் காட்டு
                      </button>
                    </div>
                  )}
                </div>
              ) : markTab === '1m' && oneMarkView === 'mcq' ? (
                <McqCard
                  question={current}
                  questionNumber={safeIndex + 1}
                  totalQuestions={filtered.length}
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
                  status={progress[current.id]}
                  bookmarked={bookmarks.includes(current.id)}
                  onToggleBookmark={() => handleToggleBookmark(current.id)}
                  onMarkAndNext={(status) =>
                    handleMarkAndNext(current.id, status)
                  }
                />
              )}

              {/* Previous / Next bar */}
              {filtered.length > 1 && !completedSet && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIndex((i) => Math.max(0, i - 1))}
                    disabled={safeIndex === 0}
                    className="press-feedback tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-heading hover:border-brand-border disabled:opacity-40 sm:flex-none sm:min-w-[160px]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    முந்தையது
                  </button>
                  <span className="hidden text-xs text-subtle sm:block">
                    விசைப்பலகை: ← / →
                    {markTab !== '1m' || oneMarkView === 'card'
                      ? ' · Space விடை காண்க'
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setIndex((i) => Math.min(filtered.length - 1, i + 1))
                    }
                    disabled={safeIndex >= filtered.length - 1}
                    className="press-feedback tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-heading hover:border-brand-border disabled:opacity-40 sm:flex-none sm:min-w-[160px]"
                  >
                    அடுத்தது
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Right Question Palette (Desktop sidebar inside StudyPage) */}
            <aside className="xl:col-span-3">
              <div className="card-surface sticky top-24 p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-subtle">
                    வினாப் பட்டியல்
                  </h2>
                  <span className="text-xs font-bold text-heading">
                    {filtered.length}
                  </span>
                </div>

                {filtered.length === 0 ? (
                  <p className="text-xs text-subtle">வினாக்கள் இல்லை</p>
                ) : (
                  <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 xl:grid-cols-5">
                    {filtered.map((q, i) => {
                      const qStatus = progress[q.id];
                      const isActive = i === safeIndex && !completedSet;
                      let cls = 'border-line bg-slate-50 text-subtle hover:border-brand-border';
                      if (qStatus === 'got_it') {
                        cls = 'border-success-border bg-success-soft text-success-dark';
                      } else if (qStatus === 'practice') {
                        cls = 'border-danger-border bg-danger-soft text-danger-dark';
                      }
                      if (isActive) {
                        cls = 'border-brand bg-brand text-white shadow-sm';
                      }
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setCompletedSet(false);
                            setIndex(i);
                          }}
                          className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition-all ${cls}`}
                        >
                          {i + 1}
                          {q.is_important && !isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-warning"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-[11px] text-subtle">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-success-soft border border-success-border" />
                    <span>நிறைவு ({tabGotItCount})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-danger-soft border border-danger-border" />
                    <span>மீண்டும் படி ({tabPracticeCount})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-warning ml-0.5" />
                    <span>முக்கிய வினா</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </AppShell>
  );
}
