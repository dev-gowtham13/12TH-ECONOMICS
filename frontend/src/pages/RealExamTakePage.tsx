import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Send,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import {
  getExamSession,
  saveExamSession,
  submitExamSession,
} from '../services/platformApi';
import type { ExamSession } from '../types/platform';
import { formatTimer, QUESTION_TYPE_LABELS } from '../utils/format';

export const RealExamTakePage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState<ExamSession | null>(() =>
    examId ? getExamSession(examId, user?.id) : null
  );
  const [remaining, setRemaining] = useState<number>(() => {
    if (!exam) return 0;
    return Math.max(0, Math.floor((new Date(exam.end_time).getTime() - Date.now()) / 1000));
  });
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  // Redirect if already submitted
  useEffect(() => {
    if (exam && exam.exam_status !== 'in_progress') {
      navigate(`/exam/results/${exam.id}`, { replace: true });
    }
  }, [exam, navigate]);

  // Countdown Timer
  useEffect(() => {
    if (!exam || exam.exam_status !== 'in_progress') return;
    const timer = window.setInterval(() => {
      const secs = Math.max(0, Math.floor((new Date(exam.end_time).getTime() - Date.now()) / 1000));
      setRemaining(secs);
      if (secs <= 0) {
        window.clearInterval(timer);
        submitExamSession(exam.id, user?.id, true);
        navigate(`/exam/results/${exam.id}`, { replace: true });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [exam, navigate, user?.id]);

  if (!exam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-beige p-6">
        <div className="card-editorial p-8 text-center space-y-4 max-w-md w-full">
          <h2 className="font-display text-xl font-bold text-espresso">Exam Not Found</h2>
          <Link to="/exam/setup" className="inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold btn-primary">
            Back to Exam Setup
          </Link>
        </div>
      </div>
    );
  }

  const idx = exam.current_question_index;
  const q = exam.questions[idx];

  const updateExam = (next: ExamSession) => {
    setExam(next);
    saveExamSession(next, user?.id);
  };

  const goTo = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= exam.questions.length) return;
    const questions = exam.questions.map((item, i) =>
      i === targetIdx ? { ...item, is_visited: true } : item
    );
    updateExam({ ...exam, current_question_index: targetIdx, questions });
  };

  const setAnswer = (val: string | null) => {
    const questions = exam.questions.map((item, i) =>
      i === idx
        ? {
            ...item,
            selected_answer: val,
            is_answered: Boolean(val && val.trim()),
            is_visited: true,
          }
        : item
    );
    updateExam({ ...exam, questions });
  };

  const toggleReview = () => {
    const questions = exam.questions.map((item, i) =>
      i === idx ? { ...item, is_marked_for_review: !item.is_marked_for_review } : item
    );
    updateExam({ ...exam, questions });
  };

  const handleConfirmSubmit = () => {
    submitExamSession(exam.id, user?.id, false);
    navigate(`/exam/results/${exam.id}`, { replace: true });
  };

  const answeredCount = exam.questions.filter((x) => x.is_answered).length;
  const reviewCount = exam.questions.filter((x) => x.is_marked_for_review).length;

  return (
    <div className="min-h-screen flex flex-col bg-beige text-espresso">
      {/* Top Portal Bar */}
      <header className="sticky top-0 z-20 bg-espresso text-ivory px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shadow-editorial">
        <div className="min-w-0">
          <div className="font-display font-bold text-sm sm:text-base truncate">{exam.exam_title}</div>
          <div className="text-[11px] text-[#E3D8CA]">
            Question {idx + 1} of {exam.total_questions} • {answeredCount} Answered
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold tabular-nums ${
              remaining <= 300 ? 'bg-red-600 text-white' : 'bg-white/10 text-champagne border border-champagne/40'
            }`}
          >
            <Clock className="w-4 h-4" />
            {formatTimer(remaining)}
          </div>
          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-champagne hover:bg-champagne-hover text-espresso text-xs font-bold"
          >
            <Send className="w-3.5 h-3.5" /> Submit
          </button>
        </div>
      </header>

      {/* Main Split View */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
        {/* Question Area */}
        <div className="lg:col-span-3 card-editorial p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sand-border">
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-espresso text-ivory font-bold">
                Q{idx + 1}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-sand-selected text-espresso font-semibold">
                Ch {q.chapter_number} • {QUESTION_TYPE_LABELS[q.question_type]?.short}
              </span>
            </div>
            <span className="text-xs font-bold text-espresso-secondary">
              {q.marks} Mark{q.marks > 1 ? 's' : ''}
            </span>
          </div>

          <h2 className="text-base sm:text-xl font-bold text-espresso leading-relaxed">
            {q.question_text}
          </h2>

          {q.question_type === 'mcq' && q.options ? (
            <div className="space-y-2.5">
              {q.options.map((opt) => {
                const selected = q.selected_answer === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAnswer(opt.key)}
                    className={`w-full text-left p-4 rounded-xl border-2 text-sm sm:text-base transition-all flex items-start gap-3 ${
                      selected
                        ? 'border-espresso bg-sand-selected text-espresso font-semibold'
                        : 'border-sand-border bg-ivory hover:border-champagne text-espresso'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${selected ? 'bg-espresso text-ivory' : 'bg-white border border-sand-border'}`}>
                      {opt.key}
                    </span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-espresso-secondary mb-1.5">
                Your Written Answer
              </label>
              <textarea
                rows={6}
                value={q.selected_answer || ''}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer in Tamil or English..."
                className="w-full p-4 rounded-xl border border-sand-border bg-ivory text-sm leading-relaxed"
              />
            </div>
          )}

          {/* Bottom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sand-border">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleReview}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  q.is_marked_for_review
                    ? 'bg-amber-100 border-amber-400 text-amber-950'
                    : 'bg-ivory border-sand-border text-espresso hover:bg-sand-hover'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {q.is_marked_for_review ? 'Marked for Review' : 'Mark for Review'}
              </button>
              <button
                type="button"
                onClick={() => setAnswer(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-xs font-semibold text-espresso-secondary"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => goTo(idx - 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                disabled={idx === exam.questions.length - 1}
                onClick={() => goTo(idx + 1)}
                className="inline-flex items-center gap-1 px-5 py-2 rounded-xl text-xs font-bold btn-primary disabled:opacity-40"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette */}
        <aside className="card-editorial p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
          <div className="font-display text-sm font-bold text-espresso">Question Palette</div>
          <div className="grid grid-cols-5 gap-2 max-h-[55vh] overflow-y-auto pr-1">
            {exam.questions.map((item, i) => {
              const isCurrent = i === idx;
              let cls = 'bg-ivory border-sand-border text-espresso-secondary';
              if (item.is_marked_for_review) {
                cls = 'bg-amber-100 border-amber-400 text-amber-950 font-bold';
              } else if (item.is_answered) {
                cls = 'bg-emerald-600 border-emerald-700 text-white font-bold';
              } else if (item.is_visited) {
                cls = 'bg-red-50 border-red-300 text-red-800';
              }
              return (
                <button
                  key={item.question_id}
                  type="button"
                  onClick={() => goTo(i)}
                  className={`h-9 rounded-lg border text-xs tabular-nums transition-all ${cls} ${
                    isCurrent ? 'ring-2 ring-espresso ring-offset-1' : ''
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="pt-3 border-t border-sand-border space-y-1.5 text-[11px] text-espresso-secondary">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Answered
              </span>
              <span className="font-bold text-espresso tabular-nums">{answeredCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-200 border border-amber-400 inline-block" /> Review
              </span>
              <span className="font-bold text-espresso tabular-nums">{reviewCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-ivory border border-sand-border inline-block" /> Remaining
              </span>
              <span className="font-bold text-espresso tabular-nums">{exam.total_questions - answeredCount}</span>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmSubmit}
        title="Submit Examination?"
        description="Once submitted, you cannot change your answers."
        details={`Answered: ${answeredCount} / ${exam.total_questions} • Marked for Review: ${reviewCount}`}
        confirmLabel="Submit Exam"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmSubmit(false)}
      />
    </div>
  );
};
