import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  GraduationCap,
  History,
  Play,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import {
  deleteExamSession,
  deleteLearningSession,
  getHistory,
} from '../services/platformApi';
import { formatDateTime, LEARNING_MODE_LABELS } from '../utils/format';

export const ExamHistoryPage: React.FC = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<'exams' | 'learning'>('exams');
  const [tick, setTick] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'exam' | 'learning'; id: string; title: string } | null>(null);

  const history = useMemo(
    () => getHistory(user?.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, tick]
  );

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'exam') {
      deleteExamSession(deleteTarget.id, user?.id);
    } else {
      deleteLearningSession(deleteTarget.id, user?.id);
    }
    setDeleteTarget(null);
    setTick((t) => t + 1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-espresso flex items-center gap-2.5">
          <History className="w-6 h-6 text-champagne" /> Exam & Learning History
        </h1>
        <p className="text-sm text-espresso-secondary mt-0.5">
          Review past mock examinations, resume unfinished sessions, and track your mastery over time.
        </p>
      </div>

      <div className="flex gap-2 p-1 rounded-xl bg-sand-hover border border-sand-border max-w-sm">
        <button
          type="button"
          onClick={() => setTab('exams')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
            tab === 'exams' ? 'bg-espresso text-ivory shadow-sm' : 'text-espresso-secondary hover:text-espresso'
          }`}
        >
          <ClipboardCheck className="w-3.5 h-3.5" /> Real Exams ({history.examSessions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('learning')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
            tab === 'learning' ? 'bg-espresso text-ivory shadow-sm' : 'text-espresso-secondary hover:text-espresso'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" /> Learning ({history.learningSessions.length})
        </button>
      </div>

      {tab === 'exams' ? (
        history.examSessions.length === 0 ? (
          <div className="card-editorial p-12 text-center space-y-3">
            <ClipboardCheck className="w-8 h-8 text-taupe mx-auto" />
            <div className="font-semibold text-espresso">No mock exams taken yet</div>
            <Link to="/exam/setup" className="inline-flex px-5 py-2.5 rounded-xl text-xs font-semibold btn-primary">
              Start First Real Exam
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {history.examSessions.map(({ exam, result }) => (
              <div
                key={exam.id}
                className="card-editorial p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-sand-selected text-espresso font-bold">
                      {exam.exam_mode === 'mcq_only' ? 'MCQ Only' : 'Mixed'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        exam.exam_status === 'in_progress'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {exam.exam_status === 'in_progress' ? 'In Progress' : 'Completed'}
                    </span>
                    <span className="text-taupe">{formatDateTime(exam.submitted_at || exam.start_time)}</span>
                  </div>
                  <div className="font-display text-base font-bold text-espresso">{exam.exam_title}</div>
                  <div className="text-xs text-espresso-secondary tabular-nums">
                    {exam.total_questions} Questions • Score: {result.obtained_marks}/{result.total_marks} ({result.percentage}%)
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={exam.exam_status === 'in_progress' ? `/exam/take/${exam.id}` : `/exam/results/${exam.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold btn-primary"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {exam.exam_status === 'in_progress' ? 'Resume' : 'View Results'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'exam', id: exam.id, title: exam.exam_title })}
                    className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                    title="Delete exam record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : history.learningSessions.length === 0 ? (
        <div className="card-editorial p-12 text-center space-y-3">
          <GraduationCap className="w-8 h-8 text-taupe mx-auto" />
          <div className="font-semibold text-espresso">No learning sessions yet</div>
          <Link to="/learning/setup" className="inline-flex px-5 py-2.5 rounded-xl text-xs font-semibold btn-primary">
            Start Learning Session
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {history.learningSessions.map((s) => {
            const pct = Math.round((s.completed_questions.length / Math.max(1, s.total_questions)) * 100);
            return (
              <div
                key={s.id}
                className="card-editorial p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-sand-selected text-espresso font-bold">
                      {LEARNING_MODE_LABELS[s.mode]}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        s.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {s.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                    <span className="text-taupe">{formatDateTime(s.updated_at)}</span>
                  </div>
                  <div className="font-display text-base font-bold text-espresso">{s.chapter_title}</div>
                  <div className="text-xs text-espresso-secondary tabular-nums">
                    {s.completed_questions.length}/{s.total_questions} mastered ({pct}%)
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={s.status === 'completed' ? `/learning/results/${s.id}` : `/learning/session/${s.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold btn-primary"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {s.status === 'completed' ? 'View Results' : 'Resume'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ type: 'learning', id: s.id, title: s.chapter_title })}
                    className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                    title="Delete learning session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type === 'exam' ? 'Exam' : 'Learning Session'}?`}
        description="This record will be permanently removed from your local history."
        details={deleteTarget?.title}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
