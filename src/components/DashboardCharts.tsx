import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Pencil,
  Plus,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { DatedStudyGoal, StudyDashboardStats } from '../types/study';
import {
  addDaysISO,
  formatCurrency,
  formatDisplayDate,
  formatHoursUnit,
  formatMinutesToDuration,
  parseISODate,
} from '../utils/dateUtils';
import { SUGGESTED_SUBJECTS } from '../utils/storage';

interface DashboardChartsProps {
  stats: StudyDashboardStats;
  bestStreakDays: number;
  dailyTargetMinutes: number;
  currency?: string;
  goalUpdatePulse?: number;
  onUpdateGoal: (newGoalHours: number) => void;
  onUpdateDatedGoal: (goal: DatedStudyGoal) => void;
  onQuickLogSubject: (subject?: string) => void;
  goalEditorOpen: boolean;
  onToggleGoalEditor: (open: boolean) => void;
}

const CHART_PALETTE = [
  '#4F46E5',
  '#059669',
  '#D97706',
  '#E11D48',
  '#0284C7',
  '#7C3AED',
];

function formatShortDate(dateISO: string): string {
  const parsed = parseISODate(dateISO);
  if (!parsed) return dateISO;
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Generates a smooth monotone cubic Bezier SVG path through ordered XY points
 * without overshooting peaks or dipping below baseline.
 */
function buildMonotonePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  const n = points.length;
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const dx = points[i + 1].x - points[i].x || 1;
    slopes.push((points[i + 1].y - points[i].y) / dx);
  }

  const tangents: number[] = [slopes[0]];
  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents.push(0);
    } else {
      tangents.push((slopes[i - 1] + slopes[i]) / 2);
    }
  }
  tangents.push(slopes[n - 2]);

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const dx = (p1.x - p0.x) / 3;
    const cp1x = p0.x + dx;
    const cp1y = p0.y + tangents[i] * dx;
    const cp2x = p1.x - dx;
    const cp2y = p1.y - tangents[i + 1] * dx;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export const DashboardCharts: React.FC<DashboardChartsProps> = ({
  stats,
  bestStreakDays,
  dailyTargetMinutes,
  currency = '₹',
  goalUpdatePulse = 0,
  onUpdateGoal,
  onUpdateDatedGoal,
  onQuickLogSubject,
  goalEditorOpen,
  onToggleGoalEditor,
}) => {
  const [chartScope, setChartScope] = useState<'week' | 'all'>('week');
  const [mixMode, setMixMode] = useState<'time' | 'spend'>('time');
  const [primaryChartTab, setPrimaryChartTab] = useState<
    'trajectory' | 'bars' | 'subjects'
  >('trajectory');
  const [activityWindow, setActivityWindow] = useState<'7d' | '14d'>('7d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [hoveredSubject, setHoveredSubject] = useState<string | null>(null);
  const [hoveredSpendCat, setHoveredSpendCat] = useState<string | null>(null);
  const [showAllSubjects, setShowAllSubjects] = useState(false);

  const dg = stats.datedGoalProgress;

  // Goal Editor draft state
  const [titleDraft, setTitleDraft] = useState(dg.goal.title);
  const [subjectDraft, setSubjectDraft] = useState(dg.goal.subject);
  const [targetHoursDraft, setTargetHoursDraft] = useState(
    String(dg.goal.targetHours),
  );
  const [startDateDraft, setStartDateDraft] = useState(dg.goal.startDate);
  const [deadlineDraft, setDeadlineDraft] = useState(dg.goal.deadlineDate);
  const [weeklyGoalDraft, setWeeklyGoalDraft] = useState(
    String(stats.weeklyGoalHours),
  );
  const [goalError, setGoalError] = useState('');
  const [goalShakeKey, setGoalShakeKey] = useState(0);

  const openEditor = () => {
    setTitleDraft(dg.goal.title);
    setSubjectDraft(dg.goal.subject);
    setTargetHoursDraft(String(dg.goal.targetHours));
    setStartDateDraft(dg.goal.startDate);
    setDeadlineDraft(dg.goal.deadlineDate);
    setWeeklyGoalDraft(String(stats.weeklyGoalHours));
    setGoalError('');
    setGoalShakeKey(0);
    onToggleGoalEditor(true);
  };

  const applyPreset = (
    label: string,
    daysSpan: number,
    hours: number,
    weekly: number,
  ) => {
    const start = addDaysISO(
      stats.todayISO,
      -Math.min(6, Math.floor(daysSpan / 3)),
    );
    const deadline = addDaysISO(start, daysSpan - 1);
    setTitleDraft(label);
    setTargetHoursDraft(String(hours));
    setStartDateDraft(start);
    setDeadlineDraft(deadline);
    setWeeklyGoalDraft(String(weekly));
    setGoalError('');
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleDraft.trim();
    if (!cleanTitle) {
      setGoalError('Enter a clear goal title.');
      setGoalShakeKey((k) => k + 1);
      return;
    }
    const targetNum = Number(targetHoursDraft.trim());
    if (!Number.isFinite(targetNum) || targetNum < 1 || targetNum > 500) {
      setGoalError('Dated target hours must be between 1 and 500.');
      setGoalShakeKey((k) => k + 1);
      return;
    }
    const weeklyNum = Number(weeklyGoalDraft.trim());
    if (!Number.isFinite(weeklyNum) || weeklyNum < 0.5 || weeklyNum > 168) {
      setGoalError('Weekly target hours must be between 0.5 and 168.');
      setGoalShakeKey((k) => k + 1);
      return;
    }
    if (!parseISODate(startDateDraft) || !parseISODate(deadlineDraft)) {
      setGoalError('Enter valid start and deadline dates (YYYY-MM-DD).');
      setGoalShakeKey((k) => k + 1);
      return;
    }
    if (deadlineDraft < startDateDraft) {
      setGoalError('Deadline date must be on or after the start date.');
      setGoalShakeKey((k) => k + 1);
      return;
    }

    onUpdateDatedGoal({
      id: dg.goal.id,
      title: cleanTitle,
      subject: subjectDraft.trim() || 'All Subjects',
      targetHours: Math.round(targetNum * 10) / 10,
      startDate: startDateDraft,
      deadlineDate: deadlineDraft,
      updatedAt: Date.now(),
    });
    onUpdateGoal(Math.round(weeklyNum * 10) / 10);
    onToggleGoalEditor(false);
    setGoalError('');
  };

  const availableGoalSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of stats.subjectBreakdown) {
      map.set(s.subject.toLowerCase(), s.subject);
    }
    for (const s of SUGGESTED_SUBJECTS) {
      if (!map.has(s.toLowerCase())) map.set(s.toLowerCase(), s);
    }
    return ['All Subjects', ...Array.from(map.values())];
  }, [stats.subjectBreakdown]);

  const subjectRows = [...stats.subjectBreakdown]
    .map((s) => ({
      ...s,
      displayMinutes: chartScope === 'week' ? s.last7Minutes : s.totalMinutes,
      displaySpent: chartScope === 'week' ? s.last7MoneySpent : s.totalMoneySpent,
    }))
    .filter((s) =>
      chartScope === 'week' ? s.last7Minutes > 0 : s.totalMinutes > 0,
    )
    .sort((a, b) => b.displayMinutes - a.displayMinutes);

  const totalScopeMinutes = subjectRows.reduce(
    (acc, s) => acc + s.displayMinutes,
    0,
  );

  const dailyBenchmarkMinutes =
    dg.requiredDailyMinutes > 0 && !dg.isOverdue
      ? dg.requiredDailyMinutes
      : dailyTargetMinutes;

  // Mini KPI 1 sparkline (SVG curve across 7 days)
  const sparkW = 84;
  const sparkH = 28;
  const sparkMax = Math.max(...stats.dailyActivity.map((d) => d.minutes), 30);
  const sparkCoords = stats.dailyActivity.map((d, i) => ({
    x:
      stats.dailyActivity.length <= 1
        ? sparkW / 2
        : 3 + (i / (stats.dailyActivity.length - 1)) * (sparkW - 6),
    y: 4 + (1 - d.minutes / sparkMax) * (sparkH - 8),
  }));
  const sparkLinePath = buildMonotonePath(sparkCoords);
  const sparkAreaPath =
    sparkCoords.length > 0
      ? `${sparkLinePath} L ${sparkCoords[sparkCoords.length - 1].x.toFixed(1)} ${sparkH} L ${sparkCoords[0].x.toFixed(1)} ${sparkH} Z`
      : '';

  // Donut Ring Geometry (152px SVG with subtle gaps)
  const donutRadius = 54;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let accumulatedFraction = 0;
  const gapPx = subjectRows.length > 1 ? 2.5 : 0;
  const donutSegments = subjectRows.map((row, idx) => {
    const fraction =
      totalScopeMinutes > 0 ? row.displayMinutes / totalScopeMinutes : 0;
    const rawDash = fraction * donutCircumference;
    const dashLength = Math.max(0, rawDash - gapPx);
    const dashOffset = -accumulatedFraction * donutCircumference;
    accumulatedFraction += fraction;
    return {
      subject: row.subject,
      minutes: row.displayMinutes,
      spent: row.displaySpent,
      confidence: row.avgConfidence,
      percent: Math.round(fraction * 100),
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
      dashArray: `${dashLength} ${donutCircumference - dashLength}`,
      dashOffset,
    };
  });

  const activeTimeSegment =
    hoveredSubject !== null
      ? donutSegments.find((s) => s.subject === hoveredSubject) ?? null
      : null;

  const spendCategories = stats.spendByCategory;
  const totalSpendSum = spendCategories.reduce((acc, c) => acc + c.amount, 0);
  let spendAcc = 0;
  const spendGapPx = spendCategories.length > 1 ? 2.5 : 0;
  const spendSegments = spendCategories.map((cat, idx) => {
    const fraction = totalSpendSum > 0 ? cat.amount / totalSpendSum : 0;
    const rawDash = fraction * donutCircumference;
    const dashLength = Math.max(0, rawDash - spendGapPx);
    const dashOffset = -spendAcc * donutCircumference;
    spendAcc += fraction;
    return {
      category: cat.category,
      amount: cat.amount,
      sessionCount: cat.sessionCount,
      percent: Math.round(fraction * 100),
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
      dashArray: `${dashLength} ${donutCircumference - dashLength}`,
      dashOffset,
    };
  });

  const activeSpendSegment =
    hoveredSpendCat !== null
      ? spendSegments.find((s) => s.category === hoveredSpendCat) ?? null
      : null;

  const paceMeta: Record<
    typeof dg.paceStatus,
    { label: string; colorClass: string }
  > = {
    completed: {
      label: 'Goal Completed',
      colorClass: 'text-emerald-600 dark:text-emerald-400',
    },
    ahead: {
      label: 'Ahead of Schedule',
      colorClass: 'text-emerald-600 dark:text-emerald-400',
    },
    'on-track': {
      label: 'On Track',
      colorClass: 'text-indigo-600 dark:text-indigo-300',
    },
    behind: {
      label: 'Behind Schedule',
      colorClass: 'text-amber-600 dark:text-amber-400',
    },
    overdue: {
      label: 'Past Deadline',
      colorClass: 'text-rose-600 dark:text-rose-400',
    },
  };

  // ============================================================================
  // PRIMARY CHART 1: TRAJECTORY CURVE GEOMETRY
  // ============================================================================
  const chartW = 640;
  const chartH = 250;
  const padL = 42;
  const padR = 18;
  const padT = 22;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const series = dg.dailySeries;
  const maxChartHours = Math.max(
    dg.goal.targetHours * 1.05,
    ...series.map((p) => p.actualCumulativeHours),
    1,
  );

  const getX = (idx: number) => {
    if (series.length <= 1) return padL + plotW / 2;
    return padL + (idx / (series.length - 1)) * plotW;
  };
  const getY = (hrs: number) => {
    const ratio = Math.max(0, Math.min(1, hrs / maxChartHours));
    return padT + plotH - ratio * plotH;
  };

  const idealPoints = series.map((pt, i) => ({
    x: getX(i),
    y: getY(pt.idealCumulativeHours),
  }));
  const idealPath = buildMonotonePath(idealPoints);

  const actualIndexed = series
    .map((pt, idx) => ({ pt, idx }))
    .filter(({ pt }) => pt.dateISO <= stats.todayISO);

  const actualPoints = actualIndexed.map(({ pt, idx }) => ({
    x: getX(idx),
    y: getY(pt.actualCumulativeHours),
  }));
  const actualPath = buildMonotonePath(actualPoints);
  const actualAreaPath =
    actualPoints.length > 0
      ? `${actualPath} L ${actualPoints[actualPoints.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${actualPoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  // Projected trajectory from Today to Deadline based on current 7-day average
  const todaySeriesIdx = series.findIndex((p) => p.dateISO === stats.todayISO);
  const projectedPath = useMemo(() => {
    if (
      dg.isCompleted ||
      dg.currentDailyAvgMinutes <= 0 ||
      todaySeriesIdx === -1 ||
      todaySeriesIdx >= series.length - 1
    ) {
      return '';
    }
    const todayPt = series[todaySeriesIdx];
    const lastPt = series[series.length - 1];
    const remainingDaysInWindow = Math.max(
      0,
      Math.round(
        (Date.parse(lastPt.dateISO) - Date.parse(todayPt.dateISO)) / 86400000,
      ),
    );
    const projectedEndHours = Math.min(
      maxChartHours,
      todayPt.actualCumulativeHours +
        (dg.currentDailyAvgMinutes / 60) * remainingDaysInWindow,
    );
    return `M ${getX(todaySeriesIdx).toFixed(1)} ${getY(todayPt.actualCumulativeHours).toFixed(1)} L ${getX(series.length - 1).toFixed(1)} ${getY(projectedEndHours).toFixed(1)}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dg, todaySeriesIdx, series, maxChartHours]);

  // Evenly pick 5-6 X-axis ticks on trajectory chart
  const xLabelIndices = useMemo(() => {
    if (series.length <= 6) return new Set(series.map((_, i) => i));
    const set = new Set<number>([0, series.length - 1]);
    if (todaySeriesIdx !== -1) set.add(todaySeriesIdx);
    const step = (series.length - 1) / 4;
    for (let k = 1; k < 4; k += 1) {
      const candidate = Math.round(k * step);
      if (todaySeriesIdx === -1 || Math.abs(candidate - todaySeriesIdx) > 1) {
        set.add(candidate);
      }
    }
    return set;
  }, [series, todaySeriesIdx]);

  const activeHoverPoint =
    hoveredIdx !== null && series[hoveredIdx]
      ? { point: series[hoveredIdx], idx: hoveredIdx }
      : null;

  // ============================================================================
  // PRIMARY CHART 2: DAILY ACTIVITY BAR + ROLLING AVG SVG GEOMETRY
  // ============================================================================
  const activitySeries =
    activityWindow === '14d' ? stats.dailyActivity14 : stats.dailyActivity;
  const maxBarMinutes = Math.max(
    ...activitySeries.map((d) => d.minutes),
    dailyBenchmarkMinutes * 1.15,
    60,
  );
  const barStepW = plotW / Math.max(1, activitySeries.length);
  const barWidth = Math.min(34, Math.max(12, barStepW * 0.52));

  const getBarCenterX = (idx: number) => padL + barStepW * idx + barStepW / 2;
  const getBarY = (mins: number) => {
    const ratio = Math.max(0, Math.min(1, mins / maxBarMinutes));
    return padT + plotH - ratio * plotH;
  };

  // 3-day trailing average line across the active bars
  const rollingAvgCoords = activitySeries.map((_, idx) => {
    const slice = activitySeries.slice(Math.max(0, idx - 2), idx + 1);
    const avg =
      slice.reduce((acc, item) => acc + item.minutes, 0) / slice.length;
    return {
      x: getBarCenterX(idx),
      y: getBarY(avg),
    };
  });
  const rollingAvgPath = buildMonotonePath(rollingAvgCoords);

  const activeBarPoint =
    hoveredBarIdx !== null && activitySeries[hoveredBarIdx]
      ? { day: activitySeries[hoveredBarIdx], idx: hoveredBarIdx }
      : null;

  // ============================================================================
  // SUBJECT MATRIX BAR GRAPH (TOP 7 SUBJECTS)
  // ============================================================================
  const matrixSubjects = useMemo(
    () =>
      [...stats.subjectBreakdown]
        .sort((a, b) => b.totalMinutes - a.totalMinutes)
        .slice(0, 7),
    [stats.subjectBreakdown],
  );
  const maxSubjectMinutes = Math.max(
    ...matrixSubjects.map((s) => s.totalMinutes),
    60,
  );

  const ledgerRows = showAllSubjects
    ? stats.subjectBreakdown
    : stats.subjectBreakdown.slice(0, 6);

  return (
    <section aria-labelledby="dashboard-overview-heading" className="space-y-5">
      {/* Unified 4-Column Architectural KPI Strip */}
      <div className="ss-card border rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x ss-divider">
        {/* KPI 1: 7-Day Volume + Smooth SVG Area Sparkline */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              7-Day Study Volume
            </span>
            {stats.weekOverWeekDeltaPercent !== null && (
              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-mono-tabular font-semibold ${
                  stats.weekOverWeekDeltaPercent >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {stats.weekOverWeekDeltaPercent >= 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {stats.weekOverWeekDeltaPercent >= 0 ? '+' : ''}
                {stats.weekOverWeekDeltaPercent}%
              </span>
            )}
          </div>

          <div className="flex items-end justify-between gap-3">
            <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white font-mono-tabular leading-none tracking-tight">
              <span key={stats.last7Hours} className="animate-value-bump">
                {stats.last7Hours.toFixed(1)}h
              </span>
            </p>
            <svg
              width={sparkW}
              height={sparkH}
              viewBox={`0 0 ${sparkW} ${sparkH}`}
              className="overflow-visible shrink-0"
              aria-label="7-day study trend sparkline"
            >
              <defs>
                <linearGradient id="kpiSparkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--ss-accent)"
                    stopOpacity="0.28"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--ss-accent)"
                    stopOpacity="0.02"
                  />
                </linearGradient>
              </defs>
              {sparkAreaPath && (
                <path d={sparkAreaPath} fill="url(#kpiSparkGrad)" />
              )}
              {sparkLinePath && (
                <path
                  d={sparkLinePath}
                  fill="none"
                  stroke="var(--ss-accent)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
              {sparkCoords.length > 0 && (
                <circle
                  cx={sparkCoords[sparkCoords.length - 1].x}
                  cy={sparkCoords[sparkCoords.length - 1].y}
                  r="2.5"
                  fill="var(--ss-accent)"
                  stroke="var(--ss-card)"
                  strokeWidth="1.2"
                />
              )}
            </svg>
          </div>

          <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
            All-time {stats.allTimeHours.toFixed(1)}h ·{' '}
            {formatCurrency(stats.totalMoneySpent, currency)} spent
          </p>
        </div>

        {/* KPI 2: Dated Goal Pace */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {dg.goal.title}
            </span>
            <button
              type="button"
              onClick={openEditor}
              style={{ color: 'var(--ss-accent-text)' }}
              className="text-[11px] font-semibold hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <Pencil className="w-3 h-3" />
              Edit
            </button>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white font-mono-tabular leading-none tracking-tight">
              <span
                key={`${dg.progressPercent}-${goalUpdatePulse}`}
                className="animate-value-bump"
              >
                {dg.progressPercent}%
              </span>
            </p>
            <span
              key={`${dg.loggedHours}-${dg.goal.targetHours}-${goalUpdatePulse}`}
              className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 animate-value-bump"
            >
              {dg.loggedHours.toFixed(1)} / {dg.goal.targetHours}h
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="relative w-full h-1.5 bg-slate-900/10 dark:bg-white/10 rounded-full">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${dg.progressPercent}%`,
                  backgroundColor:
                    dg.progressPercent >= 100
                      ? '#10B981'
                      : dg.paceStatus === 'behind' || dg.paceStatus === 'overdue'
                        ? '#F59E0B'
                        : 'var(--ss-accent)',
                }}
              />
              {dg.expectedPercent > 0 && dg.expectedPercent < 100 && (
                <div
                  title={`Expected today: ${dg.expectedPercent}%`}
                  className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-slate-900 dark:bg-white"
                  style={{ left: `${dg.expectedPercent}%` }}
                />
              )}
            </div>
            <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {dg.isCompleted
                ? 'Target reached'
                : dg.isOverdue
                  ? `${formatHoursUnit(dg.remainingHours)} overdue`
                  : `${dg.requiredDailyMinutes}m/day needed · ${dg.daysRemaining}d left`}
            </p>
          </div>
        </div>

        {/* KPI 3: Weakest Subject & Confidence Meter */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Priority Focus
            </span>
            {stats.weakestSubject && (
              <button
                type="button"
                onClick={() => onQuickLogSubject(stats.weakestSubject!.subject)}
                style={{ color: 'var(--ss-accent-text)' }}
                className="text-[11px] font-semibold hover:underline inline-flex items-center gap-0.5 shrink-0"
              >
                <Plus className="w-3 h-3" />
                Log
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white truncate leading-none tracking-tight">
              {stats.weakestSubject ? stats.weakestSubject.subject : '—'}
            </p>
            {stats.weakestSubject && (
              <div
                className="flex items-center gap-1 shrink-0"
                title={`Confidence: ${stats.weakestSubject.avgConfidence.toFixed(1)}/5`}
              >
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <span
                    key={lvl}
                    className="w-2 h-2.5 rounded-xs"
                    style={{
                      backgroundColor:
                        lvl <= Math.round(stats.weakestSubject!.avgConfidence)
                          ? stats.weakestSubject!.avgConfidence <= 2.5
                            ? '#D97706'
                            : 'var(--ss-accent)'
                          : 'var(--ss-border)',
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <p className="text-[11px] font-mono-tabular text-amber-700 dark:text-amber-400">
            {stats.weakestSubject
              ? `${stats.weakestSubject.avgConfidence.toFixed(1)}/5 confidence · ${stats.weakestSubject.daysSinceLastStudied}d ago`
              : 'Log a session to diagnose'}
          </p>
        </div>

        {/* KPI 4: Consistency Streak + 7-Day Activity Strip */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Study Streak
            </span>
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              Best: {bestStreakDays}d
            </span>
          </div>

          <div className="flex items-end justify-between gap-2">
            <p className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white font-mono-tabular leading-none tracking-tight">
              <span key={stats.streakDays} className="animate-value-bump">
                {stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}
              </span>
            </p>
            <div
              className="flex items-center gap-1"
              aria-label="Last 7 days consistency"
            >
              {stats.dailyActivity.map((d) => (
                <span
                  key={d.dateISO}
                  title={`${d.dayShort} (${d.dateISO}): ${d.minutes}m`}
                  className="w-3.5 h-3.5 rounded-xs border flex items-center justify-center text-[8px] font-mono-tabular font-bold"
                  style={{
                    backgroundColor:
                      d.minutes > 0 ? 'var(--ss-accent)' : 'transparent',
                    borderColor:
                      d.minutes > 0 ? 'var(--ss-accent)' : 'var(--ss-border)',
                    color: d.minutes > 0 ? '#FFFFFF' : 'transparent',
                  }}
                >
                  {d.dayShort.slice(0, 1)}
                </span>
              ))}
            </div>
          </div>

          <p className="text-[11px] font-mono-tabular text-emerald-700 dark:text-emerald-400">
            {stats.todayStudied
              ? 'Logged today · Streak active'
              : stats.streakDays > 0
                ? 'Log today to extend streak'
                : 'Start a streak today'}
          </p>
        </div>
      </div>

      {/* Dated Study Goal & Trajectory Command Card */}
      <div
        id="dated-goal-section"
        className="ss-card border rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2
                id="dashboard-overview-heading"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {dg.goal.title}
              </h2>
              <span className="text-xs text-slate-400" aria-hidden="true">
                ·
              </span>
              <span
                className={`text-xs font-semibold ${paceMeta[dg.paceStatus].colorClass}`}
              >
                {paceMeta[dg.paceStatus].label}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              Scope: {dg.goal.subject} · {formatShortDate(dg.goal.startDate)} →{' '}
              {formatShortDate(dg.goal.deadlineDate)} ({dg.totalDays}d window ·{' '}
              {dg.isOverdue ? 'deadline passed' : `${dg.daysRemaining}d left`})
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              goalEditorOpen ? onToggleGoalEditor(false) : openEditor()
            }
            className="min-h-[34px] px-3 py-1.5 rounded-lg ss-surface-muted border text-xs font-medium text-slate-700 dark:text-slate-200 hover:opacity-85 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {goalEditorOpen ? (
              <>
                <X className="w-3.5 h-3.5" />
                Close Editor
              </>
            ) : (
              <>
                <Calendar className="w-3.5 h-3.5" />
                Customize Goal &amp; Deadline
              </>
            )}
          </button>
        </div>

        {/* Inline Goal & Deadline Editor */}
        {goalEditorOpen && (
          <form
            key={goalShakeKey}
            onSubmit={handleSaveGoals}
            className={`pt-4 border-t ss-divider space-y-4 ${
              goalShakeKey > 0 ? 'animate-shake' : 'animate-data-enter'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Configure Dated Milestone &amp; Weekly Study Target
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
                  Presets:
                </span>
                <button
                  type="button"
                  onClick={() => applyPreset('7-Day Focus Sprint', 7, 10, 10)}
                  className="px-2.5 py-1 text-[11px] font-medium ss-surface-muted border rounded-md text-slate-700 dark:text-slate-200 hover:opacity-85"
                >
                  7d · 10h
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('2-Week Exam Push', 14, 21, 12)}
                  className="px-2.5 py-1 text-[11px] font-medium ss-surface-muted border rounded-md text-slate-700 dark:text-slate-200 hover:opacity-85"
                >
                  14d · 21h
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('30-Day Deep Mastery', 30, 45, 14)}
                  className="px-2.5 py-1 text-[11px] font-medium ss-surface-muted border rounded-md text-slate-700 dark:text-slate-200 hover:opacity-85"
                >
                  30d · 45h
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={titleDraft}
                  onChange={(e) => {
                    setTitleDraft(e.target.value);
                    setGoalError('');
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Subject Scope
                </label>
                <select
                  value={subjectDraft}
                  onChange={(e) => setSubjectDraft(e.target.value)}
                  className="w-full min-h-[38px] px-2.5 py-1.5 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {availableGoalSubjects.map((subj) => (
                    <option
                      key={subj}
                      value={subj}
                      className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {subj}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Target Hours
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="500"
                  value={targetHoursDraft}
                  onChange={(e) => {
                    setTargetHoursDraft(e.target.value);
                    setGoalError('');
                  }}
                  className="w-full min-h-[38px] px-3 py-1.5 text-sm ss-surface-muted border rounded-lg font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDateDraft}
                  onChange={(e) => {
                    setStartDateDraft(e.target.value);
                    setGoalError('');
                  }}
                  className="w-full min-h-[38px] px-2.5 py-1.5 text-xs ss-surface-muted border rounded-lg font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Deadline Date
                </label>
                <input
                  type="date"
                  value={deadlineDraft}
                  onChange={(e) => {
                    setDeadlineDraft(e.target.value);
                    setGoalError('');
                  }}
                  className="w-full min-h-[38px] px-2.5 py-1.5 text-xs ss-surface-muted border rounded-lg font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Weekly Rolling Target (hrs):
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="168"
                  value={weeklyGoalDraft}
                  onChange={(e) => {
                    setWeeklyGoalDraft(e.target.value);
                    setGoalError('');
                  }}
                  className="w-20 min-h-[34px] px-2.5 py-1 text-sm ss-surface-muted border rounded-lg font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2">
                {goalError && (
                  <span className="text-xs text-rose-500 font-medium">
                    {goalError}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onToggleGoalEditor(false)}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-medium ss-surface-muted border rounded-lg text-slate-700 dark:text-slate-200 hover:opacity-85"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: 'var(--ss-accent)' }}
                  className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Goals
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 6-Metric Key Totals Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3 border-t ss-divider">
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Logged / Target
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              <span
                key={`${dg.loggedHours}-${dg.goal.targetHours}-${goalUpdatePulse}`}
                className="animate-value-bump"
              >
                {dg.loggedHours.toFixed(1)} / {dg.goal.targetHours} hrs
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Remaining
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              {formatHoursUnit(dg.remainingHours)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Required Pace
            </p>
            <p
              className="text-sm font-bold font-mono-tabular mt-0.5"
              style={{ color: 'var(--ss-accent-text)' }}
            >
              {dg.isCompleted
                ? '0m/day'
                : `${formatMinutesToDuration(dg.requiredDailyMinutes)}/day`}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Current 7d Avg
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              {formatMinutesToDuration(dg.currentDailyAvgMinutes)}/day
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Projected Finish
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              {dg.isCompleted
                ? 'Completed'
                : dg.projectedCompletionDate
                  ? formatShortDate(dg.projectedCompletionDate)
                  : 'Needs activity'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Study Spend (7d / Total)
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular mt-0.5">
              <span key={stats.totalMoneySpent} className="animate-value-bump">
                {formatCurrency(stats.last7MoneySpent, currency)} /{' '}
                {formatCurrency(stats.totalMoneySpent, currency)}
              </span>
            </p>
          </div>
        </div>

        {/* Dual-Indicator Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono-tabular">
            <span className="text-slate-600 dark:text-slate-300">
              Actual progress:{' '}
              <strong className="text-slate-900 dark:text-white">
                {dg.progressPercent}%
              </strong>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Expected pace today: {dg.expectedPercent}%
            </span>
          </div>

          <div
            className="relative w-full h-2.5 bg-slate-900/10 dark:bg-white/10 rounded-full"
            role="progressbar"
            aria-valuenow={dg.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Dated study goal progress"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${dg.progressPercent}%`,
                backgroundColor:
                  dg.progressPercent >= 100
                    ? '#10B981'
                    : dg.paceStatus === 'behind' || dg.paceStatus === 'overdue'
                      ? '#F59E0B'
                      : 'var(--ss-accent)',
              }}
            />
            {dg.expectedPercent > 0 && dg.expectedPercent < 100 && (
              <div
                title={`Expected pace by today: ${dg.expectedPercent}%`}
                className="absolute -top-1 -bottom-1 w-0.5 bg-slate-900 dark:bg-white"
                style={{ left: `${dg.expectedPercent}%` }}
              />
            )}
          </div>
        </div>

        {/* Rolling 7-Day Weekly Bar */}
        <div className="pt-3 border-t ss-divider flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
            Weekly Rolling Target ({stats.weekStartISO} to {stats.todayISO}):{' '}
            <strong className="font-mono-tabular text-slate-900 dark:text-white">
              {stats.last7Hours.toFixed(1)} / {stats.weeklyGoalHours} hrs
            </strong>{' '}
            <span className="text-slate-500 dark:text-slate-400">
              ({stats.progressPercent}%)
            </span>
          </div>
          <div
            className="flex-1 max-w-md h-1.5 bg-slate-900/10 dark:bg-white/10 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={stats.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Rolling weekly study goal progress"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${stats.progressPercent}%`,
                backgroundColor:
                  stats.progressPercent >= 100
                    ? '#10B981'
                    : 'var(--ss-accent)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Analytics Row: 7-col Interactive Multi-Chart + 5-col Interactive Donut & Ranked Share */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Chart Card: Pace Curve / Daily Activity / Subject Matrix */}
        <div className="lg:col-span-7 ss-card border rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {primaryChartTab === 'trajectory'
                  ? 'Goal Pace Trajectory'
                  : primaryChartTab === 'bars'
                    ? 'Daily Study & Trendline'
                    : 'Subject Comparison Matrix'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {primaryChartTab === 'trajectory'
                  ? `Smooth cumulative hours vs ideal & projected pace through ${formatShortDate(dg.goal.deadlineDate)}`
                  : primaryChartTab === 'bars'
                    ? `Daily minutes with 3-day rolling avg vs ${dailyBenchmarkMinutes}m/day target`
                    : 'Total vs 7-day volume, confidence rating, and study spend'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {primaryChartTab === 'bars' && (
                <div className="inline-flex items-center p-0.5 ss-surface-muted border rounded-lg">
                  {(['7d', '14d'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setActivityWindow(w);
                        setHoveredBarIdx(null);
                      }}
                      style={
                        activityWindow === w
                          ? { backgroundColor: 'var(--ss-card)' }
                          : undefined
                      }
                      className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        activityWindow === w
                          ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              )}

              <div className="inline-flex items-center p-0.5 ss-surface-muted border rounded-lg">
                <button
                  type="button"
                  onClick={() => setPrimaryChartTab('trajectory')}
                  style={
                    primaryChartTab === 'trajectory'
                      ? { backgroundColor: 'var(--ss-card)' }
                      : undefined
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                    primaryChartTab === 'trajectory'
                      ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <TrendingUp className="w-3 h-3" />
                  Pace Curve
                </button>
                <button
                  type="button"
                  onClick={() => setPrimaryChartTab('bars')}
                  style={
                    primaryChartTab === 'bars'
                      ? { backgroundColor: 'var(--ss-card)' }
                      : undefined
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                    primaryChartTab === 'bars'
                      ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <BarChart3 className="w-3 h-3" />
                  Daily Bars
                </button>
                <button
                  type="button"
                  onClick={() => setPrimaryChartTab('subjects')}
                  style={
                    primaryChartTab === 'subjects'
                      ? { backgroundColor: 'var(--ss-card)' }
                      : undefined
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                    primaryChartTab === 'subjects'
                      ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  Subjects
                </button>
              </div>
            </div>
          </div>

          {primaryChartTab === 'trajectory' && (
            <div className="space-y-2.5">
              {/* Chart Legend Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-3.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                    <span
                      className="w-3 h-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--ss-accent)' }}
                    />
                    Actual Cumulative
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 border-t border-dashed border-slate-400 dark:border-slate-500" />
                    Ideal Pace ({dg.goal.targetHours}h)
                  </span>
                  {projectedPath && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <span className="w-3 border-t border-dashed border-emerald-500" />
                      Current Projection
                    </span>
                  )}
                </div>
                <span className="font-mono-tabular">
                  {dg.loggedHours.toFixed(1)}h / {dg.goal.targetHours}h
                </span>
              </div>

              {/* SVG Canvas + Floating Interactive Tooltip */}
              <div className="relative">
                {activeHoverPoint && (
                  <div
                    className="pointer-events-none absolute top-2 z-20 ss-card border rounded-lg shadow-md px-3 py-2 text-[11px] font-mono-tabular space-y-0.5 min-w-[165px]"
                    style={{
                      left:
                        activeHoverPoint.idx > series.length / 2
                          ? undefined
                          : `${Math.min(68, Math.max(8, (activeHoverPoint.idx / Math.max(1, series.length - 1)) * 84 + 6))}%`,
                      right:
                        activeHoverPoint.idx > series.length / 2
                          ? `${Math.min(68, Math.max(8, (1 - activeHoverPoint.idx / Math.max(1, series.length - 1)) * 84 + 6))}%`
                          : undefined,
                    }}
                  >
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-3">
                      <span>{formatShortDate(activeHoverPoint.point.dateISO)}</span>
                      <span className="text-slate-400">
                        {activeHoverPoint.point.dateISO}
                      </span>
                    </div>
                    {activeHoverPoint.point.dateISO <= stats.todayISO && (
                      <div className="flex items-center justify-between gap-3 text-slate-700 dark:text-slate-200">
                        <span>Actual:</span>
                        <span className="font-semibold">
                          {activeHoverPoint.point.actualCumulativeHours.toFixed(1)}h
                          {activeHoverPoint.point.dailyMinutes > 0
                            ? ` (+${activeHoverPoint.point.dailyMinutes}m)`
                            : ''}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-3 text-slate-500 dark:text-slate-400">
                      <span>Ideal pace:</span>
                      <span>
                        {activeHoverPoint.point.idealCumulativeHours.toFixed(1)}h
                      </span>
                    </div>
                    {activeHoverPoint.point.dateISO <= stats.todayISO && (
                      <div
                        className={`flex items-center justify-between gap-3 font-semibold ${
                          activeHoverPoint.point.actualCumulativeHours >=
                          activeHoverPoint.point.idealCumulativeHours
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <span>Variance:</span>
                        <span>
                          {activeHoverPoint.point.actualCumulativeHours -
                            activeHoverPoint.point.idealCumulativeHours >=
                          0
                            ? '+'
                            : ''}
                          {(
                            activeHoverPoint.point.actualCumulativeHours -
                            activeHoverPoint.point.idealCumulativeHours
                          ).toFixed(1)}
                          h
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-56 sm:h-64 overflow-visible"
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <defs>
                    <linearGradient
                      id="goalAreaGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="var(--ss-accent)"
                        stopOpacity="0.24"
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--ss-accent)"
                        stopOpacity="0.0"
                      />
                    </linearGradient>
                  </defs>

                  {/* 5 Horizontal Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                    const hrsVal = Math.round(maxChartHours * step * 10) / 10;
                    const y = getY(hrsVal);
                    return (
                      <g key={step}>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={y}
                          y2={y}
                          className="stroke-slate-200/75 dark:stroke-white/10"
                          strokeDasharray={step === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={padL - 7}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                        >
                          {hrsVal}h
                        </text>
                      </g>
                    );
                  })}

                  {/* Target Goal Reference Line */}
                  {(() => {
                    const goalY = getY(dg.goal.targetHours);
                    return (
                      <g>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={goalY}
                          y2={goalY}
                          stroke="#10B981"
                          strokeOpacity="0.45"
                          strokeWidth="1"
                          strokeDasharray="5 4"
                        />
                        <text
                          x={chartW - padR}
                          y={goalY - 5}
                          textAnchor="end"
                          className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-semibold"
                        >
                          Target {dg.goal.targetHours}h
                        </text>
                      </g>
                    );
                  })()}

                  {/* Vertical Today Marker */}
                  {todaySeriesIdx !== -1 && (
                    <g>
                      <line
                        x1={getX(todaySeriesIdx)}
                        x2={getX(todaySeriesIdx)}
                        y1={padT}
                        y2={padT + plotH}
                        stroke="var(--ss-accent)"
                        strokeOpacity="0.4"
                        strokeWidth="1.2"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={getX(todaySeriesIdx)}
                        y={padT - 7}
                        textAnchor="middle"
                        style={{ fill: 'var(--ss-accent-text)' }}
                        className="text-[10px] font-mono font-semibold"
                      >
                        Today
                      </text>
                    </g>
                  )}

                  {/* Ideal Trajectory */}
                  {idealPath && (
                    <path
                      d={idealPath}
                      fill="none"
                      className="stroke-slate-400/75 dark:stroke-slate-500"
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                    />
                  )}

                  {/* Projected Pace Line */}
                  {projectedPath && (
                    <path
                      d={projectedPath}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="1.8"
                      strokeDasharray="5 4"
                      strokeOpacity="0.85"
                    />
                  )}

                  {/* Actual Area + Smooth Curve */}
                  {actualAreaPath && (
                    <path d={actualAreaPath} fill="url(#goalAreaGrad)" />
                  )}
                  {actualPath && (
                    <path
                      d={actualPath}
                      fill="none"
                      stroke="var(--ss-accent)"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Interactive Hover Columns, Dots & X-Axis Labels */}
                  {series.map((pt, idx) => {
                    const x = getX(idx);
                    const isPastOrToday = pt.dateISO <= stats.todayISO;
                    const yVal = isPastOrToday
                      ? getY(pt.actualCumulativeHours)
                      : getY(pt.idealCumulativeHours);
                    const isHovered = hoveredIdx === idx;
                    const showLabel = xLabelIndices.has(idx);

                    return (
                      <g
                        key={pt.dateISO}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={
                            x -
                            Math.max(8, plotW / Math.max(1, series.length * 2))
                          }
                          y={padT}
                          width={Math.max(
                            16,
                            plotW / Math.max(1, series.length),
                          )}
                          height={plotH}
                          fill="transparent"
                        />
                        {isHovered && (
                          <line
                            x1={x}
                            x2={x}
                            y1={padT}
                            y2={padT + plotH}
                            className="stroke-slate-400/60 dark:stroke-white/30"
                            strokeDasharray="2 2"
                          />
                        )}
                        {(isPastOrToday || isHovered) && (
                          <>
                            {isHovered && (
                              <circle
                                cx={x}
                                cy={yVal}
                                r={8}
                                fill={
                                  isPastOrToday ? 'var(--ss-accent)' : '#94A3B8'
                                }
                                fillOpacity="0.16"
                              />
                            )}
                            <circle
                              cx={x}
                              cy={yVal}
                              r={
                                isHovered
                                  ? 4.5
                                  : pt.dateISO === stats.todayISO
                                    ? 3.8
                                    : pt.dailyMinutes > 0
                                      ? 2.6
                                      : 1.8
                              }
                              fill={
                                isPastOrToday ? 'var(--ss-accent)' : '#94A3B8'
                              }
                              stroke="var(--ss-card)"
                              strokeWidth="1.6"
                            />
                          </>
                        )}
                        {showLabel && (
                          <text
                            x={x}
                            y={chartH - 7}
                            textAnchor={
                              idx === 0
                                ? 'start'
                                : idx === series.length - 1
                                  ? 'end'
                                  : 'middle'
                            }
                            style={
                              pt.dateISO === stats.todayISO
                                ? { fill: 'var(--ss-accent-text)' }
                                : undefined
                            }
                            className={`text-[10px] font-mono ${
                              pt.dateISO === stats.todayISO
                                ? 'font-semibold'
                                : 'fill-slate-400 dark:fill-slate-500'
                            }`}
                          >
                            {pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {primaryChartTab === 'bars' && (
            <div className="space-y-2.5">
              {/* Bar Chart Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-3.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                    <span
                      className="w-2.5 h-2.5 rounded-xs"
                      style={{ backgroundColor: 'var(--ss-accent)' }}
                    />
                    Daily Minutes
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                    <span className="w-3 h-0.5 rounded-full bg-amber-500" />
                    3-Day Moving Avg
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 border-t border-dashed border-emerald-500" />
                    Target ({dailyBenchmarkMinutes}m)
                  </span>
                </div>
                <span className="font-mono-tabular">
                  {formatMinutesToDuration(
                    activitySeries.reduce((a, d) => a + d.minutes, 0),
                  )}{' '}
                  in {activityWindow}
                </span>
              </div>

              <div className="relative">
                {activeBarPoint && (
                  <div
                    className="pointer-events-none absolute top-2 z-20 ss-card border rounded-lg shadow-md px-3 py-2 text-[11px] font-mono-tabular space-y-0.5 min-w-[165px]"
                    style={{
                      left:
                        activeBarPoint.idx > activitySeries.length / 2
                          ? undefined
                          : `${Math.min(64, Math.max(8, (activeBarPoint.idx / Math.max(1, activitySeries.length - 1)) * 82 + 6))}%`,
                      right:
                        activeBarPoint.idx > activitySeries.length / 2
                          ? `${Math.min(64, Math.max(8, (1 - activeBarPoint.idx / Math.max(1, activitySeries.length - 1)) * 82 + 6))}%`
                          : undefined,
                    }}
                  >
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-3">
                      <span>{activeBarPoint.day.dateLabel}</span>
                      <span className="text-slate-400">
                        {activeBarPoint.day.dayShort}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-slate-700 dark:text-slate-200">
                      <span>Study time:</span>
                      <span className="font-semibold">
                        {activeBarPoint.day.minutes > 0
                          ? formatMinutesToDuration(activeBarPoint.day.minutes)
                          : '0m'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-slate-500 dark:text-slate-400">
                      <span>Sessions:</span>
                      <span>{activeBarPoint.day.sessionsCount}</span>
                    </div>
                    {activeBarPoint.day.avgConfidence !== null && (
                      <div className="flex items-center justify-between gap-3 text-slate-500 dark:text-slate-400">
                        <span>Avg confidence:</span>
                        <span>{activeBarPoint.day.avgConfidence.toFixed(1)}/5</span>
                      </div>
                    )}
                    {activeBarPoint.day.spent > 0 && (
                      <div className="flex items-center justify-between gap-3 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <span>Spent:</span>
                        <span>
                          {formatCurrency(activeBarPoint.day.spent, currency)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-56 sm:h-64 overflow-visible"
                  onMouseLeave={() => setHoveredBarIdx(null)}
                >
                  <defs>
                    <linearGradient
                      id="barActiveGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="var(--ss-accent)"
                        stopOpacity="1"
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--ss-accent-secondary)"
                        stopOpacity="0.72"
                      />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Minute Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                    const minsVal = Math.round((maxBarMinutes * step) / 5) * 5;
                    const y = getBarY(minsVal);
                    return (
                      <g key={step}>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={y}
                          y2={y}
                          className="stroke-slate-200/75 dark:stroke-white/10"
                          strokeDasharray={step === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={padL - 7}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                        >
                          {minsVal}m
                        </text>
                      </g>
                    );
                  })}

                  {/* Daily Benchmark Line */}
                  {dailyBenchmarkMinutes > 0 &&
                    dailyBenchmarkMinutes <= maxBarMinutes && (
                      <g>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={getBarY(dailyBenchmarkMinutes)}
                          y2={getBarY(dailyBenchmarkMinutes)}
                          stroke="#10B981"
                          strokeOpacity="0.65"
                          strokeWidth="1.2"
                          strokeDasharray="5 4"
                        />
                        <text
                          x={chartW - padR}
                          y={getBarY(dailyBenchmarkMinutes) - 5}
                          textAnchor="end"
                          className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-semibold"
                        >
                          Target {dailyBenchmarkMinutes}m
                        </text>
                      </g>
                    )}

                  {/* Vertical Bars */}
                  {activitySeries.map((day, idx) => {
                    const cx = getBarCenterX(idx);
                    const topY =
                      day.minutes > 0
                        ? Math.min(padT + plotH - 4, getBarY(day.minutes))
                        : padT + plotH - 3;
                    const h = Math.max(3, padT + plotH - topY);
                    const isHovered = hoveredBarIdx === idx;
                    const metGoal = day.minutes >= dailyBenchmarkMinutes;
                    const showXLabel =
                      activityWindow === '7d' ||
                      idx === 0 ||
                      idx === activitySeries.length - 1 ||
                      idx % 3 === 0;

                    return (
                      <g
                        key={day.dateISO}
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={cx - barStepW / 2}
                          y={padT}
                          width={barStepW}
                          height={plotH}
                          fill={
                            isHovered
                              ? 'rgba(148, 163, 184, 0.08)'
                              : 'transparent'
                          }
                          rx="4"
                        />
                        <rect
                          x={cx - barWidth / 2}
                          y={topY}
                          width={barWidth}
                          height={h}
                          rx={day.minutes > 0 ? 4 : 1.5}
                          fill={
                            day.minutes === 0
                              ? 'var(--ss-border)'
                              : metGoal
                                ? 'url(#barActiveGrad)'
                                : 'var(--ss-accent)'
                          }
                          fillOpacity={
                            day.minutes === 0
                              ? 0.85
                              : metGoal || isHovered
                                ? 1
                                : 0.6
                          }
                        />
                        {day.minutes > 0 && (
                          <text
                            x={cx}
                            y={topY - 6}
                            textAnchor="middle"
                            className={`text-[10px] font-mono ${
                              isHovered
                                ? 'fill-slate-900 dark:fill-white font-semibold'
                                : 'fill-slate-400 dark:fill-slate-500'
                            }`}
                          >
                            {day.minutes}m
                          </text>
                        )}
                        {showXLabel && (
                          <text
                            x={cx}
                            y={chartH - 7}
                            textAnchor="middle"
                            style={
                              day.dateISO === stats.todayISO
                                ? { fill: 'var(--ss-accent-text)' }
                                : undefined
                            }
                            className={`text-[10px] font-mono ${
                              day.dateISO === stats.todayISO
                                ? 'font-semibold'
                                : 'fill-slate-400 dark:fill-slate-500'
                            }`}
                          >
                            {activityWindow === '14d'
                              ? day.dateLabel
                              : day.dayShort}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* 3-Day Moving Average Line Overlay */}
                  {rollingAvgPath && (
                    <path
                      d={rollingAvgPath}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </div>
            </div>
          )}

          {primaryChartTab === 'subjects' && (
            <div className="space-y-3 pt-1">
              {matrixSubjects.length === 0 ? (
                <div className="py-12 text-center border border-dashed ss-divider rounded-lg">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Log study sessions across subjects to compare volume and confidence.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      Ranked by total study hours (darker overlay = last 7 days)
                    </span>
                    <span>Confidence / Spend</span>
                  </div>

                  {matrixSubjects.map((sub, idx) => {
                    const totalPct = Math.max(
                      4,
                      Math.round((sub.totalMinutes / maxSubjectMinutes) * 100),
                    );
                    const weekPct = Math.round(
                      (sub.last7Minutes / maxSubjectMinutes) * 100,
                    );
                    const color = CHART_PALETTE[idx % CHART_PALETTE.length];

                    return (
                      <div key={sub.subject} className="space-y-1">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2 h-2 rounded-xs shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {sub.subject}
                            </span>
                            <span className="font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                              {formatMinutesToDuration(sub.totalMinutes)}
                              {sub.last7Minutes > 0
                                ? ` (${formatMinutesToDuration(sub.last7Minutes)} 7d)`
                                : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 font-mono-tabular shrink-0">
                            <span
                              className={
                                sub.avgConfidence <= 2.5
                                  ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                  : 'text-slate-600 dark:text-slate-300'
                              }
                            >
                              {sub.avgConfidence.toFixed(1)}/5
                            </span>
                            {sub.totalMoneySpent > 0 && (
                              <span className="text-slate-500 dark:text-slate-400">
                                {formatCurrency(sub.totalMoneySpent, currency)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="relative h-2.5 w-full rounded-full bg-slate-900/5 dark:bg-white/5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${totalPct}%`,
                              backgroundColor: color,
                              opacity: 0.32,
                            }}
                          />
                          {weekPct > 0 && (
                            <div
                              className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                              style={{
                                width: `${weekPct}%`,
                                backgroundColor: color,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Chart Card: Interactive Donut Ring + Ranked Share Bars */}
        <div className="lg:col-span-5 ss-card border rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {mixMode === 'time'
                  ? 'Subject Allocation'
                  : 'Expense Breakdown'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {mixMode === 'time'
                  ? 'Hover segments to inspect time & confidence'
                  : 'Study spend across categories'}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center p-0.5 ss-surface-muted border rounded-lg">
                <button
                  type="button"
                  onClick={() => setMixMode('time')}
                  style={
                    mixMode === 'time'
                      ? { backgroundColor: 'var(--ss-card)' }
                      : undefined
                  }
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mixMode === 'time'
                      ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Time
                </button>
                <button
                  type="button"
                  onClick={() => setMixMode('spend')}
                  style={
                    mixMode === 'spend'
                      ? { backgroundColor: 'var(--ss-card)' }
                      : undefined
                  }
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mixMode === 'spend'
                      ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Spend
                </button>
              </div>

              {mixMode === 'time' && (
                <div className="inline-flex items-center p-0.5 ss-surface-muted border rounded-lg">
                  <button
                    type="button"
                    onClick={() => setChartScope('week')}
                    style={
                      chartScope === 'week'
                        ? { backgroundColor: 'var(--ss-card)' }
                        : undefined
                    }
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      chartScope === 'week'
                        ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    7d
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartScope('all')}
                    style={
                      chartScope === 'all'
                        ? { backgroundColor: 'var(--ss-card)' }
                        : undefined
                    }
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      chartScope === 'all'
                        ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    All
                  </button>
                </div>
              )}
            </div>
          </div>

          {mixMode === 'time' ? (
            subjectRows.length === 0 ? (
              <div className="py-12 text-center border border-dashed ss-divider rounded-lg my-auto">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No study sessions recorded for this period yet.
                </p>
                <button
                  type="button"
                  onClick={() => onQuickLogSubject()}
                  style={{ backgroundColor: 'var(--ss-accent)' }}
                  className="mt-3 min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90"
                >
                  Log First Session
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
                <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                    <circle
                      cx="70"
                      cy="70"
                      r={donutRadius}
                      fill="none"
                      className="stroke-slate-100 dark:stroke-slate-800/80"
                      strokeWidth="14"
                    />
                    {donutSegments.map((seg) => {
                      const active = hoveredSubject === seg.subject;
                      const dimmed =
                        hoveredSubject !== null && hoveredSubject !== seg.subject;
                      return (
                        <circle
                          key={seg.subject}
                          cx="70"
                          cy="70"
                          r={donutRadius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={active ? '18' : '14'}
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                          opacity={dimmed ? 0.25 : 1}
                          className="transition-all duration-150 cursor-pointer"
                          onMouseEnter={() => setHoveredSubject(seg.subject)}
                          onMouseLeave={() => setHoveredSubject(null)}
                        />
                      );
                    })}
                  </svg>
                  <div className="absolute text-center pointer-events-none px-3">
                    {activeTimeSegment ? (
                      <>
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate max-w-[82px]">
                          {activeTimeSegment.subject}
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular">
                          {formatMinutesToDuration(activeTimeSegment.minutes)}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                          {activeTimeSegment.percent}% share
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-base font-bold text-slate-900 dark:text-white font-mono-tabular">
                          {formatMinutesToDuration(totalScopeMinutes)}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {subjectRows.length}{' '}
                          {subjectRows.length === 1 ? 'subject' : 'subjects'}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2.5">
                  {donutSegments.map((seg) => (
                    <div
                      key={seg.subject}
                      onMouseEnter={() => setHoveredSubject(seg.subject)}
                      onMouseLeave={() => setHoveredSubject(null)}
                      className={`space-y-1 rounded-md px-2 py-1 transition-colors cursor-pointer ${
                        hoveredSubject === seg.subject
                          ? 'ss-surface-muted'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {seg.subject}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
                          {formatMinutesToDuration(seg.minutes)} · {seg.percent}%
                        </span>
                      </div>
                      <div className="w-full h-1 rounded-full bg-slate-900/5 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.max(4, seg.percent)}%`,
                            backgroundColor: seg.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : spendSegments.length === 0 ? (
            <div className="py-12 text-center border border-dashed ss-divider rounded-lg my-auto">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No study expenses logged yet. Add spending inside Log Session.
              </p>
              <button
                type="button"
                onClick={() => onQuickLogSubject()}
                style={{ backgroundColor: 'var(--ss-accent)' }}
                className="mt-3 min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90"
              >
                Log Expense
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
              <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    r={donutRadius}
                    fill="none"
                    className="stroke-slate-100 dark:stroke-slate-800/80"
                    strokeWidth="14"
                  />
                  {spendSegments.map((seg) => {
                    const active = hoveredSpendCat === seg.category;
                    const dimmed =
                      hoveredSpendCat !== null &&
                      hoveredSpendCat !== seg.category;
                    return (
                      <circle
                        key={seg.category}
                        cx="70"
                        cy="70"
                        r={donutRadius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={active ? '18' : '14'}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        opacity={dimmed ? 0.25 : 1}
                        className="transition-all duration-150 cursor-pointer"
                        onMouseEnter={() => setHoveredSpendCat(seg.category)}
                        onMouseLeave={() => setHoveredSpendCat(null)}
                      />
                    );
                  })}
                </svg>
                <div className="absolute text-center pointer-events-none px-3">
                  {activeSpendSegment ? (
                    <>
                      <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate max-w-[82px]">
                        {activeSpendSegment.category}
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular">
                        {formatCurrency(activeSpendSegment.amount, currency)}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-slate-500 dark:text-slate-400">
                        {activeSpendSegment.percent}% share
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-base font-bold text-slate-900 dark:text-white font-mono-tabular">
                        {formatCurrency(totalSpendSum, currency)}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Total spend
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 w-full space-y-2.5">
                {spendSegments.map((seg) => (
                  <div
                    key={seg.category}
                    onMouseEnter={() => setHoveredSpendCat(seg.category)}
                    onMouseLeave={() => setHoveredSpendCat(null)}
                    className={`space-y-1 rounded-md px-2 py-1 transition-colors cursor-pointer ${
                      hoveredSpendCat === seg.category
                        ? 'ss-surface-muted'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {seg.category}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
                        {formatCurrency(seg.amount, currency)} · {seg.percent}%
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-900/5 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${Math.max(4, seg.percent)}%`,
                          backgroundColor: seg.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subject Performance & Spend Ledger Table */}
      {stats.subjectBreakdown.length > 0 && (
        <div className="ss-card border rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b ss-divider flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Subject Performance &amp; Spend Ledger
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Rolling 7-day vs all-time volume, confidence rating, spend, and recency
              </p>
            </div>
            {stats.subjectBreakdown.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllSubjects((v) => !v)}
                style={{ color: 'var(--ss-accent-text)' }}
                className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
              >
                {showAllSubjects ? (
                  <>
                    Show top 6 <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Show all {stats.subjectBreakdown.length}{' '}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b ss-divider text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-5">Subject</th>
                  <th className="py-2.5 px-3 text-right">7d Time</th>
                  <th className="py-2.5 px-3 text-right">Total Time</th>
                  <th className="py-2.5 px-3">Confidence</th>
                  <th className="py-2.5 px-3 text-right">Spent</th>
                  <th className="py-2.5 px-3 text-right">Last Studied</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y ss-divider text-xs sm:text-sm">
                {ledgerRows.map((item) => {
                  const isWeakest =
                    stats.weakestSubject?.subject.toLowerCase() ===
                    item.subject.toLowerCase();
                  return (
                    <tr
                      key={item.subject}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 px-5 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {item.subject}
                        {isWeakest && (
                          <span className="ml-2 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                            · Priority
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatMinutesToDuration(item.last7Minutes)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatMinutesToDuration(item.totalMinutes)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((lvl) => (
                              <span
                                key={lvl}
                                className="w-2.5 h-1.5 rounded-xs"
                                style={{
                                  backgroundColor:
                                    lvl <= Math.round(item.avgConfidence)
                                      ? item.avgConfidence <= 2.5
                                        ? '#D97706'
                                        : 'var(--ss-accent)'
                                      : 'var(--ss-border)',
                                }}
                              />
                            ))}
                          </div>
                          <span className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
                            {item.avgConfidence.toFixed(1)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {item.totalMoneySpent > 0
                          ? formatCurrency(item.totalMoneySpent, currency)
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(item.lastStudiedDate)}
                        {item.daysSinceLastStudied >= 3
                          ? ` (${item.daysSinceLastStudied}d)`
                          : ''}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onQuickLogSubject(item.subject)}
                          style={{ color: 'var(--ss-accent-text)' }}
                          className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          Log
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
