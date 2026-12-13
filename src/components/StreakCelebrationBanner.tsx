import React from 'react';
import { Flame, Trophy, X } from 'lucide-react';

interface StreakCelebrationBannerProps {
  newRecord: number;
  previousRecord: number;
  currentStreak?: number;
  studentName?: string;
  onDismiss: () => void;
}

const STREAK_MILESTONES = [3, 7, 14, 21, 30, 60, 90, 180, 365];

function getNextStreakMilestone(streakDays: number): number {
  const match = STREAK_MILESTONES.find((m) => m > streakDays);
  if (match) return match;
  return Math.ceil((streakDays + 1) / 30) * 30;
}

export const StreakCelebrationBanner: React.FC<StreakCelebrationBannerProps> = ({
  newRecord,
  previousRecord,
  currentStreak,
  studentName = 'You',
  onDismiss,
}) => {
  const activeStreak = currentStreak ?? newRecord;
  const nextMilestone = getNextStreakMilestone(activeStreak);
  const milestonePct = Math.min(
    100,
    Math.round((activeStreak / Math.max(1, nextMilestone)) * 100),
  );
  const prevBestPct = Math.min(
    100,
    Math.round((previousRecord / Math.max(1, nextMilestone)) * 100),
  );
  const streakGain = Math.max(0, activeStreak - previousRecord);

  const headline =
    previousRecord > 0
      ? `New Study Streak Record: ${newRecord} Consecutive ${newRecord === 1 ? 'Day' : 'Days'}!`
      : `Study Streak Started: ${newRecord} ${newRecord === 1 ? 'Day' : 'Days'} Logged!`;

  const subtext =
    previousRecord > 0
      ? `${studentName} just passed the previous record of ${previousRecord} ${
          previousRecord === 1 ? 'day' : 'days'
        }. Keep the daily momentum going!`
      : `${studentName} logged a study session today. Come back tomorrow to build your consecutive streak!`;

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative overflow-hidden rounded-xl ss-card border border-amber-500/40 p-4 sm:p-5"
    >
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  {headline}
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 font-mono-tabular">
                  <Flame className="w-3.5 h-3.5" />
                  {newRecord}d Record
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {subtext}
              </p>
            </div>

            {/* Milestone vs Historical Best Progress Bar Visualization */}
            <div className="max-w-lg space-y-1.5 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Next Milestone: {activeStreak} / {nextMilestone} days ({milestonePct}%)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {previousRecord > 0
                    ? `Historical best: ${previousRecord}d (+${streakGain}d)`
                    : `First milestone: ${nextMilestone}d target`}
                </span>
              </div>

              <div
                className="relative w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-visible"
                role="progressbar"
                aria-valuenow={activeStreak}
                aria-valuemin={0}
                aria-valuemax={nextMilestone}
                aria-label={`Streak milestone progress: ${activeStreak} of ${nextMilestone} days compared to previous best of ${previousRecord} days`}
              >
                <div
                  className="h-full rounded-full transition-all duration-300 bg-amber-500"
                  style={{
                    width: `${milestonePct}%`,
                  }}
                />
                {previousRecord > 0 && previousRecord < nextMilestone && (
                  <span
                    aria-hidden="true"
                    title={`Previous historical best: ${previousRecord} days`}
                    className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-slate-900/75 dark:bg-white/85 rounded-full"
                    style={{ left: `${prevBestPct}%` }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss streak celebration"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
