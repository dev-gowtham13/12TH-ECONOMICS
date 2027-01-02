import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  GraduationCap,
  Play,
  Puzzle,
  RotateCcw,
  Shuffle,
  Square,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createLearningSession,
  getChaptersWithProgress,
} from '../services/platformApi';
import type { LearningMode, QuestionType, ShuffleMode } from '../types/platform';
import { SHUFFLE_MODE_LABELS } from '../utils/format';

export const LearningSetupPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const chapters = useMemo(() => getChaptersWithProgress(user?.id), [user?.id]);

  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>(['mcq']);
  const [mode, setMode] = useState<LearningMode>('standard');
  const [shuffleMode, setShuffleMode] = useState<ShuffleMode>('original');
  const [error, setError] = useState<string | null>(null);

  const toggleChapter = (id: string) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleType = (qt: QuestionType) => {
    setQuestionTypes((prev) => {
      if (prev.includes(qt)) {
        return prev.length > 1 ? prev.filter((x) => x !== qt) : prev;
      }
      return [...prev, qt];
    });
  };

  const handleModeSelect = (nextMode: LearningMode) => {
    setMode(nextMode);
    if (nextMode === 'interactive_2m') {
      setQuestionTypes(['very_short']);
    } else if (nextMode === 'match_following' && questionTypes.every((t) => t === 'mcq')) {
      setQuestionTypes(['very_short']);
    }
  };

  const handleStart = () => {
    setError(null);
    try {
      const session = createLearningSession(
        {
          chapterIds: selectedChapters,
          questionTypes,
          mode,
          shuffleMode,
        },
        user?.id
      );
      navigate(`/learning/session/${session.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-espresso flex items-center gap-2.5">
          <GraduationCap className="w-6 h-6 text-champagne" /> Learning Exam Setup
        </h1>
        <p className="text-sm text-espresso-secondary mt-1">
          Configure your retry-based learning session. Incorrect answers automatically repeat until mastered.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 1. Learning Mode */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-espresso">1. Choose Learning Mode</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              id: 'standard' as LearningMode,
              title: 'Standard Retry Mode',
              sub: 'MCQ rounds or 5-question descriptive batches with retry queue.',
              icon: GraduationCap,
            },
            {
              id: 'incorrect_only' as LearningMode,
              title: 'Incorrect Questions Only',
              sub: 'Focus exclusively on questions you previously got wrong.',
              icon: RotateCcw,
            },
            {
              id: 'interactive_2m' as LearningMode,
              title: 'Interactive 2M Fill-in-Blanks',
              sub: 'Tap Tamil word chips to fill key terms inside 2-mark answers.',
              icon: Puzzle,
            },
            {
              id: 'match_following' as LearningMode,
              title: 'Match the Following',
              sub: 'Match batch questions to shuffled answers; wrong pairs repeat.',
              icon: Shuffle,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeSelect(item.id)}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${
                  active
                    ? 'border-espresso bg-sand-selected shadow-sm'
                    : 'border-sand-border bg-ivory hover:border-champagne'
                }`}
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold text-espresso">
                  <Icon className="w-4 h-4 text-champagne shrink-0" />
                  {item.title}
                </div>
                <p className="text-xs text-espresso-secondary mt-1">{item.sub}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Question Types */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-espresso">2. Question Types</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'mcq' as QuestionType, label: '1M MCQs', sub: '240 Questions' },
            { id: 'very_short' as QuestionType, label: '2M Very Short', sub: '104 Questions' },
            { id: 'long' as QuestionType, label: '5M Long Answer', sub: '51 Questions' },
          ].map((t) => {
            const active = questionTypes.includes(t.id);
            const disabled = mode === 'interactive_2m' && t.id !== 'very_short';
            return (
              <button
                key={t.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleType(t.id)}
                className={`p-4 rounded-2xl border-2 text-left transition-all disabled:opacity-40 ${
                  active
                    ? 'border-espresso bg-espresso text-ivory'
                    : 'border-sand-border bg-ivory text-espresso hover:border-champagne'
                }`}
              >
                <div className="font-display text-sm font-bold">{t.label}</div>
                <div className={`text-xs mt-0.5 ${active ? 'text-[#E3D8CA]' : 'text-espresso-secondary'}`}>
                  {t.sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Order / Shuffle Mode */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-espresso">3. Order & Shuffle Mode</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(SHUFFLE_MODE_LABELS) as ShuffleMode[]).map((sm) => {
            const active = shuffleMode === sm;
            return (
              <button
                key={sm}
                type="button"
                onClick={() => setShuffleMode(sm)}
                className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                  active
                    ? 'border-espresso bg-sand-selected'
                    : 'border-sand-border bg-ivory hover:border-champagne'
                }`}
              >
                <div className="text-sm font-bold text-espresso">{SHUFFLE_MODE_LABELS[sm].title}</div>
                <div className="text-xs text-espresso-secondary mt-0.5">
                  {SHUFFLE_MODE_LABELS[sm].sub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Chapters */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-espresso">4. Select Chapters</h2>
            <p className="text-xs text-espresso-secondary">
              {selectedChapters.length === 0
                ? 'All 12 chapters included (Full Syllabus)'
                : `${selectedChapters.length} chapter(s) selected`}
            </p>
          </div>
          {selectedChapters.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedChapters([])}
              className="text-xs font-semibold text-espresso hover:underline"
            >
              Use All 12 Chapters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
          {chapters.map((ch) => {
            const active = selectedChapters.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => toggleChapter(ch.id)}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-espresso bg-sand-selected'
                    : 'border-sand-border bg-ivory hover:border-champagne'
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

      {/* Launch Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleStart}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm btn-primary shadow-editorial"
        >
          <Play className="w-4 h-4" /> Start Learning Session
        </button>
      </div>
    </div>
  );
};
