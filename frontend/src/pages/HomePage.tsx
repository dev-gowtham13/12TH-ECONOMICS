import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  ListChecks,
  Sparkles,
  Target,
  TrendingUp,
  AlignLeft,
  FileStack,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { fetchHomeData, type HomeData } from '../lib/data';
import {
  countGotIt,
  countPractice,
  getLast7DaysActivity,
  loadPrefs,
  loadProgress,
  loadRecentChapters,
  type ProgressMap,
} from '../lib/progress';

export function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [importantOnly, setImportantOnly] = useState(false);
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [recentIds] = useState<string[]>(() => loadRecentChapters());
  const [studentName] = useState<string>(() => loadPrefs().studentName);
  const activityDays = useMemo(() => getLast7DaysActivity(), []);

  useEffect(() => {
    setProgress(loadProgress());
    let active = true;
    fetchHomeData()
      .then((res) => {
        if (!active) return;
        setData(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'தரவுகளை ஏற்ற முடியவில்லை.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const targetIds = data
    ? importantOnly
      ? data.importantQuestionIds
      : data.allQuestionIds
    : [];
  const totalQuestions = targetIds.length;
  const completedCount = countGotIt(progress, targetIds);
  const practiceCount = countPractice(progress, targetIds);
  const remainingCount = Math.max(0, totalQuestions - completedCount);
  const overallPct =
    totalQuestions > 0 ? Math.round((completedCount / totalQuestions) * 100) : 0;

  const visibleChapters = data
    ? data.chapters.filter((ch) =>
        importantOnly ? ch.counts.important > 0 : true
      )
    : [];

  const recentChapters = useMemo(() => {
    if (!data) return [];
    const byId = new Map(data.chapters.map((c) => [c.id, c]));
    return recentIds
      .map((id) => byId.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .slice(0, 3);
  }, [data, recentIds]);

  const continueChapter = recentChapters[0] ?? data?.chapters[0] ?? null;
  const weeklyTotal = activityDays.reduce((sum, d) => sum + d.count, 0);
  const maxDayCount = Math.max(1, ...activityDays.map((d) => d.count));

  const greetingName = studentName.trim();

  return (
    <AppShell breadcrumbCurrent="Dashboard">
      {loading && <DashboardSkeleton />}

      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm font-medium text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && data && (
        <div className="animate-fade-up space-y-6 lg:space-y-7">
          {/* Welcome Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E1B4B] via-[#3730A3] to-[#6366F1] p-6 text-white shadow-card sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 right-24 h-52 w-52 rounded-full bg-indigo-300/15 blur-3xl"
            />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100 backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  12ஆம் வகுப்பு பொருளியல் · தமிழ் வழி
                </div>

                <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
                  வணக்கம்{greetingName ? `, ${greetingName}` : ', மாணவரே'}!
                </h1>

                <p className="mt-2 text-[15px] leading-relaxed text-indigo-100/90">
                  இன்று ஒரு சிறிய இலக்கோடு தொடங்கு — தினமும் 10 வினாக்கள் பயிற்சி
                  செய்தாலே தேர்வில் எளிதாக அதிக மதிப்பெண் பெறலாம்.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  {continueChapter && (
                    <Link
                      to={`/chapter/${continueChapter.id}`}
                      className="press-feedback inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#3730A3] shadow-lg transition-colors hover:bg-indigo-50"
                    >
                      Continue Learning
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  <Link
                    to="/tests"
                    className="press-feedback inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    Practice Tests
                  </Link>
                </div>
              </div>

              {/* Right summary ring-style card */}
              <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md lg:min-w-[230px]">
                <p className="text-xs font-medium text-indigo-100">
                  மொத்தத் தயாரிப்பு
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight text-white">
                    {overallPct}%
                  </span>
                  <span className="text-xs text-indigo-200">முடிந்தது</span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-400 transition-all duration-500"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs text-indigo-100/90">
                  {completedCount} / {totalQuestions} வினாக்கள் நிறைவு
                </p>
              </div>
            </div>
          </section>

          {/* Filter Toggle + 4 KPI Cards */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-heading">
                படிப்புச் சுருக்கம்
              </h2>
              <div
                role="tablist"
                aria-label="Filter dashboard metrics"
                className="inline-flex rounded-xl border border-line bg-white p-1 shadow-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!importantOnly}
                  onClick={() => setImportantOnly(false)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    !importantOnly
                      ? 'bg-gradient-to-r from-brand to-accent text-white shadow-sm'
                      : 'text-subtle hover:text-heading'
                  }`}
                >
                  அனைத்தும் ({data.allQuestionIds.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={importantOnly}
                  onClick={() => setImportantOnly(true)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    importantOnly
                      ? 'bg-gradient-to-r from-brand to-accent text-white shadow-sm'
                      : 'text-subtle hover:text-heading'
                  }`}
                >
                  முக்கியமானவை ({data.importantQuestionIds.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Total Questions */}
              <div className="card-surface flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                    Total Questions
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-heading">
                    {totalQuestions}
                  </p>
                  <p className="mt-1 text-xs text-subtle">
                    12 பாடங்கள் · 1M, 2M, 5M
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <BookOpen className="h-5 w-5" />
                </div>
              </div>

              {/* Completed Questions */}
              <div className="card-surface flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                    Completed
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-success-dark">
                    {completedCount}
                  </p>
                  <p className="mt-1 text-xs text-subtle">
                    தெரியும் எனக் குறித்தவை
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success-soft text-success">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>

              {/* Remaining Questions */}
              <div className="card-surface flex items-start justify-between p-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                    Remaining
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-heading">
                    {remainingCount}
                  </p>
                  <p className="mt-1 text-xs text-subtle">
                    {practiceCount > 0
                      ? `மீண்டும் படி: ${practiceCount}`
                      : 'பயிற்சிக்கு மீதம்'}
                  </p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning-soft text-warning">
                  <Clock className="h-5 w-5" />
                </div>
              </div>

              {/* Overall Progress */}
              <div className="card-surface flex items-start justify-between p-5">
                <div className="w-full pr-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                    Overall Progress
                  </p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-brand">
                    {overallPct}%
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-500"
                      style={{ width: `${overallPct}%` }}
                    />
                  </div>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
            </div>
          </section>

          {/* Continue Learning + Weekly Activity Row */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Left: Quick Practice + Recent Chapters */}
            <div className="space-y-5 xl:col-span-8">
              {/* Quick Practice Tiles */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Link
                  to="/practice/1m"
                  className="card-interactive flex flex-col gap-2.5 p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <ListChecks className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-heading">1 மதிப்பெண்</p>
                    <p className="text-[11px] text-subtle">240 MCQ பயிற்சி</p>
                  </div>
                </Link>
                <Link
                  to="/practice/2m"
                  className="card-interactive flex flex-col gap-2.5 p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <AlignLeft className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-heading">2 மதிப்பெண்</p>
                    <p className="text-[11px] text-subtle">குறுவினா அட்டைகள்</p>
                  </div>
                </Link>
                <Link
                  to="/practice/5m"
                  className="card-interactive flex flex-col gap-2.5 p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success">
                    <FileStack className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-heading">5 மதிப்பெண்</p>
                    <p className="text-[11px] text-subtle">பெருவினா குறிப்புகள்</p>
                  </div>
                </Link>
                <Link
                  to="/bookmarks"
                  className="card-interactive flex flex-col gap-2.5 p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-soft text-warning">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-heading">முக்கியமானவை</p>
                    <p className="text-[11px] text-subtle">
                      {data.importantQuestionIds.length} வினாக்கள்
                    </p>
                  </div>
                </Link>
              </div>

              {/* Continue Learning / Recently Visited */}
              <div className="card-surface p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-brand" />
                    <h2 className="text-[15px] font-bold text-heading">
                      {recentChapters.length > 0
                        ? 'சமீபத்தில் படித்த பாடங்கள்'
                        : 'தொடங்கிப் படிக்க பரிந்துரை'}
                    </h2>
                  </div>
                  <Link
                    to="/chapters"
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    அனைத்தும் →
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(recentChapters.length > 0
                    ? recentChapters
                    : data.chapters.slice(0, 3)
                  ).map((ch) => {
                    const done = countGotIt(progress, ch.questionIds);
                    const total = ch.counts.total;
                    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                    return (
                      <Link
                        key={ch.id}
                        to={`/chapter/${ch.id}`}
                        className="group rounded-xl border border-line bg-slate-50/70 p-4 transition-all hover:border-brand-border hover:bg-white hover:shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand">
                            பாடம் {String(ch.chapter_no).padStart(2, '0')}
                          </span>
                          <span className="text-xs font-bold text-heading">
                            {pct}%
                          </span>
                        </div>
                        <p className="mt-2.5 line-clamp-2 min-h-[2.6rem] text-[13.5px] font-semibold leading-snug text-heading group-hover:text-brand-dark">
                          {ch.title_ta}
                        </p>
                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Weekly Activity Visualization (real localStorage counts) */}
            <div className="card-surface flex flex-col justify-between p-5 sm:p-6 xl:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Flame className="h-4 w-4 text-warning" />
                    <h2 className="text-[15px] font-bold text-heading">
                      வாராந்திரப் பயிற்சி
                    </h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-subtle">
                    7 நாட்கள்
                  </span>
                </div>
                <p className="mt-1 text-xs text-subtle">
                  கடந்த 7 நாட்களில் பயிற்சி செய்த வினாக்கள்
                </p>

                <div className="mt-6 flex h-36 items-end justify-between gap-2">
                  {activityDays.map((day) => {
                    const heightPct =
                      day.count === 0
                        ? 8
                        : Math.max(18, Math.round((day.count / maxDayCount) * 100));
                    return (
                      <div
                        key={day.key}
                        className="flex flex-1 flex-col items-center gap-2"
                        title={`${day.label}: ${day.count} வினாக்கள்`}
                      >
                        <span className="text-[10px] font-semibold text-subtle">
                          {day.count > 0 ? day.count : ''}
                        </span>
                        <div className="flex h-24 w-full items-end justify-center">
                          <div
                            className={`w-full max-w-[28px] rounded-t-lg transition-all duration-500 ${
                              day.count === 0
                                ? 'bg-slate-100'
                                : day.isToday
                                ? 'bg-gradient-to-t from-brand to-accent shadow-sm'
                                : 'bg-brand/45'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-[11px] font-semibold ${
                            day.isToday ? 'text-brand' : 'text-subtle'
                          }`}
                        >
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                <div>
                  <p className="text-xs text-subtle">இந்த வார மொத்தம்</p>
                  <p className="text-lg font-extrabold text-heading">
                    {weeklyTotal} வினாக்கள்
                  </p>
                </div>
                <Link
                  to="/progress"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  My Progress →
                </Link>
              </div>
            </div>
          </section>

          {/* All 12 Economics Chapters Grid */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-heading">
                  அனைத்துப் பாடங்கள் ({visibleChapters.length})
                </h2>
                <p className="text-xs text-subtle">
                  பாடத்தைத் தேர்ந்தெடுத்து 1M, 2M, 5M பயிற்சியைத் தொடங்கு
                </p>
              </div>
              <Link
                to="/chapters"
                className="text-xs font-semibold text-brand hover:underline"
              >
                விரிவான பார்வை →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleChapters.map((ch) => {
                const done = countGotIt(progress, ch.questionIds);
                const total = ch.counts.total;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const paddedNo = String(ch.chapter_no).padStart(2, '0');

                return (
                  <Link
                    key={ch.id}
                    to={
                      importantOnly
                        ? `/chapter/${ch.id}?filter=important`
                        : `/chapter/${ch.id}`
                    }
                    className="card-interactive group flex h-full flex-col justify-between p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-soft to-accent-soft text-sm font-extrabold text-brand transition-colors group-hover:from-brand group-hover:to-accent group-hover:text-white">
                          {paddedNo}
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            pct === 100
                              ? 'bg-success-soft text-success-dark'
                              : pct > 0
                              ? 'bg-brand-soft text-brand-dark'
                              : 'bg-slate-100 text-subtle'
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-[16px] font-bold leading-snug text-heading transition-colors group-hover:text-brand-dark">
                        {ch.title_ta}
                      </h3>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="rounded-md border border-line bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-heading">
                          1M: {ch.counts['1m']}
                        </span>
                        <span className="rounded-md border border-line bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-heading">
                          2M: {ch.counts['2m']}
                        </span>
                        <span className="rounded-md border border-line bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-heading">
                          5M: {ch.counts['5m']}
                        </span>
                        {ch.counts.important > 0 && (
                          <span className="rounded-md border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-dark">
                            முக்கியம்: {ch.counts.important}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="mb-1.5 flex items-center justify-between text-[11px]">
                        <span className="text-subtle">
                          {done} / {total} வினாக்கள்
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-brand">
                          தொடர்க
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            pct === 100
                              ? 'bg-success'
                              : 'bg-gradient-to-r from-brand to-accent'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
