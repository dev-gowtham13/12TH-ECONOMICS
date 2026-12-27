import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, Search, Sparkles, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { fetchHomeData, type HomeData } from '../lib/data';
import { countGotIt, loadProgress, type ProgressMap } from '../lib/progress';

export function ChaptersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(initialQuery);
  const [importantOnly, setImportantOnly] = useState(false);
  const [progress] = useState<ProgressMap>(() => loadProgress());

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    fetchHomeData()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'பாடங்களை ஏற்ற முடியவில்லை.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const chapters = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.chapters.filter((ch) => {
      if (importantOnly && ch.counts.important === 0) return false;
      if (!q) return true;
      return (
        ch.title_ta.toLowerCase().includes(q) ||
        String(ch.chapter_no).includes(q) ||
        `பாடம் ${ch.chapter_no}`.includes(q)
      );
    });
  }, [data, query, importantOnly]);

  function handleQueryChange(next: string) {
    setQuery(next);
    if (next.trim()) {
      setSearchParams({ q: next });
    } else {
      setSearchParams({});
    }
  }

  return (
    <AppShell breadcrumbCurrent="பாடங்கள்">
      {loading && <DashboardSkeleton />}

      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm font-medium text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && data && (
        <div className="animate-fade-up space-y-6">
          {/* Header & Search */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
                <BookOpen className="h-3.5 w-3.5" />
                {data.chapters.length} பாடங்கள் · {data.allQuestionIds.length}{' '}
                வினாக்கள்
              </div>
              <h1 className="mt-2.5 text-2xl font-bold text-heading sm:text-[28px]">
                பாடங்கள் (Chapters)
              </h1>
              <p className="mt-1 text-sm text-subtle">
                ஒவ்வொரு பாடத்திலும் உள்ள 1M MCQ, 2M மற்றும் 5M வினா–விடைகளைப் பயிற்சி செய்.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder="பாடத் தலைப்பு / எண் தேடு..."
                  className="tap-target w-full rounded-xl border border-line bg-white pl-9 pr-9 text-sm text-heading placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 sm:w-64"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => handleQueryChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-heading"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setImportantOnly((v) => !v)}
                className={`press-feedback tap-target inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-semibold ${
                  importantOnly
                    ? 'border-warning-border bg-warning-soft text-warning-dark'
                    : 'border-line bg-white text-subtle hover:border-brand-border hover:text-heading'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                முக்கியம் மட்டும்
              </button>
            </div>
          </div>

          {chapters.length === 0 ? (
            <div className="card-surface p-10 text-center">
              <p className="text-[15px] font-medium text-subtle">
                “{query}” என்ற தேடலுக்குப் பொருந்தும் பாடம் கிடைக்கவில்லை.
              </p>
              <button
                type="button"
                onClick={() => {
                  handleQueryChange('');
                  setImportantOnly(false);
                }}
                className="btn-primary tap-target mt-4 rounded-xl px-5 text-sm font-semibold"
              >
                அனைத்துப் பாடங்களையும் காட்டு
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {chapters.map((ch) => {
                const done = countGotIt(progress, ch.questionIds);
                const total = ch.counts.total;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const paddedNo = String(ch.chapter_no).padStart(2, '0');

                return (
                  <div
                    key={ch.id}
                    className="card-interactive flex h-full flex-col justify-between p-5 sm:p-6"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-accent text-base font-extrabold text-white shadow-sm">
                          {paddedNo}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            pct === 100
                              ? 'bg-success-soft text-success-dark'
                              : pct > 0
                              ? 'bg-brand-soft text-brand-dark'
                              : 'bg-slate-100 text-subtle'
                          }`}
                        >
                          {pct}% நிறைவு
                        </span>
                      </div>

                      <h2 className="mt-4 text-[18px] font-bold leading-snug text-heading">
                        {ch.title_ta}
                      </h2>

                      <div className="mt-4 grid grid-cols-4 gap-2">
                        <div className="rounded-xl border border-line bg-slate-50 px-2 py-2 text-center">
                          <p className="text-sm font-bold text-heading">
                            {ch.counts['1m']}
                          </p>
                          <p className="text-[10px] font-semibold text-subtle">
                            1M
                          </p>
                        </div>
                        <div className="rounded-xl border border-line bg-slate-50 px-2 py-2 text-center">
                          <p className="text-sm font-bold text-heading">
                            {ch.counts['2m']}
                          </p>
                          <p className="text-[10px] font-semibold text-subtle">
                            2M
                          </p>
                        </div>
                        <div className="rounded-xl border border-line bg-slate-50 px-2 py-2 text-center">
                          <p className="text-sm font-bold text-heading">
                            {ch.counts['5m']}
                          </p>
                          <p className="text-[10px] font-semibold text-subtle">
                            5M
                          </p>
                        </div>
                        <div className="rounded-xl border border-warning-border bg-warning-soft/70 px-2 py-2 text-center">
                          <p className="text-sm font-bold text-warning-dark">
                            {ch.counts.important}
                          </p>
                          <p className="text-[10px] font-semibold text-warning-dark">
                            முக்கியம்
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 space-y-3">
                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-xs text-subtle">
                          <span>முன்னேற்றம்</span>
                          <span className="font-semibold text-heading">
                            {done} / {total}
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

                      <Link
                        to={
                          importantOnly
                            ? `/chapter/${ch.id}?filter=important`
                            : `/chapter/${ch.id}`
                        }
                        className="btn-primary tap-target flex w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
                      >
                        {done > 0 ? 'Continue Learning' : 'பயிற்சியைத் தொடங்கு'}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
