import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BoldBullets } from '../components/BoldBullets';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { fetchAllStudyData } from '../lib/data';
import { loadBookmarks, toggleBookmark } from '../lib/progress';
import type { Chapter, MarkType, Question } from '../types';

export function BookmarksPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<'important' | 'saved'>('important');
  const [markFilter, setMarkFilter] = useState<'all' | MarkType>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());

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

  const importantCount = useMemo(
    () => questions.filter((q) => q.is_important).length,
    [questions]
  );
  const savedCount = useMemo(
    () => questions.filter((q) => bookmarks.includes(q.id)).length,
    [questions, bookmarks]
  );

  const visible = useMemo(() => {
    return questions.filter((q) => {
      if (tab === 'important' && !q.is_important) return false;
      if (tab === 'saved' && !bookmarks.includes(q.id)) return false;
      if (markFilter !== 'all' && q.mark_type !== markFilter) return false;
      return true;
    });
  }, [questions, tab, bookmarks, markFilter]);

  function handleBookmark(id: string) {
    setBookmarks((prev) => {
      const next = toggleBookmark(prev, id);
      window.dispatchEvent(new Event('tn12-bookmarks-updated'));
      return next;
    });
  }

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <AppShell breadcrumbCurrent="முக்கியமான வினாக்கள்">
      {loading && <DashboardSkeleton />}
      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && (
        <div className="animate-fade-up space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-heading sm:text-[28px]">
              முக்கியமான வினாக்கள் &amp; Bookmarks
            </h1>
            <p className="mt-1 text-sm text-subtle">
              தேர்வில் அடிக்கடி கேட்கப்படும் வினாக்கள் மற்றும் நீ சேமித்த வினாக்களை ஒரே இடத்தில் திருப்புதல் செய்.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-xl border border-line bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setTab('important')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                  tab === 'important'
                    ? 'bg-gradient-to-r from-brand to-accent text-white shadow-sm'
                    : 'text-subtle hover:text-heading'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                முக்கியமானவை ({importantCount})
              </button>
              <button
                type="button"
                onClick={() => setTab('saved')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                  tab === 'saved'
                    ? 'bg-gradient-to-r from-brand to-accent text-white shadow-sm'
                    : 'text-subtle hover:text-heading'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                என் Bookmarks ({savedCount})
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', '1m', '2m', '5m'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarkFilter(m)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    markFilter === m
                      ? 'border-brand bg-brand-soft text-brand-dark'
                      : 'border-line bg-white text-subtle'
                  }`}
                >
                  {m === 'all' ? 'அனைத்தும்' : m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="card-surface p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-subtle">
                <Bookmark className="h-6 w-6" />
              </div>
              <p className="mt-3 text-[15px] font-semibold text-heading">
                {tab === 'saved'
                  ? 'இன்னும் எந்த வினாவும் புக்மார்க் செய்யப்படவில்லை.'
                  : 'இந்தப் பிரிவில் வினாக்கள் இல்லை.'}
              </p>
              <p className="mt-1 text-xs text-subtle">
                வினாக்களின் மேல் உள்ள Bookmark ஐகானைத் தட்டி எளிதாகச் சேமித்து வை.
              </p>
              <Link
                to="/chapters"
                className="btn-primary tap-target mt-5 inline-flex items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                பாடங்களுக்குச் செல்
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((q) => {
                const ch = chapterMap.get(q.chapter_id);
                const open = expandedIds.has(q.id);
                const saved = bookmarks.includes(q.id);
                return (
                  <div key={q.id} className="card-surface overflow-hidden">
                    <div className="flex items-start gap-3 p-4 sm:p-5">
                      <button
                        type="button"
                        onClick={() => toggleExpand(q.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          {ch && (
                            <span className="rounded-md border border-line bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-subtle">
                              பாடம் {String(ch.chapter_no).padStart(2, '0')}
                            </span>
                          )}
                          <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                            {q.mark_type.toUpperCase()}
                          </span>
                          {q.is_important && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-dark">
                              <Sparkles className="h-3 w-3" />
                              முக்கியம்
                            </span>
                          )}
                        </div>
                        <p className="text-[15px] font-bold leading-snug text-heading sm:text-[16px]">
                          {q.question_ta}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleBookmark(q.id)}
                          aria-label="புக்மார்க்"
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                            saved
                              ? 'border-warning-border bg-warning-soft text-warning-dark'
                              : 'border-line bg-white text-subtle hover:text-brand'
                          }`}
                        >
                          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExpand(q.id)}
                          aria-label="விடை காண்க"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-slate-50 text-subtle hover:text-heading"
                        >
                          {open ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {open && (
                      <div className="border-t border-line bg-slate-50/70 p-4 sm:px-6 sm:py-5">
                        <BoldBullets
                          text={q.answer_ta}
                          singleAsPlain={q.mark_type === '1m'}
                          numbered={q.mark_type !== '1m'}
                        />
                        {ch && (
                          <div className="mt-4">
                            <Link
                              to={`/chapter/${ch.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                            >
                              பாடம் {ch.chapter_no}-ல் பயிற்சி செய்
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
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
