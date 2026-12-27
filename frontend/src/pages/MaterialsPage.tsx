import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  FileText,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BoldBullets } from '../components/BoldBullets';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { fetchAllStudyData } from '../lib/data';
import { loadBookmarks, toggleBookmark } from '../lib/progress';
import type { Chapter, Question } from '../types';

export function MaterialsPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [markFilter, setMarkFilter] = useState<'all' | '2m' | '5m'>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());

  useEffect(() => {
    let active = true;
    fetchAllStudyData()
      .then((res) => {
        if (!active) return;
        setChapters(res.chapters);
        setQuestions(res.questions);
        if (res.chapters.length > 0) {
          setSelectedChapterId(res.chapters[0].id);
        }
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

  const currentChapter = chapters.find((c) => c.id === selectedChapterId);

  const notes = useMemo(() => {
    return questions.filter((q) => {
      if (q.chapter_id !== selectedChapterId) return false;
      if (q.mark_type === '1m') return false;
      if (markFilter !== 'all' && q.mark_type !== markFilter) return false;
      return true;
    });
  }, [questions, selectedChapterId, markFilter]);

  useEffect(() => {
    // Auto-expand first 2 notes for immediate reading clarity
    setExpandedIds(new Set(notes.slice(0, 2).map((n) => n.id)));
  }, [selectedChapterId, markFilter, questions.length]);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleBookmark(id: string) {
    setBookmarks((prev) => {
      const next = toggleBookmark(prev, id);
      window.dispatchEvent(new Event('tn12-bookmarks-updated'));
      return next;
    });
  }

  return (
    <AppShell breadcrumbCurrent="படிப்புப் பொருட்கள்">
      {loading && <DashboardSkeleton />}
      {error && (
        <div className="rounded-2xl border border-danger-border bg-danger-soft p-5 text-sm text-danger-dark">
          பிழை: {error}
        </div>
      )}

      {!loading && !error && (
        <div className="animate-fade-up space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-dark">
                <FileText className="h-3.5 w-3.5" />
                2M &amp; 5M குறிப்புத் தாள்
              </div>
              <h1 className="mt-2.5 text-2xl font-bold text-heading sm:text-[28px]">
                படிப்புப் பொருட்கள் (Study Materials)
              </h1>
              <p className="mt-1 text-sm text-subtle">
                தேர்வுக்கு முன் விரைவாகப் படிக்க எண்ணிடப்பட்ட தமிழ் முக்கியக் குறிப்புகள்.
              </p>
            </div>
            {currentChapter && (
              <Link
                to={`/chapter/${currentChapter.id}`}
                className="btn-primary tap-target inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                இப்பாடத்தில் பயிற்சி செய்
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Chapter list rail */}
            <aside className="lg:col-span-4 xl:col-span-3">
              <div className="card-surface p-2.5 lg:sticky lg:top-24">
                <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-subtle">
                  பாடத்தைத் தேர்வு செய்
                </p>
                <div className="max-h-[420px] space-y-1 overflow-y-auto pr-1 lg:max-h-[70vh]">
                  {chapters.map((ch) => {
                    const active = ch.id === selectedChapterId;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSelectedChapterId(ch.id)}
                        className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] transition-all ${
                          active
                            ? 'bg-gradient-to-r from-brand to-accent font-semibold text-white shadow-sm'
                            : 'text-heading hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`mt-0.5 shrink-0 text-[11px] font-bold ${
                            active ? 'text-white/90' : 'text-brand'
                          }`}
                        >
                          {String(ch.chapter_no).padStart(2, '0')}
                        </span>
                        <span className="leading-snug">{ch.title_ta}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Study sheet notes */}
            <div className="space-y-4 lg:col-span-8 xl:col-span-9">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  {(['all', '2m', '5m'] as const).map((m) => (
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
                      {m === 'all' ? '2M + 5M அனைத்தும்' : m.toUpperCase()}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIds(
                      expandedIds.size === notes.length
                        ? new Set()
                        : new Set(notes.map((n) => n.id))
                    )
                  }
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  {expandedIds.size === notes.length
                    ? 'அனைத்தையும் சுருக்கு'
                    : 'அனைத்தையும் விரிவாக்கு'}
                </button>
              </div>

              {notes.length === 0 ? (
                <div className="card-surface p-8 text-center text-subtle">
                  இந்தப் பிரிவில் குறிப்புகள் இல்லை.
                </div>
              ) : (
                notes.map((q, i) => {
                  const open = expandedIds.has(q.id);
                  const saved = bookmarks.includes(q.id);
                  return (
                    <div key={q.id} className="card-surface overflow-hidden">
                      <div className="flex items-start gap-3 p-5">
                        <button
                          type="button"
                          onClick={() => toggleExpand(q.id)}
                          className="flex min-w-0 flex-1 items-start gap-3 text-left"
                        >
                          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-heading">
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="mb-1.5 flex flex-wrap gap-1.5">
                              <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent-dark">
                                {q.mark_type.toUpperCase()}
                              </span>
                              {q.is_important && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-warning-border bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-dark">
                                  <Sparkles className="h-3 w-3" />
                                  முக்கியம்
                                </span>
                              )}
                            </div>
                            <h3 className="text-[16px] font-bold leading-snug text-heading">
                              {q.question_ta}
                            </h3>
                          </div>
                          <span className="mt-1 shrink-0 text-subtle">
                            {open ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBookmark(q.id)}
                          aria-label="புக்மார்க்"
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                            saved
                              ? 'border-warning-border bg-warning-soft text-warning-dark'
                              : 'border-line bg-white text-subtle hover:text-brand'
                          }`}
                        >
                          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      {open && (
                        <div className="border-t border-line bg-slate-50/70 p-5 sm:px-7">
                          <BoldBullets text={q.answer_ta} numbered />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
