import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { getDashboardProgress, resetAllProgress } from '../services/platformApi';

export const ProfilePage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const [tick, setTick] = useState(0);

  const stats = useMemo(
    () => getDashboardProgress(user?.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, tick]
  );

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const handleReset = () => {
    resetAllProgress(user?.id);
    setConfirmReset(false);
    setTick((t) => t + 1);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-espresso flex items-center gap-2.5">
          <User className="w-6 h-6 text-champagne" /> Student Profile
        </h1>
        <p className="text-sm text-espresso-secondary mt-0.5">
          Manage your account details, review lifetime statistics, and control saved progress.
        </p>
      </div>

      {/* Identity Card */}
      <div className="card-editorial p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="w-16 h-16 rounded-2xl object-cover border border-sand-border"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-espresso text-champagne flex items-center justify-center font-display text-2xl font-bold">
              {(user?.fullName || 'S')[0].toUpperCase()}
            </div>
          )}
          <div>
            <div className="font-display text-xl font-bold text-espresso">
              {user?.fullName || 'Student'}
            </div>
            <div className="text-sm text-espresso-secondary">{user?.email || 'Local Account'}</div>
            <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-sand-selected text-espresso text-[11px] font-semibold">
              <ShieldCheck className="w-3 h-3" /> TN Class 12 Economics • Student
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand-border bg-ivory hover:bg-sand-hover text-espresso text-xs font-semibold"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Lifetime Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-editorial p-4 text-center">
          <div className="font-display text-2xl font-bold text-espresso tabular-nums">
            {stats.overall_learning_percentage}%
          </div>
          <div className="text-[11px] text-espresso-secondary mt-0.5">Mastery</div>
        </div>
        <div className="card-editorial p-4 text-center">
          <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.completed_unique_questions}
          </div>
          <div className="text-[11px] text-espresso-secondary mt-0.5">Mastered Qs</div>
        </div>
        <div className="card-editorial p-4 text-center">
          <div className="font-display text-2xl font-bold text-espresso tabular-nums">
            {stats.total_exams_taken}
          </div>
          <div className="text-[11px] text-espresso-secondary mt-0.5">Mock Exams</div>
        </div>
        <div className="card-editorial p-4 text-center">
          <div className="font-display text-2xl font-bold text-espresso tabular-nums">
            {stats.average_exam_percentage}%
          </div>
          <div className="text-[11px] text-espresso-secondary mt-0.5">Avg Score</div>
        </div>
      </div>

      {/* Data Controls */}
      <div className="card-editorial p-6 border border-red-200 bg-red-50/40 space-y-3">
        <h2 className="font-display text-base font-bold text-red-900">Reset Saved Progress</h2>
        <p className="text-xs text-red-800">
          Clear all local learning sessions, mock exam history, bookmarks, and mastered question counts for this profile.
        </p>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset All Progress
        </button>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="Reset All Progress?"
        description="This will permanently clear all your mastered questions, learning sessions, bookmarks, and mock exam history."
        confirmLabel="Yes, Reset Everything"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
