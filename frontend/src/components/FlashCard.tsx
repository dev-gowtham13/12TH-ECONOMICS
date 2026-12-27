import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { ProgressStatus, Question } from '../types';
import { BoldBullets } from './BoldBullets';

const MARK_LABEL: Record<Question['mark_type'], string> = {
  '1m': '1 மதிப்பெண் · அட்டை',
  '2m': '2 மதிப்பெண் · குறுவினா',
  '5m': '5 மதிப்பெண் · பெருவினா',
};

interface FlashCardProps {
  question: Question;
  questionNumber?: number;
  totalQuestions?: number;
  chapterLabel?: string;
  status?: ProgressStatus;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  onMarkAndNext: (status: ProgressStatus) => void;
}

export function FlashCard({
  question,
  questionNumber,
  totalQuestions,
  chapterLabel,
  status,
  bookmarked = false,
  onToggleBookmark,
  onMarkAndNext,
}: FlashCardProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [question.id]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.code === 'Space' &&
        (document.activeElement === document.body ||
          document.activeElement === document.documentElement)
      ) {
        e.preventDefault();
        setRevealed((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fallback1mAnswer =
    question.mark_type === '1m' &&
    !question.answer_ta.trim() &&
    Array.isArray(question.options_ta) &&
    typeof question.correct_option === 'number'
      ? question.options_ta[question.correct_option] ?? ''
      : question.answer_ta;

  return (
    <div className="animate-fade-up space-y-4">
      <div className="card-surface overflow-hidden">
        {/* Card header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50/70 px-5 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            {typeof questionNumber === 'number' && (
              <span className="rounded-lg bg-heading px-2.5 py-1 text-xs font-bold text-white">
                வினா {questionNumber}
                {typeof totalQuestions === 'number' ? ` / ${totalQuestions}` : ''}
              </span>
            )}
            <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-dark">
              {MARK_LABEL[question.mark_type]}
            </span>
            {chapterLabel && (
              <span className="rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-subtle">
                {chapterLabel}
              </span>
            )}
            {question.is_important && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-dark">
                <Sparkles className="h-3 w-3" />
                முக்கியம்
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {status === 'got_it' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-dark">
                <CheckCircle2 className="h-3.5 w-3.5" />
                நிறைவு
              </span>
            )}
            {status === 'practice' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-1 text-xs font-semibold text-danger-dark">
                <RotateCcw className="h-3.5 w-3.5" />
                மீண்டும் படி
              </span>
            )}
            {onToggleBookmark && (
              <button
                type="button"
                onClick={onToggleBookmark}
                aria-label={bookmarked ? 'புக்மார்க் நீக்கு' : 'புக்மார்க் சேர்'}
                title={bookmarked ? 'புக்மார்க் நீக்கு' : 'புக்மார்க் சேர்'}
                className={`press-feedback inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  bookmarked
                    ? 'border-warning-border bg-warning-soft text-warning-dark'
                    : 'border-line bg-white text-subtle hover:border-brand-border hover:text-brand'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Question face */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setRevealed((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setRevealed((v) => !v);
            }
          }}
          className="cursor-pointer p-5 text-left transition-colors hover:bg-slate-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:p-8"
        >
          <h2 className="study-text-q font-bold text-heading">
            {question.question_ta}
          </h2>

          {!revealed && (
            <div className="mt-7 flex items-center justify-center gap-3 rounded-2xl border border-dashed border-brand-border bg-gradient-to-r from-brand-soft/70 via-accent-soft/50 to-brand-soft/70 px-5 py-5 text-center transition-colors hover:border-brand">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-sm">
                <Eye className="h-5 w-5" />
              </div>
              <div className="text-left">
                <p className="text-[15px] font-bold text-brand-dark">
                  விடை காண்க (தட்டவும்)
                </p>
                <p className="text-xs text-subtle">
                  முதலில் முக்கியக் குறிப்புகளை நினைவில் கொண்டு வா
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Revealed Answer face */}
        {revealed && (
          <div className="border-t border-line bg-gradient-to-b from-slate-50/80 to-white p-5 sm:p-8">
            <div className="mb-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-dark">
                <span className="h-2 w-2 rounded-full bg-brand" />
                விடை · முக்கியக் குறிப்புகள்
              </span>
              <button
                type="button"
                onClick={() => setRevealed(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-subtle hover:text-heading"
              >
                <EyeOff className="h-3.5 w-3.5" />
                மறைக்க
              </button>
            </div>

            <BoldBullets
              text={fallback1mAnswer}
              singleAsPlain={question.mark_type === '1m'}
              numbered={question.mark_type !== '1m'}
            />
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onMarkAndNext('practice')}
          className={`press-feedback tap-target inline-flex items-center justify-center gap-2 rounded-2xl border-[1.5px] px-4 py-3 text-[15px] font-semibold ${
            status === 'practice'
              ? 'border-danger bg-danger-soft text-danger-dark shadow-sm'
              : 'border-line bg-white text-heading hover:border-danger hover:bg-danger-soft/50'
          }`}
        >
          <RotateCcw className="h-4 w-4" />
          மீண்டும் படி
        </button>
        <button
          type="button"
          onClick={() => onMarkAndNext('got_it')}
          className="press-feedback tap-target inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-success to-[#059669] px-4 py-3 text-[15px] font-semibold text-white shadow-sm hover:brightness-105"
        >
          <CheckCircle2 className="h-4 w-4" />
          தெரியும்
        </button>
      </div>
    </div>
  );
}
