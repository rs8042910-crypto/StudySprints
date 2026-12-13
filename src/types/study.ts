export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // Local calendar date YYYY-MM-DD
  subject: string;
  topic: string;
  minutes: number;
  confidence: ConfidenceLevel;
  moneySpent?: number;
  spendCategory?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExamCountdown {
  id: string;
  subject: string;
  title: string;
  date: string; // YYYY-MM-DD
}

export interface SubjectSummary {
  subject: string;
  totalMinutes: number;
  last7Minutes: number;
  totalMoneySpent: number;
  last7MoneySpent: number;
  sessionCount: number;
  avgConfidence: number;
  latestConfidence: ConfidenceLevel;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
}

export interface DailyActivity {
  dateISO: string;
  dayShort: string;
  dateLabel: string;
  minutes: number;
  spent: number;
  sessionsCount: number;
  avgConfidence: number | null;
}

export interface DatedStudyGoal {
  id: string;
  title: string;
  subject: string; // 'All Subjects' or a specific subject
  targetHours: number;
  startDate: string; // YYYY-MM-DD
  deadlineDate: string; // YYYY-MM-DD
  updatedAt: number;
}

export interface GoalTrajectoryPoint {
  dateISO: string;
  label: string;
  actualCumulativeHours: number;
  idealCumulativeHours: number;
  dailyMinutes: number;
}

export interface DatedGoalProgress {
  goal: DatedStudyGoal;
  loggedMinutes: number;
  loggedHours: number;
  remainingHours: number;
  progressPercent: number;
  expectedPercent: number;
  totalDays: number;
  elapsedDays: number;
  daysRemaining: number;
  isOverdue: boolean;
  isCompleted: boolean;
  requiredDailyMinutes: number;
  currentDailyAvgMinutes: number;
  paceStatus: 'completed' | 'ahead' | 'on-track' | 'behind' | 'overdue';
  projectedCompletionDate: string | null;
  dailySeries: GoalTrajectoryPoint[];
}

export interface SmartAlert {
  id: string;
  severity: 'warning' | 'info' | 'success';
  kind: 'inactivity' | 'goal' | 'confidence' | 'exam' | 'momentum' | 'streak';
  title: string;
  message: string;
  subject?: string;
  dateMeta?: string;
  metricLabel?: string;
  formulaHint?: string;
  actionType?: 'log' | 'edit-goal' | 'focus';
}

export interface SpendCategorySummary {
  category: string;
  amount: number;
  sessionCount: number;
}

export interface StudyDashboardStats {
  todayISO: string;
  weekStartISO: string;
  last7Minutes: number;
  last7Hours: number;
  previous7Hours: number;
  weekOverWeekDeltaPercent: number | null;
  allTimeMinutes: number;
  allTimeHours: number;
  last7MoneySpent: number;
  totalMoneySpent: number;
  spendByCategory: SpendCategorySummary[];
  weeklyGoalHours: number;
  progressPercent: number;
  remainingHours: number;
  streakDays: number;
  longestHistoricalStreak: number;
  todayStudied: boolean;
  daysSinceLastStudy: number | null;
  datedGoalProgress: DatedGoalProgress;
  subjectBreakdown: SubjectSummary[];
  weakestSubject: SubjectSummary | null;
  dailyActivity: DailyActivity[];
  dailyActivity14: DailyActivity[];
  alerts: SmartAlert[];
}

export interface DailyWellnessEntry {
  date: string; // YYYY-MM-DD
  sleepHours: number;
  waterGlasses: number;
  physicalMinutes: number;
  physicalType: string;
  updatedAt: number;
}

export interface StudentProfile {
  name: string;
  classLevel: string;
  targetGoal: string;
  focusStream: string;
  dailyTargetMinutes: number;
  schoolOrTrack: string;
  currency: string;
  sleepTargetHours: number;
  waterTargetGlasses: number;
  physicalTargetMinutes: number;
}

