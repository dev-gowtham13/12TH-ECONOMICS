import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Eye,
  EyeOff,
  FileText,
  Search,
  Star,
  X,
} from 'lucide-react';
import { RichAnswerText } from '../components/RichAnswerText';
import { useAuth } from '../context/AuthContext';
import {
  getBookmarkedIds,
  getChaptersWithProgress,
  getQuestionBank,
  toggleBookmark,
} from '../services/platformApi';
import type { QuestionType } from '../types/platform';

const CATEGORY_TABS: Array<{
  type: QuestionType;
  label: string;
  marksBadge: string;
  sub: string;
}> = [
  { type: 'mcq', label: '1M MCQs', marksBadge: '1 Mark', sub: 'Multiple Choice' },
  { type: 'very_short', label: '2M Questions', marksBadge: '2 Marks', sub: 'Very Short Answer' },
  { type: 'long', label: '5M Questions', marksBadge: '5 Marks', sub: 'Long Answer' },
];

export const QuestionsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialChapter = searchParams.get('chapter') || '';

  const [activeType, setActiveType] = useState<QuestionType>('very_short');
  const [chapterId, setChapterId] = useState<string>(initialChapter);
  const [search, setSearch] = useState('');
  const [importantOnly, setImportantOnly] = useState(false);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [bookmarkTick, setBookmarkTick] = useState(0);

  const chapters = useMemo(() => getChaptersWithProgress(user?.id), [user?.id]);
  const bookmarkedIds = useMemo(
    () => new Set(getBookmarkedIds(user?.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, bookmarkTick]
  );

  const questions = useMemo(
    () =>
      getQuestionBank({
        questionType: activeType,
        chapterId: chapterId || undefined,
        search,
        importantOnly,
        bookmarkedOnly,
        userId: user?.id,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeType, chapterId, search, importantOnly, bookmarkedOnly, user?.id, bookmarkTick]
  );

  const handleToggleAll = () => {
    if (showAllAnswers) {
      setShowAllAnswers(false);
      setRevealedIds({});
    } else {
      const next: Record<string, boolean> = {};
      questions.forEach((q) => { next[q.id] = true; });
      setShowAllAnswers(true);
      setRevealedIds(next);
    }
  };

  const handleBookmark = (qid: string) => {
    toggleBookmark(qid, user?.id);
    setBookmarkTick((t) => t + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-espresso">Question Bank</h1>
          <p className="text-sm text-espresso-secondary mt-0.5">
            Browse all 395 Tamil-medium Class 12 Economics questions with instant answer reveals and bookmarks.
          </p>
        </div>
        <button
          onClick={handleToggleAll}
          disabled={questions.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold btn-primary disabled:opacity-50"
        >
          {showAllAnswers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {showAllAnswers ? 'Hide All Answers' : 'Show All Answers'}
        </button>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-3 gap-3">
        {CATEGORY_TABS.map((tab) => {
          const active = activeType === tab.type;
          return (
            <button
              key={tab.type}
              type="button"
              onClick={() => {
                setActiveType(tab.type);
                setShowAllAnswers(false);
                setRevealedIds({});
              }}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                active
                  ? 'bg-espresso text-ivory border-espresso shadow-editorial'
                  : 'bg-cream text-espresso border-sand-border hover:border-champagne'
              }`}
            >
              <div className={`text-[11px] font-semibold ${active ? 'text-champagne' : 'text-taupe'}`}>
                {tab.marksBadge}
              </div>
              <div className="font-display text-sm sm:text-base font-bold mt-0.5">{tab.label}</div>
              <div className={`text-[11px] mt-0.5 ${active ? 'text-[#E3D8CA]' : 'text-espresso-secondary'}`}>
                {tab.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="card-editorial p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions or answers..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-sand-border bg-ivory text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-taupe hover:text-espresso"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          value={chapterId}
          onChange={(e) => setChapterId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-sand-border bg-ivory text-sm lg:w-72"
        >
          <option value="">All 12 Chapters</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              Ch {ch.chapter_number}: {ch.tamil_title}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportantOnly((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
              importantOnly
                ? 'bg-amber-100 border-amber-400 text-amber-950'
                : 'bg-ivory border-sand-border text-espresso-secondary hover:bg-sand-hover'
            }`}
          >
            <Star className="w-3.5 h-3.5" /> Important
          </button>
          <button
            type="button"
            onClick={() => setBookmarkedOnly((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
              bookmarkedOnly
                ? 'bg-sand-selected border-espresso text-espresso'
                : 'bg-ivory border-sand-border text-espresso-secondary hover:bg-sand-hover'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5" /> Saved
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-xs font-semibold text-espresso-secondary">
        Showing {questions.length} question{questions.length === 1 ? '' : 's'}
      </div>

      {/* Question Cards */}
      {questions.length === 0 ? (
        <div className="card-editorial p-12 text-center space-y-2">
          <FileText className="w-8 h-8 text-taupe mx-auto" />
          <div className="font-semibold text-espresso">No questions matched your filters</div>
          <p className="text-xs text-espresso-secondary">Try clearing your search or switching chapters.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {questions.map((q) => {
            const revealed = Boolean(revealedIds[q.id]);
            const saved = bookmarkedIds.has(q.id);
            return (
              <div key={q.id} className="card-editorial p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="px-2.5 py-0.5 rounded-lg bg-espresso text-ivory font-bold">
                      Ch {q.chapter_number} • Q{q.question_number}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-sand-selected text-espresso font-semibold">
                      {q.marks} Mark{q.marks > 1 ? 's' : ''}
                    </span>
                    {q.is_important && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-semibold">
                        <Star className="w-3 h-3" /> Important
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookmark(q.id)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      saved
                        ? 'bg-sand-selected border-champagne text-espresso'
                        : 'bg-ivory border-sand-border text-taupe hover:text-espresso'
                    }`}
                    title={saved ? 'Remove bookmark' : 'Save bookmark'}
                  >
                    {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  </button>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-espresso leading-relaxed">
                  {q.question_text}
                </h3>

                {q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const isCorrect = revealed && opt.key === q.correct_answer;
                      return (
                        <div
                          key={opt.key}
                          className={`px-3 py-2 rounded-xl border text-xs sm:text-sm ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                              : 'bg-ivory border-sand-border text-espresso-secondary'
                          }`}
                        >
                          <span className="font-bold mr-1.5">{opt.key}.</span>
                          {opt.text}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ivory hover:bg-sand-hover border border-sand-border text-espresso text-xs font-semibold"
                  >
                    {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {revealed ? 'Hide Answer' : 'Show Answer'}
                  </button>
                </div>

                {revealed && (
                  <div className="p-4 rounded-xl bg-ivory border border-sand-border">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-taupe mb-1.5">
                      Answer
                    </div>
                    <RichAnswerText text={q.answer_text} className="text-sm" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
