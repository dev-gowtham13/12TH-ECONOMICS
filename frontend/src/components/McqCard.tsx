import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { CelebrationPopper } from './CelebrationPopper';
import type { ProgressStatus, Question } from '../types';

const OPTION_LABELS = ['அ', 'ஆ', 'இ', 'ஈ'];

interface McqCardProps {
  question: Question;
  questionNumber?: number;
  totalQuestions?: number;
  chapterLabel?: string;
  status?: ProgressStatus;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  onMarkStatus: (status: ProgressStatus) => void;
  onNext: () => void;
  isLast: boolean;
}

export function McqCard({
  question,
  questionNumber,
  totalQuestions,
  chapterLabel,
  status,
  bookmarked = false,
  onToggleBookmark,
  onMarkStatus,
  onNext,
  isLast,
}: McqCardProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    setSelected(null);
  }, [question.id]);

  const options = Array.isArray(question.options_ta) ? question.options_ta : [];
  const correctIdx =
    typeof question.correct_option === 'number' ? question.correct_option : -1;
  const answered = selected !== null;
  const isCorrect = answered && selected === correctIdx;

  function handleSelect(index: number) {
    if (answered) return;
    setSelected(index);
    const correct = index === correctIdx;
    if (correct) {
      setCelebrateKey((k) => k + 1);
    }
    onMarkStatus(correct ? 'got_it' : 'practice');
  }

  return (
    <div className="card-surface animate-fade-up overflow-hidden">
      <CelebrationPopper trigger={celebrateKey} />
      {/* Top metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-slate-50/70 px-5 py-3.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          {typeof questionNumber === 'number' && (
            <span className="rounded-lg bg-heading px-2.5 py-1 text-xs font-bold text-white">
              வினா {questionNumber}
              {typeof totalQuestions === 'number' ? ` / ${totalQuestions}` : ''}
            </span>
          )}
          <span className="rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-dark">
            1 மதிப்பெண் · MCQ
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

      {/* Question & options */}
      <div className="p-5 sm:p-8">
        <h2 className="study-text-q mb-6 font-bold text-heading">
          {question.question_ta}
        </h2>

        <div className="grid grid-cols-1 gap-3">
          {options.map((opt, index) => {
            let btnCls =
              'border-line bg-white text-heading hover:border-brand-border hover:bg-brand-soft/45';
            let badgeCls = 'border-line bg-slate-50 text-subtle';
            let statusIcon: 'ok' | 'bad' | null = null;

            if (answered) {
              if (index === correctIdx) {
                btnCls =
                  'border-success bg-success-soft text-[#065F46] font-semibold shadow-sm';
                badgeCls = 'border-success bg-success text-white';
                statusIcon = 'ok';
              } else if (index === selected) {
                btnCls =
                  'border-danger bg-danger-soft text-[#991B1B] font-semibold';
                badgeCls = 'border-danger bg-danger text-white';
                statusIcon = 'bad';
              } else {
                btnCls = 'border-line/70 bg-slate-50/70 text-subtle opacity-70';
                badgeCls = 'border-line bg-white text-subtle';
              }
            }

            return (
              <button
                key={index}
                type="button"
                onClick={() => handleSelect(index)}
                disabled={answered}
                className={`press-feedback tap-target group flex w-full items-center gap-4 rounded-2xl border-[1.5px] px-4 py-3.5 text-left transition-all sm:px-5 sm:py-4 ${btnCls} disabled:cursor-default`}
              >
                <span
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition-colors ${badgeCls}`}
                >
                  {statusIcon === 'ok' ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : statusIcon === 'bad' ? (
                    <XCircle className="h-5 w-5" />
                  ) : (
                    OPTION_LABELS[index] ?? index + 1
                  )}
                </span>
                <span className="study-text-body flex-1">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback strip */}
      {answered && (
        <div
          className={`border-t px-5 py-5 sm:px-8 ${
            isCorrect
              ? 'border-success-border bg-success-soft/75'
              : 'border-danger-border bg-danger-soft/75'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {isCorrect ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-dark" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-dark" />
              )}
              <div>
                <p
                  className={`text-[15px] font-bold ${
                    isCorrect ? 'text-[#065F46]' : 'text-[#991B1B]'
                  }`}
                >
                  {isCorrect
                    ? 'மிகச் சரி! சரியான விடையைத் தேர்ந்தெடுத்துள்ளாய்.'
                    : 'தவறான விடை'}
                </p>
                {!isCorrect && (
                  <p className="mt-0.5 text-sm text-[#7F1D1D]">
                    சரியான விடை:{' '}
                    <strong>
                      {OPTION_LABELS[correctIdx] ?? ''}. {options[correctIdx] ?? ''}
                    </strong>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onMarkStatus('practice')}
                className={`press-feedback tap-target rounded-xl border px-3.5 text-xs font-semibold ${
                  status === 'practice'
                    ? 'border-danger bg-white text-danger-dark shadow-sm'
                    : 'border-line bg-white/80 text-heading hover:border-danger'
                }`}
              >
                மீண்டும் படி
              </button>
              <button
                type="button"
                onClick={() => onMarkStatus('got_it')}
                className={`press-feedback tap-target rounded-xl border px-3.5 text-xs font-semibold ${
                  status === 'got_it'
                    ? 'border-success bg-success text-white shadow-sm'
                    : 'border-line bg-white/80 text-heading hover:border-success'
                }`}
              >
                தெரியும்
              </button>
              {!isLast && (
                <button
                  type="button"
                  onClick={onNext}
                  className="btn-primary tap-target inline-flex items-center gap-1.5 rounded-xl px-5 text-sm font-semibold"
                >
                  அடுத்தது
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
