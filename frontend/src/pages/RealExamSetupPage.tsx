import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  ClipboardCheck,
  Clock,
  Play,
  Square,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getChaptersWithProgress,
  getExamAvailability,
} from '../services/platformApi';

export const RealExamSetupPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const chapters = useMemo(() => getChaptersWithProgress(user?.id), [user?.id]);
  const avail = useMemo(() => getExamAvailability(), []);

  const [examMode, setExamMode] = useState<'mcq_only' | 'mixed'>('mcq_only');
  const [questionCount, setQuestionCount] = useState<number>(40);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [title, setTitle] = useState('');

  const toggleChapter = (id: string) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const maxAvailable = examMode === 'mcq_only' ? avail.mcq_only_count : avail.total_mixed_count;

  const handleProceed = () => {
    const config = {
      title: title.trim() || undefined,
      examMode,
      questionCount: Math.min(questionCount, maxAvailable),
      durationMinutes,
      chapterIds: selectedChapters,
    };
    sessionStorage.setItem('tn_econ_pending_exam', JSON.stringify(config));
    navigate('/exam/instructions');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-espresso flex items-center gap-2.5">
          <ClipboardCheck className="w-6 h-6 text-champagne" /> Real Exam Simulation Setup
        </h1>
        <p className="text-sm text-espresso-secondary mt-1">
          Configure a full-screen timed mock examination modeled on the Tamil Nadu State Board exam.
        </p>
      </div>

      {/* Mode Selection */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-espresso">1. Exam Format</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setExamMode('mcq_only')}
            className={`p-4 rounded-2xl border-2 text-left transition-all ${
              examMode === 'mcq_only'
                ? 'border-espresso bg-sand-selected'
                : 'border-sand-border bg-ivory hover:border-champagne'
            }`}
          >
            <div className="font-display text-sm font-bold text-espresso">MCQ Only (Auto-Graded)</div>
            <div className="text-xs text-espresso-secondary mt-1">
              Instant score calculation upon submission. Up to {avail.mcq_only_count} questions available.
            </div>
          </button>
          <button
            type="button"
            onClick={() => setExamMode('mixed')}
            className={`p-4 rounded-2xl border-2 text-left transition-all ${
              examMode === 'mixed'
                ? 'border-espresso bg-sand-selected'
                : 'border-sand-border bg-ivory hover:border-champagne'
            }`}
          >
            <div className="font-display text-sm font-bold text-espresso">Mixed (MCQ + 2M + 5M)</div>
            <div className="text-xs text-espresso-secondary mt-1">
              Includes written descriptive prompts with answer keys. Up to {avail.total_mixed_count} questions.
            </div>
          </button>
        </div>
      </div>

      {/* Count & Duration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-editorial p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-espresso">2. Question Count</h2>
          <div className="flex flex-wrap gap-2">
            {[20, 40, 60, 100, 150, 240].map((cnt) => (
              <button
                key={cnt}
                type="button"
                disabled={cnt > maxAvailable}
                onClick={() => setQuestionCount(cnt)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold tabular-nums disabled:opacity-35 ${
                  questionCount === cnt
                    ? 'bg-espresso text-ivory border-espresso'
                    : 'bg-ivory text-espresso border-sand-border hover:border-champagne'
                }`}
              >
                {cnt} Qs
              </button>
            ))}
          </div>
        </div>

        <div className="card-editorial p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-espresso flex items-center gap-2">
            <Clock className="w-4 h-4 text-champagne" /> 3. Time Limit
          </h2>
          <div className="flex flex-wrap gap-2">
            {[20, 30, 45, 60, 90, 180].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDurationMinutes(mins)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold tabular-nums ${
                  durationMinutes === mins
                    ? 'bg-espresso text-ivory border-espresso'
                    : 'bg-ivory text-espresso border-sand-border hover:border-champagne'
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Optional Title */}
      <div className="card-editorial p-5 space-y-2">
        <label className="font-display text-sm font-bold text-espresso block">
          Exam Title (Optional)
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Revision Test #1 – Full Syllabus"
          className="w-full px-3.5 py-2.5 rounded-xl border border-sand-border bg-ivory text-sm"
        />
      </div>

      {/* Chapter Scope */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-espresso">4. Chapter Scope</h2>
            <p className="text-xs text-espresso-secondary">
              {selectedChapters.length === 0
                ? 'All 12 chapters included'
                : `${selectedChapters.length} chapter(s) selected`}
            </p>
          </div>
          {selectedChapters.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedChapters([])}
              className="text-xs font-semibold text-espresso hover:underline"
            >
              Use All 12
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {chapters.map((ch) => {
            const active = selectedChapters.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => toggleChapter(ch.id)}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  active ? 'border-espresso bg-sand-selected' : 'border-sand-border bg-ivory hover:border-champagne'
                }`}
              >
                {active ? (
                  <CheckSquare className="w-4 h-4 text-espresso shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-taupe shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-taupe">Chapter {ch.chapter_number}</div>
                  <div className="text-sm font-semibold text-espresso truncate">{ch.tamil_title}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleProceed}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm btn-primary shadow-editorial"
        >
          <Play className="w-4 h-4" /> Continue to Instructions
        </button>
      </div>
    </div>
  );
};
