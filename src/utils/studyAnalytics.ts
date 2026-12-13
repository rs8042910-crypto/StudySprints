import {
  ConfidenceLevel,
  DailyActivity,
  DailyWellnessEntry,
  DatedGoalProgress,
  DatedStudyGoal,
  ExamCountdown,
  GoalTrajectoryPoint,
  SmartAlert,
  SpendCategorySummary,
  StudyDashboardStats,
  StudySession,
  SubjectSummary,
} from '../types/study';
import {
  addDaysISO,
  diffDays,
  formatDisplayDate,
  formatHoursUnit,
  formatMinutesToDuration,
  getShortDayLabel,
  getTodayISO,
} from './dateUtils';
import { createDefaultDatedGoal } from './storage';

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.createdAt - a.createdAt;
  });
}

function formatShortMonthDay(dateISO: string): string {
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  const dt = new Date(
    Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])),
  );
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function computeDatedGoalProgress(
  sorted: StudySession[],
  goal: DatedStudyGoal,
  todayISO: string,
): DatedGoalProgress {
  const safeTargetHours = goal.targetHours > 0 ? goal.targetHours : 1;
  const startDate = goal.startDate;
  const deadlineDate =
    goal.deadlineDate >= startDate ? goal.deadlineDate : startDate;

  const totalDays = Math.max(1, diffDays(startDate, deadlineDate) + 1);
  const rawElapsed =
    todayISO < startDate
      ? 0
      : todayISO > deadlineDate
        ? totalDays
        : diffDays(startDate, todayISO) + 1;
  const elapsedDays = Math.max(0, Math.min(totalDays, rawElapsed));

  const isOverdue = todayISO > deadlineDate;
  const daysRemaining = isOverdue
    ? 0
    : todayISO < startDate
      ? totalDays
      : Math.max(1, diffDays(todayISO, deadlineDate) + 1);

  const scopeSubject = goal.subject.trim().toLowerCase();
  const isAllSubjects =
    !scopeSubject || scopeSubject === 'all subjects';

  const matchingSessions = sorted.filter((s) => {
    if (s.date < startDate || s.date > deadlineDate) return false;
    if (isAllSubjects) return true;
    return s.subject.trim().toLowerCase() === scopeSubject;
  });

  const loggedMinutes = matchingSessions.reduce((acc, s) => acc + s.minutes, 0);
  const loggedHours = Math.round((loggedMinutes / 60) * 100) / 100;
  const remainingHours = Math.max(
    0,
    Math.round((safeTargetHours - loggedHours) * 10) / 10,
  );
  const progressPercent = Math.min(
    100,
    Math.round((loggedHours / safeTargetHours) * 100),
  );
  const expectedPercent = Math.min(
    100,
    Math.round((elapsedDays / totalDays) * 100),
  );
  const isCompleted = loggedHours >= safeTargetHours;

  // Recent 7-day rolling daily pace within goal scope (or elapsed days if < 7)
  const paceWindowStart =
    addDaysISO(todayISO, -6) > startDate ? addDaysISO(todayISO, -6) : startDate;
  const paceWindowDays =
    todayISO < startDate
      ? 1
      : Math.max(1, Math.min(7, diffDays(paceWindowStart, todayISO) + 1));
  const recentGoalMinutes = matchingSessions
    .filter((s) => s.date >= paceWindowStart && s.date <= todayISO)
    .reduce((acc, s) => acc + s.minutes, 0);
  const currentDailyAvgMinutes = Math.round(recentGoalMinutes / paceWindowDays);

  const requiredDailyMinutes = isCompleted
    ? 0
    : daysRemaining > 0
      ? Math.max(1, Math.ceil((remainingHours * 60) / daysRemaining))
      : Math.ceil(remainingHours * 60);

  let paceStatus: DatedGoalProgress['paceStatus'];
  if (isCompleted) {
    paceStatus = 'completed';
  } else if (isOverdue) {
    paceStatus = 'overdue';
  } else if (progressPercent >= expectedPercent + 5) {
    paceStatus = 'ahead';
  } else if (progressPercent >= expectedPercent - 8) {
    paceStatus = 'on-track';
  } else {
    paceStatus = 'behind';
  }

  let projectedCompletionDate: string | null = null;
  if (isCompleted) {
    projectedCompletionDate = todayISO;
  } else if (currentDailyAvgMinutes >= 5) {
    const neededDays = Math.max(
      1,
      Math.ceil((remainingHours * 60) / currentDailyAvgMinutes),
    );
    projectedCompletionDate = addDaysISO(todayISO, neededDays - 1);
  }

  // Build cumulative trajectory series across [startDate .. deadlineDate]
  const dailyMap = new Map<string, number>();
  for (const s of matchingSessions) {
    dailyMap.set(s.date, (dailyMap.get(s.date) ?? 0) + s.minutes);
  }

  const allDates: string[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    allDates.push(addDaysISO(startDate, i));
  }

  // Sample cleanly if span is > 31 days while preserving start, today, and deadline
  let sampledIndices: number[];
  if (allDates.length <= 31) {
    sampledIndices = allDates.map((_, idx) => idx);
  } else {
    const step = (allDates.length - 1) / 24;
    const idxSet = new Set<number>([0, allDates.length - 1]);
    for (let k = 1; k < 24; k += 1) {
      idxSet.add(Math.round(k * step));
    }
    const todayIdx = allDates.indexOf(todayISO);
    if (todayIdx !== -1) idxSet.add(todayIdx);
    sampledIndices = Array.from(idxSet).sort((a, b) => a - b);
  }

  let runningMinutes = 0;
  const cumulativeByDate = new Map<string, number>();
  for (const d of allDates) {
    runningMinutes += dailyMap.get(d) ?? 0;
    cumulativeByDate.set(d, Math.round((runningMinutes / 60) * 100) / 100);
  }

  const dailySeries: GoalTrajectoryPoint[] = sampledIndices.map((idx) => {
    const dateISO = allDates[idx];
    const idealHours =
      Math.round((((idx + 1) / totalDays) * safeTargetHours) * 100) / 100;
    return {
      dateISO,
      label:
        dateISO === todayISO
          ? 'Today'
          : formatShortMonthDay(dateISO),
      actualCumulativeHours: cumulativeByDate.get(dateISO) ?? 0,
      idealCumulativeHours: idealHours,
      dailyMinutes: dailyMap.get(dateISO) ?? 0,
    };
  });

  return {
    goal: { ...goal, startDate, deadlineDate, targetHours: safeTargetHours },
    loggedMinutes,
    loggedHours,
    remainingHours,
    progressPercent,
    expectedPercent,
    totalDays,
    elapsedDays,
    daysRemaining,
    isOverdue: isOverdue && !isCompleted,
    isCompleted,
    requiredDailyMinutes,
    currentDailyAvgMinutes,
    paceStatus,
    projectedCompletionDate,
    dailySeries,
  };
}

export function computeStudyStats(
  sessions: StudySession[],
  weeklyGoalHours: number,
  exams: ExamCountdown[],
  datedGoal?: DatedStudyGoal,
  wellnessLogs?: DailyWellnessEntry[],
): StudyDashboardStats {
  const todayISO = getTodayISO();
  const weekStartISO = addDaysISO(todayISO, -6);
  const prevWeekStartISO = addDaysISO(todayISO, -13);
  const prevWeekEndISO = addDaysISO(todayISO, -7);

  const sorted = sortSessionsNewestFirst(sessions);
  const last7Sessions = sorted.filter(
    (s) => s.date >= weekStartISO && s.date <= todayISO,
  );
  const prev7Sessions = sorted.filter(
    (s) => s.date >= prevWeekStartISO && s.date <= prevWeekEndISO,
  );

  const last7Minutes = last7Sessions.reduce((acc, s) => acc + s.minutes, 0);
  const prev7Minutes = prev7Sessions.reduce((acc, s) => acc + s.minutes, 0);
  const allTimeMinutes = sorted.reduce((acc, s) => acc + s.minutes, 0);
  const last7Hours = Math.round((last7Minutes / 60) * 100) / 100;
  const previous7Hours = Math.round((prev7Minutes / 60) * 100) / 100;
  const allTimeHours = Math.round((allTimeMinutes / 60) * 100) / 100;

  const last7MoneySpent =
    Math.round(
      last7Sessions.reduce((acc, s) => acc + (s.moneySpent ?? 0), 0) * 100,
    ) / 100;
  const totalMoneySpent =
    Math.round(sorted.reduce((acc, s) => acc + (s.moneySpent ?? 0), 0) * 100) /
    100;

  const spendCategoryMap = new Map<
    string,
    { amount: number; sessionCount: number }
  >();
  for (const s of sorted) {
    const spent = s.moneySpent ?? 0;
    if (spent <= 0) continue;
    const cat = s.spendCategory?.trim() || 'Uncategorized';
    const prev = spendCategoryMap.get(cat);
    if (!prev) {
      spendCategoryMap.set(cat, { amount: spent, sessionCount: 1 });
    } else {
      prev.amount += spent;
      prev.sessionCount += 1;
    }
  }
  const spendByCategory: SpendCategorySummary[] = Array.from(
    spendCategoryMap.entries(),
  )
    .map(([category, info]) => ({
      category,
      amount: Math.round(info.amount * 100) / 100,
      sessionCount: info.sessionCount,
    }))
    .sort((a, b) => b.amount - a.amount);

  const weekOverWeekDeltaPercent =
    prev7Minutes > 0
      ? Math.round(((last7Minutes - prev7Minutes) / prev7Minutes) * 100)
      : null;

  const safeGoal = weeklyGoalHours > 0 ? weeklyGoalHours : 1;
  const progressPercent = Math.min(100, Math.round((last7Hours / safeGoal) * 100));
  const remainingHours = Math.max(0, Math.round((safeGoal - last7Hours) * 10) / 10);

  const activeDatedGoal = datedGoal ?? createDefaultDatedGoal();
  const datedGoalProgress = computeDatedGoalProgress(
    sorted,
    activeDatedGoal,
    todayISO,
  );

  // Build subject map
  const subjectMap = new Map<
    string,
    {
      displayName: string;
      totalMinutes: number;
      last7Minutes: number;
      last14Minutes: number;
      totalMoneySpent: number;
      last7MoneySpent: number;
      sessionCount: number;
      confidenceSum: number;
      latestConfidence: ConfidenceLevel;
      latestDate: string;
      latestCreatedAt: number;
    }
  >();

  const fourteenDaysAgoISO = addDaysISO(todayISO, -13);

  for (const s of sorted) {
    const key = s.subject.trim().toLowerCase();
    const isThisWeek = s.date >= weekStartISO && s.date <= todayISO;
    const isLast14 = s.date >= fourteenDaysAgoISO && s.date <= todayISO;
    const spent = s.moneySpent ?? 0;
    const existing = subjectMap.get(key);
    if (!existing) {
      subjectMap.set(key, {
        displayName: s.subject.trim(),
        totalMinutes: s.minutes,
        last7Minutes: isThisWeek ? s.minutes : 0,
        last14Minutes: isLast14 ? s.minutes : 0,
        totalMoneySpent: spent,
        last7MoneySpent: isThisWeek ? spent : 0,
        sessionCount: 1,
        confidenceSum: s.confidence,
        latestConfidence: s.confidence,
        latestDate: s.date,
        latestCreatedAt: s.createdAt,
      });
    } else {
      existing.totalMinutes += s.minutes;
      existing.totalMoneySpent += spent;
      if (isThisWeek) {
        existing.last7Minutes += s.minutes;
        existing.last7MoneySpent += spent;
      }
      if (isLast14) existing.last14Minutes += s.minutes;
      existing.sessionCount += 1;
      existing.confidenceSum += s.confidence;
      if (
        s.date > existing.latestDate ||
        (s.date === existing.latestDate && s.createdAt > existing.latestCreatedAt)
      ) {
        existing.latestDate = s.date;
        existing.latestCreatedAt = s.createdAt;
        existing.latestConfidence = s.confidence;
      }
    }
  }

  const subjectBreakdown: SubjectSummary[] = Array.from(subjectMap.values())
    .map((entry) => ({
      subject: entry.displayName,
      totalMinutes: entry.totalMinutes,
      last7Minutes: entry.last7Minutes,
      totalMoneySpent: Math.round(entry.totalMoneySpent * 100) / 100,
      last7MoneySpent: Math.round(entry.last7MoneySpent * 100) / 100,
      sessionCount: entry.sessionCount,
      avgConfidence: Math.round((entry.confidenceSum / entry.sessionCount) * 10) / 10,
      latestConfidence: entry.latestConfidence,
      lastStudiedDate: entry.latestDate,
      daysSinceLastStudied: Math.max(0, diffDays(entry.latestDate, todayISO)),
    }))
    .sort((a, b) => {
      if (b.last7Minutes !== a.last7Minutes) return b.last7Minutes - a.last7Minutes;
      return b.totalMinutes - a.totalMinutes;
    });

  // Weakest subject based on lowest recorded confidence (avgConfidence, tie-break by latestConfidence)
  let weakestSubject: SubjectSummary | null = null;
  if (subjectBreakdown.length > 0) {
    weakestSubject = [...subjectBreakdown].sort((a, b) => {
      if (a.avgConfidence !== b.avgConfidence) return a.avgConfidence - b.avgConfidence;
      if (a.latestConfidence !== b.latestConfidence) {
        return a.latestConfidence - b.latestConfidence;
      }
      return a.last7Minutes - b.last7Minutes;
    })[0];
  }

  // Daily 14-day and 7-day activity arrays (oldest -> today)
  const dailyAggMap = new Map<
    string,
    { minutes: number; spent: number; sessionsCount: number; confSum: number }
  >();
  for (const s of sorted) {
    if (s.date < fourteenDaysAgoISO || s.date > todayISO) continue;
    const prev = dailyAggMap.get(s.date);
    const sSpent = s.moneySpent ?? 0;
    if (!prev) {
      dailyAggMap.set(s.date, {
        minutes: s.minutes,
        spent: sSpent,
        sessionsCount: 1,
        confSum: s.confidence,
      });
    } else {
      prev.minutes += s.minutes;
      prev.spent += sSpent;
      prev.sessionsCount += 1;
      prev.confSum += s.confidence;
    }
  }
  const dailyActivity14: DailyActivity[] = [];
  for (let offset = -13; offset <= 0; offset += 1) {
    const dateISO = addDaysISO(todayISO, offset);
    const agg = dailyAggMap.get(dateISO);
    dailyActivity14.push({
      dateISO,
      dayShort: offset === 0 ? 'Today' : getShortDayLabel(dateISO),
      dateLabel: formatShortMonthDay(dateISO),
      minutes: agg?.minutes ?? 0,
      spent: agg ? Math.round(agg.spent * 100) / 100 : 0,
      sessionsCount: agg?.sessionsCount ?? 0,
      avgConfidence:
        agg && agg.sessionsCount > 0
          ? Math.round((agg.confSum / agg.sessionsCount) * 10) / 10
          : null,
    });
  }
  const dailyActivity: DailyActivity[] = dailyActivity14.slice(-7);

  // Consecutive study streak (counting backwards from today or yesterday)
  const dateSet = new Set(sorted.map((s) => s.date));
  const todayStudied = dateSet.has(todayISO);
  let streakDays = 0;
  let cursor = todayStudied ? todayISO : addDaysISO(todayISO, -1);
  while (dateSet.has(cursor)) {
    streakDays += 1;
    cursor = addDaysISO(cursor, -1);
  }

  const daysSinceLastStudy =
    sorted.length > 0 ? Math.max(0, diffDays(sorted[0].date, todayISO)) : null;

  // Longest consecutive-day run across all recorded dates
  const uniqueDatesAsc = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
  let longestHistoricalStreak = 0;
  let currentRun = 0;
  for (let i = 0; i < uniqueDatesAsc.length; i += 1) {
    if (i === 0) {
      currentRun = 1;
    } else if (diffDays(uniqueDatesAsc[i - 1], uniqueDatesAsc[i]) === 1) {
      currentRun += 1;
    } else {
      currentRun = 1;
    }
    if (currentRun > longestHistoricalStreak) {
      longestHistoricalStreak = currentRun;
    }
  }

  // ============================================================================
  // ADVANCED DATE-DRIVEN SMART ALERTS ENGINE
  // ============================================================================
  const alerts: SmartAlert[] = [];
  const deadlinePretty = formatShortMonthDay(datedGoalProgress.goal.deadlineDate);

  // 1. Dated Goal Daily Pace Calculator Alert (always reflects real date math)
  if (datedGoalProgress.isCompleted) {
    alerts.push({
      id: 'dated-goal-complete',
      severity: 'success',
      kind: 'goal',
      title: `${datedGoalProgress.goal.title} reached`,
      dateMeta: `Completed by ${formatShortMonthDay(todayISO)} · Deadline ${deadlinePretty}`,
      metricLabel: `${datedGoalProgress.loggedHours.toFixed(1)}h / ${datedGoalProgress.goal.targetHours}h`,
      formulaHint: `${datedGoalProgress.progressPercent}% of ${datedGoalProgress.goal.targetHours}h target logged`,
      message: `You completed your ${datedGoalProgress.goal.targetHours}h target (${datedGoalProgress.goal.subject}) with ${datedGoalProgress.daysRemaining} ${
        datedGoalProgress.daysRemaining === 1 ? 'day' : 'days'
      } to spare. Raise your target or set a new deadline to keep stretching.`,
      actionType: 'edit-goal',
    });
  } else if (datedGoalProgress.isOverdue) {
    const overdueDays = Math.max(
      1,
      diffDays(datedGoalProgress.goal.deadlineDate, todayISO),
    );
    alerts.push({
      id: 'dated-goal-overdue',
      severity: 'warning',
      kind: 'goal',
      title: `${datedGoalProgress.goal.title} past deadline`,
      dateMeta: `Due ${deadlinePretty} · ${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} overdue`,
      metricLabel: `${formatHoursUnit(datedGoalProgress.remainingHours)} left`,
      formulaHint: `${datedGoalProgress.loggedHours.toFixed(1)}h logged of ${datedGoalProgress.goal.targetHours}h goal`,
      message: `Your deadline (${deadlinePretty}) passed ${overdueDays} ${
        overdueDays === 1 ? 'day' : 'days'
      } ago with ${formatHoursUnit(datedGoalProgress.remainingHours)} remaining. Extend the deadline or log a catch-up session.`,
      actionType: 'edit-goal',
    });
  } else if (datedGoalProgress.paceStatus === 'ahead') {
    const projectedStr = datedGoalProgress.projectedCompletionDate
      ? formatShortMonthDay(datedGoalProgress.projectedCompletionDate)
      : deadlinePretty;
    const daysAhead = datedGoalProgress.projectedCompletionDate
      ? Math.max(
          0,
          diffDays(
            datedGoalProgress.projectedCompletionDate,
            datedGoalProgress.goal.deadlineDate,
          ),
        )
      : 0;
    alerts.push({
      id: 'dated-goal-ahead',
      severity: 'success',
      kind: 'goal',
      title: 'Ahead of dated goal pace',
      dateMeta: `${datedGoalProgress.daysRemaining}d left · Due ${deadlinePretty}`,
      metricLabel: `${datedGoalProgress.requiredDailyMinutes}m/day needed`,
      formulaHint: `${datedGoalProgress.remainingHours.toFixed(1)}h left ÷ ${datedGoalProgress.daysRemaining}d = ${datedGoalProgress.requiredDailyMinutes}m/day (avg ${datedGoalProgress.currentDailyAvgMinutes}m/day)`,
      message: `You’re at ${datedGoalProgress.progressPercent}% vs ${datedGoalProgress.expectedPercent}% expected by today. Only ${datedGoalProgress.requiredDailyMinutes} min/day is needed through ${deadlinePretty}${
        daysAhead > 0 ? ` — projected to finish ${daysAhead}d early on ${projectedStr}.` : '.'
      }`,
      actionType: 'edit-goal',
    });
  } else {
    const isBehind = datedGoalProgress.paceStatus === 'behind';
    alerts.push({
      id: 'dated-goal-pace',
      severity: isBehind ? 'warning' : 'info',
      kind: 'goal',
      title: isBehind
        ? `Goal pace trailing (${datedGoalProgress.requiredDailyMinutes}m/day needed)`
        : `${datedGoalProgress.goal.title} daily pace`,
      dateMeta: `${datedGoalProgress.daysRemaining} ${
        datedGoalProgress.daysRemaining === 1 ? 'day' : 'days'
      } left · Due ${deadlinePretty}`,
      metricLabel: `${datedGoalProgress.requiredDailyMinutes}m/day required`,
      formulaHint: `${datedGoalProgress.remainingHours.toFixed(1)}h left ÷ ${datedGoalProgress.daysRemaining}d = ${datedGoalProgress.requiredDailyMinutes}m/day`,
      message: `You need ${formatMinutesToDuration(datedGoalProgress.requiredDailyMinutes)}/day for the next ${datedGoalProgress.daysRemaining} ${
        datedGoalProgress.daysRemaining === 1 ? 'day' : 'days'
      } (by ${deadlinePretty}) to finish the remaining ${formatHoursUnit(datedGoalProgress.remainingHours)}. Your 7-day pace is ${datedGoalProgress.currentDailyAvgMinutes}m/day.`,
      actionType:
        datedGoalProgress.goal.subject !== 'All Subjects' ? 'log' : 'edit-goal',
      subject:
        datedGoalProgress.goal.subject !== 'All Subjects'
          ? datedGoalProgress.goal.subject
          : undefined,
    });
  }

  // 2. Date-Calculated Inactivity Detection (overall gap + neglected subjects)
  if (daysSinceLastStudy !== null && daysSinceLastStudy >= 2) {
    alerts.push({
      id: 'overall-study-gap',
      severity: 'warning',
      kind: 'inactivity',
      title: `${daysSinceLastStudy}-day study gap detected`,
      dateMeta: `Last session: ${formatDisplayDate(sorted[0].date)} (${sorted[0].date})`,
      metricLabel: `${daysSinceLastStudy}d inactive`,
      formulaHint: `Today (${todayISO}) − Last logged (${sorted[0].date}) = ${daysSinceLastStudy} days`,
      message: `No study sessions logged for ${daysSinceLastStudy} days since ${formatShortMonthDay(
        sorted[0].date,
      )}. Start a 25-minute focus sprint to rebuild daily momentum.`,
      actionType: 'focus',
    });
  }

  const inactiveSubjects = [...subjectBreakdown]
    .filter((s) => s.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  if (inactiveSubjects.length > 0) {
    for (const neglected of inactiveSubjects.slice(0, 2)) {
      alerts.push({
        id: `inactive-${neglected.subject}`,
        severity: 'warning',
        kind: 'inactivity',
        subject: neglected.subject,
        title: `${neglected.subject} inactive for ${neglected.daysSinceLastStudied} days`,
        dateMeta: `Last revised ${formatShortMonthDay(neglected.lastStudiedDate)} · ${neglected.daysSinceLastStudied}d gap`,
        metricLabel: `${neglected.daysSinceLastStudied}d ago`,
        formulaHint: `${todayISO} − ${neglected.lastStudiedDate} = ${neglected.daysSinceLastStudied} days elapsed`,
        message: `You haven’t studied ${neglected.subject} since ${formatShortMonthDay(
          neglected.lastStudiedDate,
        )} (${neglected.daysSinceLastStudied} days ago). Schedule a spaced-repetition review before retention drops.`,
        actionType: 'log',
      });
    }
  } else if (subjectBreakdown.length > 0 && (daysSinceLastStudy ?? 0) < 2) {
    alerts.push({
      id: 'all-active',
      severity: 'success',
      kind: 'inactivity',
      title: 'Healthy spaced-repetition rotation',
      dateMeta: `Checked ${formatShortMonthDay(todayISO)} · 0 neglected subjects`,
      metricLabel: `${subjectBreakdown.length} active`,
      formulaHint: 'Max subject inactivity gap ≤ 2 days',
      message: `All ${subjectBreakdown.length} tracked ${
        subjectBreakdown.length === 1 ? 'subject has' : 'subjects have'
      } been reviewed within the last 2 days.`,
    });
  }

  // 3. Exam Readiness & Daily Allocation Alert (within 21 days)
  const upcomingExams = exams
    .map((exam) => ({ exam, daysLeft: diffDays(todayISO, exam.date) }))
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 21)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcomingExams.length > 0) {
    const next = upcomingExams[0];
    const subjEntry = subjectMap.get(next.exam.subject.trim().toLowerCase());
    const recentMins = subjEntry?.last14Minutes ?? 0;
    const avgConf = subjEntry
      ? subjEntry.confidenceSum / subjEntry.sessionCount
      : 2.5;
    const recommendedMinPerDay =
      next.daysLeft === 0
        ? 30
        : Math.max(
            25,
            Math.min(90, Math.round(((5.5 - avgConf) * 80) / next.daysLeft)),
          );
    alerts.push({
      id: `exam-${next.exam.id}`,
      severity: next.daysLeft <= 5 || avgConf <= 3 ? 'warning' : 'info',
      kind: 'exam',
      subject: next.exam.subject,
      title: `${next.exam.subject} exam in ${next.daysLeft} ${
        next.daysLeft === 1 ? 'day' : 'days'
      }`,
      dateMeta: `Exam date: ${formatShortMonthDay(next.exam.date)} · Recent 14d: ${formatMinutesToDuration(recentMins)}`,
      metricLabel:
        next.daysLeft === 0 ? 'Exam today' : `${recommendedMinPerDay}m/day prep`,
      formulaHint:
        next.daysLeft === 0
          ? 'Exam date matches today'
          : `${next.daysLeft}d to ${next.exam.date} · Confidence ${avgConf.toFixed(1)}/5`,
      message:
        next.daysLeft === 0
          ? `${next.exam.subject} (${next.exam.title}) is today — do a quick 20-minute formula and key-concept warm-up.`
          : `${next.exam.subject} (${next.exam.title}) is on ${formatShortMonthDay(
              next.exam.date,
            )} (${next.daysLeft}d left). With ${formatMinutesToDuration(
              recentMins,
            )} logged in 14d and ${avgConf.toFixed(1)}/5 confidence, allocate ~${recommendedMinPerDay} min/day.`,
      actionType: 'log',
    });
  }

  // 4. Streak Protection Alert (when user has >= 2 day streak & hasn't logged today)
  if (streakDays >= 2 && !todayStudied) {
    alerts.push({
      id: 'streak-at-risk',
      severity: 'warning',
      kind: 'streak',
      title: `Keep your ${streakDays}-day streak alive today`,
      dateMeta: `Today (${formatShortMonthDay(todayISO)}): 0m logged so far`,
      metricLabel: `${streakDays}d streak at risk`,
      formulaHint: `Last active yesterday (${addDaysISO(todayISO, -1)}) · 0m on ${todayISO}`,
      message: `You haven’t logged a session today yet. Complete a quick 15–25 minute sprint before midnight to extend your streak to ${
        streakDays + 1
      } days.`,
      actionType: 'focus',
    });
  }

  // 5. Week-over-Week Momentum Comparison Alert
  if (weekOverWeekDeltaPercent !== null && Math.abs(weekOverWeekDeltaPercent) >= 15) {
    const isUp = weekOverWeekDeltaPercent > 0;
    alerts.push({
      id: 'wow-momentum',
      severity: isUp ? 'success' : 'info',
      kind: 'momentum',
      title: isUp ? 'Weekly study momentum rising' : 'Weekly study volume dipped',
      dateMeta: `${formatShortMonthDay(weekStartISO)}–${formatShortMonthDay(todayISO)} vs prior 7d`,
      metricLabel: `${isUp ? '+' : ''}${weekOverWeekDeltaPercent}% WoW`,
      formulaHint: `${last7Hours.toFixed(1)}h (last 7d) vs ${previous7Hours.toFixed(1)}h (prev 7d)`,
      message: isUp
        ? `You studied ${last7Hours.toFixed(1)}h over the last 7 days — up ${weekOverWeekDeltaPercent}% compared to ${previous7Hours.toFixed(
            1,
          )}h the week before.`
        : `Study volume is ${Math.abs(weekOverWeekDeltaPercent)}% lower than the previous 7 days (${last7Hours.toFixed(
            1,
          )}h vs ${previous7Hours.toFixed(1)}h). Reclaiming 20 min/day closes the gap.`,
    });
  }

  // 6. Lowest Confidence Subject & Sleep Recovery Insights
  if (weakestSubject && weakestSubject.avgConfidence <= 3) {
    alerts.push({
      id: `confidence-${weakestSubject.subject}`,
      severity: 'warning',
      kind: 'confidence',
      subject: weakestSubject.subject,
      title: `Boost confidence in ${weakestSubject.subject}`,
      dateMeta: `Last studied ${formatShortMonthDay(weakestSubject.lastStudiedDate)}`,
      metricLabel: `${weakestSubject.avgConfidence.toFixed(1)}/5 confidence`,
      formulaHint: `Lowest avg confidence across ${weakestSubject.sessionCount} ${
        weakestSubject.sessionCount === 1 ? 'session' : 'sessions'
      }`,
      message: `${weakestSubject.subject} has your lowest confidence rating (${weakestSubject.avgConfidence.toFixed(
        1,
      )}/5). Run a focused active-recall practice set and re-rate your confidence.`,
      actionType: 'log',
    });
  }

  if (wellnessLogs && wellnessLogs.length > 0) {
    const recent3Dates = [
      todayISO,
      addDaysISO(todayISO, -1),
      addDaysISO(todayISO, -2),
    ];
    const recentSleepEntries = wellnessLogs.filter(
      (w) => recent3Dates.includes(w.date) && w.sleepHours > 0,
    );
    if (recentSleepEntries.length >= 2) {
      const avgSleep =
        recentSleepEntries.reduce((acc, w) => acc + w.sleepHours, 0) /
        recentSleepEntries.length;
      if (avgSleep < 6.5) {
        alerts.push({
          id: 'sleep-recovery-alert',
          severity: 'info',
          kind: 'momentum',
          title: 'Low sleep may slow recall retention',
          dateMeta: `Last 3 days · ${recentSleepEntries.length} logged nights`,
          metricLabel: `${avgSleep.toFixed(1)}h avg sleep`,
          formulaHint: `3-day average (${avgSleep.toFixed(1)}h) < 6.5h recovery threshold`,
          message: `Your recent sleep averaged ${avgSleep.toFixed(
            1,
          )}h/night. Aim for an earlier wind-down tonight so memory consolidation keeps pace with your study hours.`,
        });
      }
    }
  }

  // 7. Rolling Weekly Goal fallback alert if empty or trailing
  if (sorted.length === 0) {
    alerts.push({
      id: 'goal-empty',
      severity: 'info',
      kind: 'goal',
      title: 'Log your first session',
      dateMeta: `Week starting ${formatShortMonthDay(weekStartISO)}`,
      metricLabel: `${formatHoursUnit(safeGoal)}/wk goal`,
      formulaHint: '0m logged so far',
      message: `Start with a 25-minute focus sprint or click Log Session to populate your dashboard charts, streak, and date-based pace alerts.`,
      actionType: 'focus',
    });
  }

  return {
    todayISO,
    weekStartISO,
    last7Minutes,
    last7Hours,
    previous7Hours,
    weekOverWeekDeltaPercent,
    allTimeMinutes,
    allTimeHours,
    last7MoneySpent,
    totalMoneySpent,
    spendByCategory,
    weeklyGoalHours: safeGoal,
    progressPercent,
    remainingHours,
    streakDays,
    longestHistoricalStreak,
    todayStudied,
    daysSinceLastStudy,
    datedGoalProgress,
    subjectBreakdown,
    weakestSubject,
    dailyActivity,
    dailyActivity14,
    alerts,
  };
}
