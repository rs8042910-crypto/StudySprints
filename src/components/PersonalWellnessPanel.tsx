import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Droplets,
  Minus,
  Moon,
  Plus,
} from 'lucide-react';
import { DailyWellnessEntry, StudentProfile } from '../types/study';
import { addDaysISO, getShortDayLabel, getTodayISO } from '../utils/dateUtils';

interface PersonalWellnessPanelProps {
  profile: StudentProfile;
  logs: DailyWellnessEntry[];
  onUpsertDayLog: (entry: DailyWellnessEntry) => void;
  onEditTargets: () => void;
  defaultExpanded?: boolean;
}

const ACTIVITY_TYPES = [
  'Walk',
  'Stretching',
  'Yoga',
  'Workout',
  'Sports',
  'Cycling',
];

const SLEEP_QUICK_PRESETS = [6, 7, 8, 9];

interface RadialGaugeProps {
  percent: number;
  strokeColor: string;
  children: React.ReactNode;
}

const RadialGauge: React.FC<RadialGaugeProps> = ({
  percent,
  strokeColor,
  children,
}) => {
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          className="stroke-slate-200 dark:stroke-slate-800"
          strokeWidth="5"
        />
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
};

export const PersonalWellnessPanel: React.FC<PersonalWellnessPanelProps> = ({
  profile,
  logs,
  onUpsertDayLog,
  onEditTargets,
  defaultExpanded = false,
}) => {
  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [showWeeklyView, setShowWeeklyView] = useState<boolean>(defaultExpanded);

  const logsByDate = useMemo(() => {
    const map = new Map<string, DailyWellnessEntry>();
    for (const item of logs) {
      map.set(item.date, item);
    }
    return map;
  }, [logs]);

  const activeEntry: DailyWellnessEntry = logsByDate.get(selectedDate) ?? {
    date: selectedDate,
    sleepHours: 0,
    waterGlasses: 0,
    physicalMinutes: 0,
    physicalType: 'Walk',
    updatedAt: Date.now(),
  };

  const updateEntry = (patch: Partial<DailyWellnessEntry>) => {
    onUpsertDayLog({
      ...activeEntry,
      ...patch,
      date: selectedDate,
      updatedAt: Date.now(),
    });
  };

  const last7Dates = useMemo(() => {
    const list: string[] = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      list.push(addDaysISO(todayISO, offset));
    }
    return list;
  }, [todayISO]);

  const weeklyStats = useMemo(() => {
    let sleepSum = 0;
    let sleepDays = 0;
    let waterSum = 0;
    let physicalSum = 0;
    let targetsMet7d = 0;

    for (const d of last7Dates) {
      const entry = logsByDate.get(d);
      if (!entry) continue;
      if (entry.sleepHours > 0) {
        sleepSum += entry.sleepHours;
        sleepDays += 1;
      }
      waterSum += entry.waterGlasses;
      physicalSum += entry.physicalMinutes;
      if (entry.sleepHours >= profile.sleepTargetHours) targetsMet7d += 1;
      if (entry.waterGlasses >= profile.waterTargetGlasses) targetsMet7d += 1;
      if (entry.physicalMinutes >= profile.physicalTargetMinutes) targetsMet7d += 1;
    }

    return {
      avgSleep: sleepDays > 0 ? (sleepSum / sleepDays).toFixed(1) : '0.0',
      weeklyWaterGlasses: waterSum,
      weeklyPhysicalMins: physicalSum,
      targetsMet7d,
    };
  }, [last7Dates, logsByDate, profile]);

  const sleepPct = Math.min(
    100,
    Math.round(
      (activeEntry.sleepHours / Math.max(1, profile.sleepTargetHours)) * 100,
    ),
  );
  const waterPct = Math.min(
    100,
    Math.round(
      (activeEntry.waterGlasses / Math.max(1, profile.waterTargetGlasses)) * 100,
    ),
  );
  const physicalPct = Math.min(
    100,
    Math.round(
      (activeEntry.physicalMinutes /
        Math.max(1, profile.physicalTargetMinutes)) *
        100,
    ),
  );

  const targetsMetCount =
    (activeEntry.sleepHours >= profile.sleepTargetHours ? 1 : 0) +
    (activeEntry.waterGlasses >= profile.waterTargetGlasses ? 1 : 0) +
    (activeEntry.physicalMinutes >= profile.physicalTargetMinutes ? 1 : 0);

  const litersConsumed = (activeEntry.waterGlasses * 0.25).toFixed(2);
  const litersTarget = (profile.waterTargetGlasses * 0.25).toFixed(2);

  return (
    <section
      id="wellness-panel"
      aria-labelledby="wellness-heading"
      className="ss-card border rounded-xl overflow-hidden"
    >
      {/* Header Row */}
      <div className="px-5 py-4 border-b ss-divider flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h2
              id="wellness-heading"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              {profile.name}’s Daily Wellness
            </h2>
            <span className="text-xs text-slate-400" aria-hidden="true">
              ·
            </span>
            <span
              key={targetsMetCount}
              className={`text-xs font-semibold font-mono-tabular animate-value-bump ${
                targetsMetCount === 3
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : targetsMetCount >= 1
                    ? 'text-indigo-600 dark:text-indigo-300'
                    : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {targetsMetCount}/3 targets met
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            7d avg sleep {weeklyStats.avgSleep}h · {weeklyStats.weeklyPhysicalMins}m active ·{' '}
            {weeklyStats.targetsMet7d}/21 weekly targets hit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="date"
            aria-label="Select wellness date"
            max={todayISO}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="min-h-[36px] px-2.5 py-1 text-xs ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            onClick={() => setShowWeeklyView((v) => !v)}
            className="min-h-[36px] px-3 py-1 text-xs font-medium ss-surface-muted border rounded-lg text-slate-700 dark:text-slate-200 hover:opacity-85 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{showWeeklyView ? 'Hide 7-Day Grid' : '7-Day Check-In'}</span>
            {showWeeklyView ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onEditTargets}
            style={{ color: 'var(--ss-accent-text)' }}
            className="min-h-[36px] px-2.5 text-xs font-semibold hover:underline whitespace-nowrap"
          >
            Edit Targets
          </button>
        </div>
      </div>

      {/* 3 Hairline-Divided Metric Columns (Zero Nested Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x ss-divider">
        {/* 1. Sleep Duration */}
        <div className="p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Sleep Duration
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                <span
                  key={`${selectedDate}-sleep-${activeEntry.sleepHours}`}
                  className="animate-value-bump"
                >
                  {activeEntry.sleepHours}h
                </span>{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / {profile.sleepTargetHours}h
                </span>
              </p>
              <p className="text-[11px] font-mono-tabular text-indigo-600 dark:text-indigo-300">
                {activeEntry.sleepHours >= profile.sleepTargetHours
                  ? 'Goal reached · Restored'
                  : `${(profile.sleepTargetHours - activeEntry.sleepHours).toFixed(1)}h below goal`}
              </p>
            </div>

            <RadialGauge percent={sleepPct} strokeColor="#6366F1">
              <div className="flex flex-col items-center leading-none">
                <Moon className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-300 mb-0.5" />
                <span className="text-[10px] font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                  {sleepPct}%
                </span>
              </div>
            </RadialGauge>
          </div>

          <div className="pt-3 border-t ss-divider flex items-center justify-between gap-1.5">
            <button
              type="button"
              aria-label="Decrease sleep by 0.5 hours"
              onClick={() =>
                updateEntry({
                  sleepHours: Math.max(
                    0,
                    Math.round((activeEntry.sleepHours - 0.5) * 2) / 2,
                  ),
                })
              }
              className="min-h-[34px] px-2.5 rounded-lg ss-surface-muted border text-xs font-medium text-slate-700 dark:text-slate-200 hover:opacity-85 active:scale-95 transition-transform inline-flex items-center gap-1 shrink-0"
            >
              <Minus className="w-3 h-3" />
              0.5h
            </button>

            <div className="flex items-center justify-center gap-1 flex-wrap">
              {SLEEP_QUICK_PRESETS.map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => updateEntry({ sleepHours: hrs })}
                  className={`min-h-[30px] px-2 rounded-md text-[11px] font-mono-tabular transition-all active:scale-95 shrink-0 ${
                    activeEntry.sleepHours === hrs
                      ? 'text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                  style={
                    activeEntry.sleepHours === hrs
                      ? { backgroundColor: '#6366F1' }
                      : undefined
                  }
                >
                  {hrs}h
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-label="Increase sleep by 0.5 hours"
              onClick={() =>
                updateEntry({
                  sleepHours: Math.min(
                    16,
                    Math.round((activeEntry.sleepHours + 0.5) * 2) / 2,
                  ),
                })
              }
              className="min-h-[34px] px-2.5 rounded-lg ss-surface-muted border text-xs font-medium text-slate-700 dark:text-slate-200 hover:opacity-85 active:scale-95 transition-transform inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3 h-3" />
              0.5h
            </button>
          </div>
        </div>

        {/* 2. Water Intake */}
        <div className="p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Water Intake
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                <span
                  key={`${selectedDate}-water-${activeEntry.waterGlasses}`}
                  className="animate-value-bump"
                >
                  {activeEntry.waterGlasses}
                </span>{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / {profile.waterTargetGlasses} glasses
                </span>
              </p>
              <p className="text-[11px] font-mono-tabular text-cyan-600 dark:text-cyan-300">
                {litersConsumed}L / {litersTarget}L hydrated
              </p>
            </div>

            <RadialGauge percent={waterPct} strokeColor="#06B6D4">
              <div className="flex flex-col items-center leading-none">
                <Droplets className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-300 mb-0.5" />
                <span className="text-[10px] font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                  {waterPct}%
                </span>
              </div>
            </RadialGauge>
          </div>

          <div className="pt-3 border-t ss-divider flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Remove 1 glass of water"
              onClick={() =>
                updateEntry({
                  waterGlasses: Math.max(0, activeEntry.waterGlasses - 1),
                })
              }
              className="min-h-[34px] px-2.5 rounded-lg ss-surface-muted border text-xs font-medium text-slate-700 dark:text-slate-200 hover:opacity-85 active:scale-95 transition-transform inline-flex items-center gap-1 shrink-0"
            >
              <Minus className="w-3 h-3" />
              1
            </button>

            <div className="flex items-center gap-1" aria-label="Hydration cup tracker">
              {Array.from(
                { length: Math.min(10, Math.max(1, profile.waterTargetGlasses)) },
                (_, idx) => {
                  const filled = idx < activeEntry.waterGlasses;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Set water intake to ${idx + 1} glasses`}
                      onClick={() =>
                        updateEntry({
                          waterGlasses:
                            activeEntry.waterGlasses === idx + 1 ? idx : idx + 1,
                        })
                      }
                      className={`w-3.5 h-5 rounded-b-sm border transition-all active:scale-90 ${
                        filled
                          ? 'bg-cyan-500 border-cyan-400 scale-y-105'
                          : 'bg-transparent border-slate-400/50 dark:border-slate-600 hover:border-cyan-400'
                      }`}
                    />
                  );
                },
              )}
            </div>

            <button
              type="button"
              aria-label="Add 1 glass of water"
              onClick={() =>
                updateEntry({
                  waterGlasses: Math.min(20, activeEntry.waterGlasses + 1),
                })
              }
              className="min-h-[34px] px-2.5 rounded-lg ss-surface-muted border text-xs font-medium text-slate-700 dark:text-slate-200 hover:opacity-85 active:scale-95 transition-transform inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3 h-3" />
              1 glass
            </button>
          </div>
        </div>

        {/* 3. Physical Activity */}
        <div className="p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Physical Activity
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                <span
                  key={`${selectedDate}-move-${activeEntry.physicalMinutes}`}
                  className="animate-value-bump"
                >
                  {activeEntry.physicalMinutes}m
                </span>{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / {profile.physicalTargetMinutes}m
                </span>
              </p>
              <p className="text-[11px] font-mono-tabular text-emerald-600 dark:text-emerald-300">
                Mode: {activeEntry.physicalType || 'Walk'}
                {activeEntry.physicalMinutes >= profile.physicalTargetMinutes
                  ? ' · Goal met'
                  : ''}
              </p>
            </div>

            <RadialGauge percent={physicalPct} strokeColor="#10B981">
              <div className="flex flex-col items-center leading-none">
                <Activity className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-300 mb-0.5" />
                <span className="text-[10px] font-mono-tabular font-semibold text-slate-700 dark:text-slate-200">
                  {physicalPct}%
                </span>
              </div>
            </RadialGauge>
          </div>

          <div className="pt-3 border-t ss-divider flex items-center justify-between gap-1.5">
            <select
              aria-label="Physical activity type"
              value={activeEntry.physicalType || 'Walk'}
              onChange={(e) => updateEntry({ physicalType: e.target.value })}
              className="min-h-[34px] px-2 py-1 text-xs ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {ACTIVITY_TYPES.map((type) => (
                <option
                  key={type}
                  value={type}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {type}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Subtract 10 minutes physical activity"
                onClick={() =>
                  updateEntry({
                    physicalMinutes: Math.max(0, activeEntry.physicalMinutes - 10),
                  })
                }
                className="min-h-[34px] px-2 rounded-lg ss-surface-muted border text-xs font-mono-tabular text-slate-700 dark:text-slate-200 hover:opacity-85 active:scale-95 transition-transform"
              >
                -10m
              </button>
              <button
                type="button"
                onClick={() =>
                  updateEntry({
                    physicalMinutes: Math.min(
                      300,
                      activeEntry.physicalMinutes + 15,
                    ),
                  })
                }
                className="min-h-[34px] px-2.5 rounded-lg ss-surface-muted border text-xs font-semibold font-mono-tabular text-slate-800 dark:text-slate-100 hover:opacity-85 active:scale-95 transition-transform"
              >
                +15m
              </button>
              <button
                type="button"
                onClick={() =>
                  updateEntry({
                    physicalMinutes: Math.min(
                      300,
                      activeEntry.physicalMinutes + 30,
                    ),
                  })
                }
                className="min-h-[34px] px-2.5 rounded-lg ss-surface-muted border text-xs font-semibold font-mono-tabular text-slate-800 dark:text-slate-100 hover:opacity-85 active:scale-95 transition-transform"
              >
                +30m
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable 7-Day Wellness Matrix */}
      {showWeeklyView && (
        <div className="border-t ss-divider p-5 space-y-3 animate-data-enter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Last 7 Days Check-In (click any day to inspect or update)
            </span>
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              Weekly totals: {weeklyStats.weeklyWaterGlasses} glasses ·{' '}
              {weeklyStats.weeklyPhysicalMins}m active · Avg {weeklyStats.avgSleep}h sleep
            </span>
          </div>

          <div className="grid grid-cols-7 divide-x ss-divider border ss-divider rounded-lg overflow-hidden">
            {last7Dates.map((d) => {
              const entry = logsByDate.get(d);
              const isSelected = d === selectedDate;
              const dayLabel = d === todayISO ? 'Today' : getShortDayLabel(d);
              const sleepRatio = Math.min(
                100,
                Math.round(
                  ((entry?.sleepHours ?? 0) /
                    Math.max(1, profile.sleepTargetHours)) *
                    100,
                ),
              );
              const waterRatio = Math.min(
                100,
                Math.round(
                  ((entry?.waterGlasses ?? 0) /
                    Math.max(1, profile.waterTargetGlasses)) *
                    100,
                ),
              );
              const moveRatio = Math.min(
                100,
                Math.round(
                  ((entry?.physicalMinutes ?? 0) /
                    Math.max(1, profile.physicalTargetMinutes)) *
                    100,
                ),
              );

              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`p-2.5 text-center transition-colors ${
                    isSelected
                      ? 'ss-surface-muted'
                      : 'hover:bg-slate-50/70 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div
                    className="text-[11px] font-semibold truncate"
                    style={
                      isSelected ? { color: 'var(--ss-accent-text)' } : undefined
                    }
                  >
                    {dayLabel}
                  </div>

                  <div className="mt-2 h-8 flex items-end justify-center gap-1">
                    <div
                      title={`Sleep: ${entry?.sleepHours ?? 0}h`}
                      className="w-1.5 rounded-t-xs bg-indigo-500/85"
                      style={{ height: `${Math.max(12, sleepRatio)}%` }}
                    />
                    <div
                      title={`Water: ${entry?.waterGlasses ?? 0} glasses`}
                      className="w-1.5 rounded-t-xs bg-cyan-500/90"
                      style={{ height: `${Math.max(12, waterRatio)}%` }}
                    />
                    <div
                      title={`Activity: ${entry?.physicalMinutes ?? 0}m`}
                      className="w-1.5 rounded-t-xs bg-emerald-500/85"
                      style={{ height: `${Math.max(12, moveRatio)}%` }}
                    />
                  </div>

                  <div className="mt-1.5 text-[10px] font-mono-tabular text-slate-600 dark:text-slate-300 leading-tight">
                    <div>{entry ? `${entry.sleepHours}h` : '—'}</div>
                    <div>{entry ? `${entry.waterGlasses}gl` : '—'}</div>
                    <div>{entry ? `${entry.physicalMinutes}m` : '—'}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
