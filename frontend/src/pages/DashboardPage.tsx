import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Play,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import {
  deleteLearningSession,
  getDashboardProgress,
  submitExamSession,
} from '../services/platformApi';
import {
  formatDateTime,
  LEARNING_MODE_LABELS,
  SHUFFLE_MODE_LABELS,
} from '../utils/format';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [confirmDeleteLearning, setConfirmDeleteLearning] = useState(false);

  const data = useMemo(
    () => getDashboardProgress(user?.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, refreshKey]
  );

  const handleDeleteActiveLearning = () => {
    if (!data.active_learning_id) return;
    deleteLearningSession(data.active_learning_id, user?.id);
    setConfirmDeleteLearning(false);
    setRefreshKey((k) => k + 1);
  };

  const handleSubmitActiveExam = (examId: string) => {
    if (!window.confirm('Are you sure you want to submit this examination now?')) return;
    submitExamSession(examId, user?.id);
    navigate(`/exam/results/${examId}`);
  };

  const activeLearning = data.active_learning_summary;

  return (
    <div className="space-y-6">
      {/* Active Real Exam Resume Banner */}
      {data.has_active_exam && data.active_exam_id && !dismissedResume && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-amber-950">
                Your previous examination is incomplete. Would you like to continue?
              </h3>
              <p className="text-sm text-amber-800 mt-0.5">
                {data.active_exam_title} — Your exam timer is still active.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to={`/exam/take/${data.active_exam_id}`}
              className="px-4 py-2 text-xs font-semibold flex items-center gap-1.5 btn-primary"
            >
              <Play className="w-3.5 h-3.5" /> Continue Exam
            </Link>
            <button
              onClick={() => handleSubmitActiveExam(data.active_exam_id!)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Submit Now
            </button>
            <button
              onClick={() => setDismissedResume(true)}
              className="px-3 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-medium hover:bg-amber-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Welcome Hero Card */}
      <div className="bg-espresso text-ivory rounded-3xl p-6 sm:p-8 shadow-editorial-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-champagne/40 text-champagne text-xs font-semibold">
            TN Class 12 Economics • 2026–2027
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
            Welcome, {user?.fullName || 'Student'}
          </h1>
          <p className="text-sm text-[#E3D8CA]">
            Master all {data.total_chapters} chapters and {data.total_questions} Tamil-medium Economics questions with retry-based learning, Match the Following, and timed mock exams.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/learning/setup"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-champagne hover:bg-champagne-hover text-espresso font-bold text-sm transition-colors"
          >
            <GraduationCap className="w-4 h-4" /> Start Learning
          </Link>
          <Link
            to="/exam/setup"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-ivory font-semibold text-sm transition-colors"
          >
            <ClipboardCheck className="w-4 h-4" /> Take Real Exam
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-editorial p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-espresso-secondary mb-2">
            <span>Overall Progress</span>
            <TrendingUp className="w-4 h-4 text-champagne" />
          </div>
          <div className="font-display text-3xl font-bold text-espresso tabular-nums">
            {data.overall_learning_percentage}%
          </div>
          <div className="w-full h-2 bg-sand-selected rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-espresso rounded-full transition-all"
              style={{ width: `${data.overall_learning_percentage}%` }}
            />
          </div>
          <div className="text-[11px] text-taupe mt-2 tabular-nums">
            {data.completed_unique_questions} / {data.total_questions} mastered
          </div>
        </div>

        <div className="card-editorial p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-espresso-secondary mb-2">
            <span>Questions Mastered</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-3xl font-bold text-emerald-700 tabular-nums">
            {data.completed_unique_questions}
          </div>
          <div className="text-[11px] text-espresso-secondary mt-2 tabular-nums">
            {data.remaining_questions} remaining across {data.total_chapters} chapters
          </div>
        </div>

        <div className="card-editorial p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-espresso-secondary mb-2">
            <span>Accuracy Stats</span>
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="font-display text-3xl font-bold text-espresso tabular-nums">
            {data.total_answered_attempts > 0
              ? `${Math.round((data.correct_answers / data.total_answered_attempts) * 100)}%`
              : '—'}
          </div>
          <div className="text-[11px] text-espresso-secondary mt-2 tabular-nums">
            {data.correct_answers} correct • {data.wrong_answers} wrong
          </div>
        </div>

        <div className="card-editorial p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-espresso-secondary mb-2">
            <span>Mock Exams</span>
            <ClipboardCheck className="w-4 h-4 text-champagne" />
          </div>
          <div className="font-display text-3xl font-bold text-espresso tabular-nums">
            {data.total_exams_taken}
          </div>
          <div className="text-[11px] text-espresso-secondary mt-2 tabular-nums">
            Average score: {data.total_exams_taken > 0 ? `${data.average_exam_percentage}%` : '—'}
          </div>
        </div>
      </div>

      {/* Active Learning Resume Card */}
      {activeLearning && (
        <div className="card-editorial p-5 border-2 border-champagne bg-ivory flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sand-selected text-espresso text-[11px] font-bold">
              Active Learning Session
            </div>
            <h3 className="font-display text-lg font-bold text-espresso">
              {activeLearning.chapter_title}
            </h3>
            <p className="text-xs text-espresso-secondary">
              {LEARNING_MODE_LABELS[activeLearning.mode]} •{' '}
              {SHUFFLE_MODE_LABELS[activeLearning.shuffle_mode]?.title} •{' '}
              {activeLearning.learning_flow === 'mcq_rounds'
                ? `Round ${activeLearning.round_number} (${activeLearning.round_answered_count}/${activeLearning.round_total_questions})`
                : `Batch ${activeLearning.current_batch}/${activeLearning.total_batches}`}{' '}
              • {activeLearning.completed_count}/{activeLearning.total_questions} mastered ({activeLearning.progress_percent}%)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/learning/session/${activeLearning.id}`}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold btn-primary inline-flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Resume Session
            </Link>
            <button
              type="button"
              onClick={() => setConfirmDeleteLearning(true)}
              className="p-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
              title="Delete unfinished session"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chapter Progress Overview */}
        <div className="lg:col-span-2 card-editorial p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-espresso flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-champagne" /> Chapter Progress
            </h2>
            <Link to="/chapters" className="text-xs font-semibold text-espresso hover:underline inline-flex items-center gap-1">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {data.chapter_progress.map((ch) => (
              <div
                key={ch.id}
                className="p-3.5 rounded-xl bg-ivory border border-sand-border hover:border-champagne transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-taupe">Chapter {ch.chapter_number}</div>
                    <div className="text-sm font-semibold text-espresso truncate">{ch.tamil_title}</div>
                  </div>
                  <span className="text-xs font-bold text-espresso tabular-nums shrink-0">
                    {ch.progress_percent}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-sand-selected rounded-full overflow-hidden">
                  <div
                    className="h-full bg-espresso rounded-full transition-all"
                    style={{ width: `${ch.progress_percent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-espresso-secondary mt-1.5">
                  <span>{ch.completed_questions} / {ch.total_questions} completed</span>
                  <span>1M: {ch.breakdown.mcq} • 2M: {ch.breakdown.very_short} • 5M: {ch.breakdown.long}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card-editorial p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-espresso">Recent Activity</h2>
            <Link to="/history" className="text-xs font-semibold text-espresso hover:underline">
              History
            </Link>
          </div>
          {data.recent_activity.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-espresso-secondary">No activity yet.</p>
              <Link
                to="/learning/setup"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold btn-primary"
              >
                Start First Session <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recent_activity.map((item) => (
                <Link
                  key={item.type + item.id}
                  to={
                    item.type === 'learning'
                      ? item.status === 'completed'
                        ? `/learning/results/${item.id}`
                        : `/learning/session/${item.id}`
                      : item.status === 'in_progress'
                        ? `/exam/take/${item.id}`
                        : `/exam/results/${item.id}`
                  }
                  className="block p-3 rounded-xl bg-ivory border border-sand-border hover:border-champagne transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        item.type === 'exam'
                          ? 'bg-sand-selected text-espresso'
                          : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {item.type === 'exam' ? 'Real Exam' : 'Learning'}
                    </span>
                    <span className="text-[11px] text-taupe">{formatDateTime(item.timestamp)}</span>
                  </div>
                  <div className="text-sm font-semibold text-espresso truncate mt-1.5">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-espresso-secondary mt-0.5 tabular-nums">
                    {item.type === 'exam'
                      ? item.status === 'in_progress'
                        ? 'In Progress'
                        : `Score: ${item.score}/${item.total_marks} (${item.percentage}%)`
                      : `${item.completed}/${item.total} mastered (${item.percentage}%)`}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmDeleteLearning}
        title="Delete Unfinished Session?"
        description="This will remove your current learning session progress. Your mastered question history will remain safe."
        details={activeLearning?.chapter_title}
        confirmLabel="Delete Session"
        onConfirm={handleDeleteActiveLearning}
        onCancel={() => setConfirmDeleteLearning(false)}
      />
    </div>
  );
};
