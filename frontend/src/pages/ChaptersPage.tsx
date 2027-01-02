import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  FileText,
  Play,
  RotateCcw,
  Search,
  Square,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createLearningSession,
  getChaptersWithProgress,
} from '../services/platformApi';

export const ChaptersPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const chapters = useMemo(() => getChaptersWithProgress(user?.id), [user?.id]);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const startPractice = (ids: string[], mode: 'standard' | 'incorrect_only' = 'standard') => {
    setError(null);
    try {
      const session = createLearningSession(
        {
          chapterIds: ids,
          questionTypes: ['mcq', 'very_short', 'long'],
          mode,
          shuffleMode: 'original',
        },
        user?.id
      );
      navigate(`/learning/session/${session.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const filtered = chapters.filter(
    (ch) =>
      ch.tamil_title.toLowerCase().includes(search.toLowerCase()) ||
      String(ch.chapter_number).includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-espresso">Chapter Selection</h1>
          <p className="text-sm text-espresso-secondary mt-0.5">
            All {chapters.length} Class 12 Economics chapters. Practice individually or select multiple chapters together.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => startPractice([], 'standard')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold btn-primary"
          >
            <BookOpen className="w-4 h-4" /> Full Syllabus (All 12)
          </button>
          <button
            onClick={() => startPractice(selected, 'incorrect_only')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
          >
            <RotateCcw className="w-4 h-4" /> Incorrect Questions Only
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Search & Multi-select Bar */}
      <div className="card-editorial p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by chapter number or Tamil title..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-sand-border bg-ivory text-sm"
          />
        </div>
        {selected.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-espresso">
              {selected.length} chapter(s) selected
            </span>
            <button
              onClick={() => startPractice(selected)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Start Selected
            </button>
            <button
              onClick={() => setSelected([])}
              className="px-3 py-2 rounded-xl text-espresso-secondary hover:bg-sand-hover text-xs font-semibold"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Chapter Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((ch) => {
          const isSelected = selected.includes(ch.id);
          return (
            <div
              key={ch.id}
              className={`card-editorial p-5 flex flex-col justify-between gap-4 border-2 transition-all ${
                isSelected ? 'border-espresso bg-sand-selected/40' : 'border-sand-border hover:border-champagne'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggle(ch.id)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-espresso"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-espresso" />
                    ) : (
                      <Square className="w-4 h-4 text-taupe" />
                    )}
                    Chapter {ch.chapter_number}
                  </button>
                  <span className="px-2 py-0.5 rounded-full bg-ivory border border-sand-border text-[11px] font-bold text-espresso tabular-nums">
                    {ch.progress_percent}%
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-espresso leading-snug">
                  {ch.tamil_title}
                </h3>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-ivory border border-sand-border text-espresso">
                    1M MCQ: {ch.breakdown.mcq}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-ivory border border-sand-border text-espresso">
                    2M: {ch.breakdown.very_short}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-ivory border border-sand-border text-espresso">
                    5M: {ch.breakdown.long}
                  </span>
                </div>

                <div>
                  <div className="w-full h-1.5 bg-sand-selected rounded-full overflow-hidden">
                    <div
                      className="h-full bg-espresso rounded-full transition-all"
                      style={{ width: `${ch.progress_percent}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-espresso-secondary mt-1 tabular-nums">
                    {ch.completed_questions} of {ch.total_questions} mastered
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-sand-border">
                <button
                  onClick={() => startPractice([ch.id])}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold btn-primary"
                >
                  <Play className="w-3.5 h-3.5" /> Practice
                </button>
                <button
                  onClick={() => navigate(`/questions?chapter=${ch.id}`)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-espresso text-xs font-semibold"
                >
                  <FileText className="w-3.5 h-3.5" /> View Qs
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
