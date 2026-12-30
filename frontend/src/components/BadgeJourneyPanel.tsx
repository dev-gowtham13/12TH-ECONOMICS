import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { OneMarkBatchAttempt } from '../types';

interface BadgeJourneyPanelProps {
  totalBatches: number;
  totalQuestions: number;
  batchSize: number;
  safeBatchIndex: number;
  unlockedBatchIndex: number;
  completedBatchesSet: Set<number>;
  answeredCountInCurrent: number;
  currentBatchLength: number;
  draftAnswers: Record<string, Record<string, number>>;
  attemptHistory: OneMarkBatchAttempt[];
  onSelectBadge: (idx: number) => void;
  onContinueLearning: () => void;
}

export function BadgeJourneyPanel({
  totalBatches,
  totalQuestions,
  batchSize,
  safeBatchIndex,
  unlockedBatchIndex,
  completedBatchesSet,
  answeredCountInCurrent,
  currentBatchLength,
  draftAnswers,
  attemptHistory,
  onSelectBadge,
  onContinueLearning,
}: BadgeJourneyPanelProps) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const completedCount = completedBatchesSet.size;
  const lockedCount = Math.max(0, totalBatches - 1 - unlockedBatchIndex);
  const overallPct =
    totalBatches > 0 ? Math.round((completedCount / totalBatches) * 100) : 0;

  const currentStart = safeBatchIndex * batchSize + 1;
  const currentEnd = Math.min((safeBatchIndex + 1) * batchSize, totalQuestions);
  const currentIsCompleted = completedBatchesSet.has(safeBatchIndex);
  const currentProgressPct = currentIsCompleted
    ? 100
    : currentBatchLength > 0
    ? Math.round((answeredCountInCurrent / currentBatchLength) * 100)
    : 0;

  const currentLatestAttempt = attemptHistory.find(
    (a) => a.batchIndex === safeBatchIndex
  );

  // Compact path window: show up to 1 previous, current, and up to 4 upcoming badges
  const windowStart = Math.max(0, safeBatchIndex - 1);
  const windowEnd = Math.min(totalBatches - 1, windowStart + 5);
  const pathIndices = Array.from(
    { length: windowEnd - windowStart + 1 },
    (_, i) => windowStart + i
  );

  return (
    <div className="space-y-4">
      {/* 1. Progress Overview + Active Spotlight Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Progress Overview Card */}
        <div className="card-surface p-5 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] border border-[#62A7EA]/40 px-3 py-1 text-xs font-bold text-[#0C1B48]">
                <Award className="h-3.5 w-3.5 text-[#1D6FD6]" />
                கற்றல் பயண நிலை (Badge Journey)
              </div>
              <span className="text-sm font-extrabold text-[#0C1B48]">
                {overallPct}% நிறைவு
              </span>
            </div>

            {/* Animated Overall Progress Bar */}
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFF6FF] border border-[#62A7EA]/25">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overallPct}%` }}
                transition={{ duration: reduced ? 0 : 0.6, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-[#62A7EA] via-[#3B82F6] to-emerald-500"
              />
            </div>
          </div>

          {/* 4 Compact Stat Pills */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-line bg-[#F8FAFC] px-3 py-2.5">
              <p className="text-[11px] font-medium text-subtle">மொத்த Badges</p>
              <p className="mt-0.5 text-lg font-extrabold text-[#0C1B48]">
                {totalBatches}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5">
              <p className="text-[11px] font-medium text-emerald-700">முடித்தவை</p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-800">
                {completedCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#62A7EA]/50 bg-[#EFF6FF] px-3 py-2.5">
              <p className="text-[11px] font-medium text-[#1D6FD6]">தற்போதையது</p>
              <p className="mt-0.5 text-lg font-extrabold text-[#0C1B48]">
                #{safeBatchIndex + 1}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">பூட்டியவை</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-700">
                {lockedCount}
              </p>
            </div>
          </div>
        </div>

        {/* Current Active Badge Spotlight Card (Navy + Lemon Glow) */}
        <motion.div
          animate={
            reduced
              ? undefined
              : {
                  boxShadow: [
                    '0 10px 28px rgba(12,27,72,0.16)',
                    '0 12px 34px rgba(98,167,234,0.28)',
                    '0 10px 28px rgba(12,27,72,0.16)',
                  ],
                }
          }
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#06133B] via-[#0C1B48] to-[#17357D] p-5 text-white lg:col-span-5 flex flex-col justify-between"
        >
          {/* Decorative Lemon/Glacier glow orb */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#F7EA1E]/20 blur-2xl"
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7EA1E] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0C1B48]">
                <Sparkles className="h-3 w-3" />
                {currentIsCompleted ? 'வெற்றி பெற்ற Badge' : 'செயலில் உள்ள Badge'}
              </span>
              <h3 className="mt-2 text-xl font-extrabold text-white">
                Badge {safeBatchIndex + 1}{' '}
                <span className="text-sm font-semibold text-[#93C5FD]">
                  (வினா {currentStart}–{currentEnd})
                </span>
              </h3>
              <p className="mt-0.5 text-xs text-[#CBE3FF]">
                {currentIsCompleted
                  ? '5/5 சரியான விடைகளுடன் தேர்ச்சி!'
                  : currentLatestAttempt
                  ? `முந்தைய முயற்சி: ${currentLatestAttempt.score}/${currentLatestAttempt.total} · 5/5 பெற முயற்சி செய்`
                  : `தற்போதைய பதிலளிப்பு: ${answeredCountInCurrent} / ${currentBatchLength}`}
              </p>
            </div>

            <motion.div
              animate={reduced ? undefined : { y: [0, -4, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#62A7EA]/20 border border-[#62A7EA]/40 text-[#F7EA1E]"
            >
              <Trophy className="h-5 w-5" />
            </motion.div>
          </div>

          <div className="relative z-10 mt-4 space-y-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${currentProgressPct}%` }}
                transition={{ duration: reduced ? 0 : 0.45 }}
                className="h-full rounded-full bg-gradient-to-r from-[#62A7EA] to-[#F7EA1E]"
              />
            </div>

            <button
              type="button"
              onClick={onContinueLearning}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#F7EA1E] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#0C1B48] shadow-md hover:bg-[#FEF08A] transition-colors"
            >
              கற்றலைத் தொடர்க (Continue Learning)
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* 2. Compact Stepped Learning Path + Expand Toggle */}
      <div className="card-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-extrabold text-[#0C1B48]">
              பயணப் பாதை (Learning Path)
            </p>
            <p className="text-[11px] text-subtle">
              ஒவ்வொரு Badge-லும் 5/5 பெற்ற பின்னரே அடுத்த நிலை திறக்கும்.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#62A7EA]/60 bg-[#EFF6FF] px-3 py-1.5 text-xs font-bold text-[#0C1B48] hover:bg-[#DBEAFE] transition-colors"
          >
            {expanded ? (
              <>
                சுருக்கு
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                அனைத்து {totalBatches} Badges-ஐயும் காண்க
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

        {/* Compact Horizontal Learning Path */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {pathIndices.map((idx, pos) => {
            const startNum = idx * batchSize + 1;
            const endNum = Math.min((idx + 1) * batchSize, totalQuestions);
            const isCompleted = completedBatchesSet.has(idx);
            const isLocked = idx > unlockedBatchIndex;
            const isCurrent = idx === safeBatchIndex;

            let pillCls =
              'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed opacity-80';
            if (isCurrent) {
              pillCls =
                'border-[#F7EA1E] bg-[#0C1B48] text-white ring-2 ring-[#F7EA1E]/70 shadow-md';
            } else if (isCompleted) {
              pillCls =
                'border-[#62A7EA] bg-gradient-to-r from-emerald-50 to-[#EFF6FF] text-emerald-900 hover:border-emerald-500';
            } else if (!isLocked) {
              pillCls =
                'border-[#62A7EA] bg-[#EFF6FF] text-[#0C1B48] hover:bg-[#DBEAFE]';
            }

            return (
              <div key={idx} className="flex items-center gap-2 shrink-0">
                {pos > 0 && (
                  <div
                    className={`h-0.5 w-4 sm:w-6 rounded-full ${
                      idx <= unlockedBatchIndex ? 'bg-[#62A7EA]' : 'bg-slate-200'
                    }`}
                  />
                )}
                <motion.button
                  whileHover={isLocked || reduced ? undefined : { y: -2 }}
                  whileTap={isLocked || reduced ? undefined : { scale: 0.98 }}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onSelectBadge(idx)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all ${pillCls}`}
                >
                  {isCompleted ? (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        isCurrent ? 'text-[#F7EA1E]' : 'text-emerald-600'
                      }`}
                    />
                  ) : isLocked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F7EA1E] ring-2 ring-[#62A7EA]" />
                  )}
                  <div>
                    <div className="text-xs font-extrabold leading-tight">
                      Badge {idx + 1}
                    </div>
                    <div
                      className={`text-[10px] font-medium ${
                        isCurrent ? 'text-[#BFDBFE]' : 'opacity-75'
                      }`}
                    >
                      Q{startNum}–{endNum}
                    </div>
                  </div>
                </motion.button>
              </div>
            );
          })}

          {windowEnd < totalBatches - 1 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="shrink-0 rounded-xl border border-dashed border-[#62A7EA] px-3 py-2 text-[11px] font-bold text-[#1D6FD6] hover:bg-[#EFF6FF]"
            >
              +{totalBatches - 1 - windowEnd} மேலும்...
            </button>
          )}
        </div>

        {/* Expandable All-Badges Explorer */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={reduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduced ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-line grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {Array.from({ length: totalBatches }, (_, idx) => {
                  const startNum = idx * batchSize + 1;
                  const endNum = Math.min((idx + 1) * batchSize, totalQuestions);
                  const isCompleted = completedBatchesSet.has(idx);
                  const isLocked = idx > unlockedBatchIndex;
                  const isCurrent = idx === safeBatchIndex;
                  const draftCount = Object.keys(
                    draftAnswers[String(idx)] ?? {}
                  ).length;

                  let itemCls =
                    'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed opacity-70';
                  if (isCurrent) {
                    itemCls =
                      'border-[#F7EA1E] bg-[#0C1B48] text-white ring-2 ring-[#F7EA1E]/70';
                  } else if (isCompleted) {
                    itemCls =
                      'border-emerald-300 bg-emerald-50/80 text-emerald-900 hover:border-[#62A7EA]';
                  } else if (!isLocked) {
                    itemCls =
                      'border-[#62A7EA] bg-[#EFF6FF] text-[#0C1B48] hover:bg-[#DBEAFE]';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        onSelectBadge(idx);
                        setExpanded(false);
                      }}
                      className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-all ${itemCls}`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="text-[11px] font-extrabold">
                          #{idx + 1}
                        </span>
                        {isCompleted ? (
                          <Trophy
                            className={`h-3.5 w-3.5 ${
                              isCurrent ? 'text-[#F7EA1E]' : 'text-emerald-600'
                            }`}
                          />
                        ) : isLocked ? (
                          <Lock className="h-3 w-3 text-slate-400" />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-[#62A7EA]" />
                        )}
                      </div>
                      <span className="mt-0.5 text-[10px] opacity-80">
                        {startNum}–{endNum}
                        {!isCompleted && !isLocked && draftCount > 0
                          ? ` (${draftCount}/5)`
                          : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
