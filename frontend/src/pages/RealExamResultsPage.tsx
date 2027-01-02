import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Trophy, XCircle } from 'lucide-react';
import { RichAnswerText } from '../components/RichAnswerText';
import { useAuth } from '../context/AuthContext';
import { computeExamResult, getExamSession } from '../services/platformApi';
import { formatDateTime, QUESTION_TYPE_LABELS } from '../utils/format';

export const RealExamResultsPage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const { user } = useAuth();

  const exam = useMemo(
    () => (examId ? getExamSession(examId, user?.id) : null),
    [examId, user?.id]
  );

  if (!exam) {
    return (
      <div className="max-w-xl mx-auto card-editorial p-8 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-espresso">Exam Result Not Found</h2>
        <Link to="/history" className="inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold btn-primary">
          View Exam History
        </Link>
      </div>
    );
  }

  const res = computeExamResult(exam);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Summary Card */}
      <div className="card-editorial p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-espresso text-champagne flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-espresso">{res.exam_title}</h1>
              <p className="text-xs text-espresso-secondary mt-0.5">
                Submitted: {formatDateTime(res.submitted_at)} • Status: {res.exam_status.toUpperCase()}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <div className="font-display text-4xl font-bold text-espresso tabular-nums">
              {res.percentage}%
            </div>
            <div className="text-xs text-espresso-secondary tabular-nums">
              {res.obtained_marks} / {res.total_marks - res.pending_manual_marks} auto-graded marks
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums">{res.correct_count}</div>
            <div className="text-[11px] text-emerald-800">Correct</div>
          </div>
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-center">
            <div className="font-display text-2xl font-bold text-red-700 tabular-nums">{res.wrong_count}</div>
            <div className="text-[11px] text-red-800">Wrong</div>
          </div>
          <div className="p-3.5 rounded-xl bg-ivory border border-sand-border text-center">
            <div className="font-display text-2xl font-bold text-espresso tabular-nums">{res.unanswered_count}</div>
            <div className="text-[11px] text-espresso-secondary">Unanswered</div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
            <div className="font-display text-2xl font-bold text-amber-800 tabular-nums">{res.manual_review_count}</div>
            <div className="text-[11px] text-amber-900">Self-Review (2M/5M)</div>
          </div>
        </div>
      </div>

      {/* Chapter Breakdown */}
      <div className="card-editorial p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-espresso flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-champagne" /> Chapter-wise Breakdown
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-espresso text-ivory text-left text-xs">
                <th className="px-3 py-2.5 rounded-tl-lg">Chapter</th>
                <th className="px-3 py-2.5">Qs</th>
                <th className="px-3 py-2.5">Correct</th>
                <th className="px-3 py-2.5">Wrong</th>
                <th className="px-3 py-2.5 rounded-tr-lg">Marks</th>
              </tr>
            </thead>
            <tbody>
              {res.chapter_breakdown.map((row) => (
                <tr key={row.chapter_id} className="border-b border-sand-border bg-ivory/60">
                  <td className="px-3 py-2.5 font-medium text-espresso">
                    Ch {row.chapter_number}: {row.tamil_title}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">{row.total_questions}</td>
                  <td className="px-3 py-2.5 text-emerald-700 font-semibold tabular-nums">{row.correct}</td>
                  <td className="px-3 py-2.5 text-red-700 font-semibold tabular-nums">{row.wrong}</td>
                  <td className="px-3 py-2.5 font-bold tabular-nums">
                    {row.obtained_marks}/{row.total_marks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Question Review */}
      <div className="space-y-3.5">
        <h2 className="font-display text-lg font-bold text-espresso">Detailed Question Review</h2>
        {res.questions_review.map((qr) => (
          <div
            key={qr.question_id}
            className={`card-editorial p-5 space-y-3 border-l-4 ${
              qr.evaluation_status === 'correct'
                ? 'border-l-emerald-600'
                : qr.evaluation_status === 'wrong'
                  ? 'border-l-red-600'
                  : qr.evaluation_status === 'manual_review'
                    ? 'border-l-amber-500'
                    : 'border-l-taupe'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-espresso text-ivory font-bold">Q{qr.question_order}</span>
                <span className="text-espresso-secondary font-semibold">
                  Ch {qr.chapter_number} • {QUESTION_TYPE_LABELS[qr.question_type]?.short}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold ${
                  qr.evaluation_status === 'correct'
                    ? 'bg-emerald-50 text-emerald-800'
                    : qr.evaluation_status === 'wrong'
                      ? 'bg-red-50 text-red-800'
                      : qr.evaluation_status === 'manual_review'
                        ? 'bg-amber-50 text-amber-900'
                        : 'bg-sand-hover text-espresso-secondary'
                }`}
              >
                {qr.evaluation_status === 'correct' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {qr.evaluation_status === 'wrong' && <XCircle className="w-3.5 h-3.5" />}
                {qr.evaluation_status.replace('_', ' ').toUpperCase()}
              </span>
            </div>

            <div className="text-sm sm:text-base font-bold text-espresso">{qr.question_text}</div>

            {qr.question_type === 'mcq' && qr.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                {qr.options.map((opt) => {
                  const isCorrect = opt.key === qr.correct_answer;
                  const isChosen = opt.key === qr.selected_answer;
                  return (
                    <div
                      key={opt.key}
                      className={`px-3 py-2 rounded-xl border ${
                        isCorrect
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                          : isChosen
                            ? 'bg-red-50 border-red-400 text-red-950 font-semibold'
                            : 'bg-ivory border-sand-border text-espresso-secondary'
                      }`}
                    >
                      <strong className="mr-1.5">{opt.key}.</strong>
                      {opt.text}
                    </div>
                  );
                })}
              </div>
            )}

            {qr.question_type !== 'mcq' && (
              <div className="space-y-2 text-sm">
                {qr.selected_answer && (
                  <div className="p-3 rounded-xl bg-sand-hover border border-sand-border">
                    <div className="text-[11px] font-bold text-taupe mb-1">Your Answer</div>
                    <p className="whitespace-pre-wrap text-espresso">{qr.selected_answer}</p>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-ivory border border-sand-border">
                  <div className="text-[11px] font-bold text-taupe mb-1">Official Answer</div>
                  <RichAnswerText text={qr.answer_text} className="text-sm" />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 justify-end">
        <Link to="/history" className="px-5 py-2.5 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-sm font-semibold text-espresso">
          Back to History
        </Link>
        <Link to="/exam/setup" className="px-6 py-2.5 rounded-xl text-sm font-semibold btn-primary">
          Take Another Exam
        </Link>
      </div>
    </div>
  );
};
