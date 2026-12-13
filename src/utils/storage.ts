import {
  DailyWellnessEntry,
  DatedStudyGoal,
  ExamCountdown,
  StudentProfile,
  StudySession,
} from '../types/study';
import { addDaysISO, getTodayISO, parseISODate } from './dateUtils';

const SESSIONS_KEY = 'studysprint_sessions_v1';
const GOAL_KEY = 'studysprint_goal_hours_v1';
const DATED_GOAL_KEY = 'studysprint_dated_goal_v1';
const EXAMS_KEY = 'studysprint_exams_v1';
const PROFILE_KEY = 'studysprint_profile_v1';
const WELLNESS_KEY = 'studysprint_wellness_v1';
const INIT_KEY = 'studysprint_initialized_v1';

export const DEFAULT_WEEKLY_GOAL_HOURS = 10;

export function createDefaultDatedGoal(): DatedStudyGoal {
  const today = getTodayISO();
  return {
    id: 'goal-default-milestone',
    title: 'Board & Term Study Target',
    subject: 'All Subjects',
    targetHours: 16,
    startDate: addDaysISO(today, -6),
    deadlineDate: addDaysISO(today, 10),
    updatedAt: Date.now(),
  };
}

export const DEFAULT_STUDENT_PROFILE: StudentProfile = {
  name: 'Riya',
  classLevel: 'Class 10',
  targetGoal: 'Board & Term Exam Prep',
  focusStream: 'Maths & Science',
  dailyTargetMinutes: 90,
  schoolOrTrack: 'Science & Core Track',
  currency: '₹',
  sleepTargetHours: 8,
  waterTargetGlasses: 8,
  physicalTargetMinutes: 30,
};

export const CURRENCY_OPTIONS = [
  { symbol: '₹', label: '₹ INR' },
  { symbol: '$', label: '$ USD' },
  { symbol: '€', label: '€ EUR' },
  { symbol: '£', label: '£ GBP' },
];

export const SPEND_CATEGORIES = [
  'Books & Notes',
  'Tuition / Coaching',
  'Mock Test / Course',
  'Stationery',
  'Snacks / Study Cafe',
  'Other',
];

export const SUGGESTED_SUBJECTS = [
  'Maths',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'English',
  'History',
];

export function createSampleSessions(): StudySession[] {
  const today = getTodayISO();
  const now = Date.now();
  return [
    {
      id: 'sample-maths-1',
      date: today,
      subject: 'Maths',
      topic: 'Algebra & Quadratic Equations',
      minutes: 45,
      confidence: 3,
      moneySpent: 180,
      spendCategory: 'Books & Notes',
      createdAt: now - 1000 * 60 * 60,
      updatedAt: now - 1000 * 60 * 60,
    },
    {
      id: 'sample-english-1',
      date: addDaysISO(today, -1),
      subject: 'English',
      topic: 'Analytical Essay Practice',
      minutes: 45,
      confidence: 4,
      moneySpent: 0,
      createdAt: now - 1000 * 60 * 60 * 24,
      updatedAt: now - 1000 * 60 * 60 * 24,
    },
    {
      id: 'sample-history-1',
      date: addDaysISO(today, -2),
      subject: 'History',
      topic: 'Industrial Revolution Timeline',
      minutes: 45,
      confidence: 4,
      moneySpent: 0,
      createdAt: now - 1000 * 60 * 60 * 48,
      updatedAt: now - 1000 * 60 * 60 * 48,
    },
    {
      id: 'sample-science-1',
      date: addDaysISO(today, -3),
      subject: 'Science',
      topic: 'Chemical Reactions & Balancing',
      minutes: 45,
      confidence: 2,
      moneySpent: 250,
      spendCategory: 'Mock Test / Course',
      createdAt: now - 1000 * 60 * 60 * 72,
      updatedAt: now - 1000 * 60 * 60 * 72,
    },
  ];
}

export function createSampleExams(): ExamCountdown[] {
  const today = getTodayISO();
  return [
    {
      id: 'sample-exam-science',
      subject: 'Science',
      title: 'Term Assessment',
      date: addDaysISO(today, 9),
    },
    {
      id: 'sample-exam-maths',
      subject: 'Maths',
      title: 'Algebra Unit Test',
      date: addDaysISO(today, 16),
    },
  ];
}

function normalizeProfile(raw: unknown): StudentProfile {
  if (!raw || typeof raw !== 'object') return DEFAULT_STUDENT_PROFILE;
  const obj = raw as Partial<StudentProfile>;
  const name =
    typeof obj.name === 'string' && obj.name.trim()
      ? obj.name.trim()
      : DEFAULT_STUDENT_PROFILE.name;
  const classLevel =
    typeof obj.classLevel === 'string' && obj.classLevel.trim()
      ? obj.classLevel.trim()
      : DEFAULT_STUDENT_PROFILE.classLevel;
  const targetGoal =
    typeof obj.targetGoal === 'string' && obj.targetGoal.trim()
      ? obj.targetGoal.trim()
      : DEFAULT_STUDENT_PROFILE.targetGoal;
  const focusStream =
    typeof obj.focusStream === 'string' && obj.focusStream.trim()
      ? obj.focusStream.trim()
      : DEFAULT_STUDENT_PROFILE.focusStream;
  const schoolOrTrack =
    typeof obj.schoolOrTrack === 'string' && obj.schoolOrTrack.trim()
      ? obj.schoolOrTrack.trim()
      : DEFAULT_STUDENT_PROFILE.schoolOrTrack;
  const dailyTargetMinutes =
    typeof obj.dailyTargetMinutes === 'number' &&
    Number.isFinite(obj.dailyTargetMinutes) &&
    obj.dailyTargetMinutes > 0
      ? Math.round(obj.dailyTargetMinutes)
      : DEFAULT_STUDENT_PROFILE.dailyTargetMinutes;

  const sleepTargetHours =
    typeof obj.sleepTargetHours === 'number' &&
    Number.isFinite(obj.sleepTargetHours) &&
    obj.sleepTargetHours > 0
      ? Math.round(obj.sleepTargetHours * 2) / 2
      : DEFAULT_STUDENT_PROFILE.sleepTargetHours;
  const waterTargetGlasses =
    typeof obj.waterTargetGlasses === 'number' &&
    Number.isFinite(obj.waterTargetGlasses) &&
    obj.waterTargetGlasses > 0
      ? Math.round(obj.waterTargetGlasses)
      : DEFAULT_STUDENT_PROFILE.waterTargetGlasses;
  const physicalTargetMinutes =
    typeof obj.physicalTargetMinutes === 'number' &&
    Number.isFinite(obj.physicalTargetMinutes) &&
    obj.physicalTargetMinutes > 0
      ? Math.round(obj.physicalTargetMinutes)
      : DEFAULT_STUDENT_PROFILE.physicalTargetMinutes;

  const allowedCurrencies = new Set(['₹', '$', '€', '£']);
  const currency =
    typeof obj.currency === 'string' && allowedCurrencies.has(obj.currency)
      ? obj.currency
      : DEFAULT_STUDENT_PROFILE.currency;

  return {
    name,
    classLevel,
    targetGoal,
    focusStream,
    dailyTargetMinutes,
    schoolOrTrack,
    currency,
    sleepTargetHours,
    waterTargetGlasses,
    physicalTargetMinutes,
  };
}

function normalizeDatedGoal(raw: unknown): DatedStudyGoal {
  const fallback = createDefaultDatedGoal();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<DatedStudyGoal>;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim()
      : fallback.title;
  const subject =
    typeof obj.subject === 'string' && obj.subject.trim()
      ? obj.subject.trim()
      : 'All Subjects';
  const targetHours =
    typeof obj.targetHours === 'number' &&
    Number.isFinite(obj.targetHours) &&
    obj.targetHours > 0
      ? Math.round(obj.targetHours * 10) / 10
      : fallback.targetHours;
  const startDate =
    typeof obj.startDate === 'string' && parseISODate(obj.startDate)
      ? obj.startDate
      : fallback.startDate;
  const deadlineDate =
    typeof obj.deadlineDate === 'string' &&
    parseISODate(obj.deadlineDate) &&
    obj.deadlineDate >= startDate
      ? obj.deadlineDate
      : fallback.deadlineDate >= startDate
        ? fallback.deadlineDate
        : addDaysISO(startDate, 14);

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : fallback.id,
    title,
    subject,
    targetHours,
    startDate,
    deadlineDate,
    updatedAt:
      typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
  };
}

export function loadInitialState(): {
  sessions: StudySession[];
  weeklyGoalHours: number;
  datedGoal: DatedStudyGoal;
  exams: ExamCountdown[];
  profile: StudentProfile;
} {
  try {
    const initialized = localStorage.getItem(INIT_KEY);
    if (!initialized) {
      const sampleSessions = createSampleSessions();
      const sampleExams = createSampleExams();
      const defaultDatedGoal = createDefaultDatedGoal();
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sampleSessions));
      localStorage.setItem(GOAL_KEY, String(DEFAULT_WEEKLY_GOAL_HOURS));
      localStorage.setItem(DATED_GOAL_KEY, JSON.stringify(defaultDatedGoal));
      localStorage.setItem(EXAMS_KEY, JSON.stringify(sampleExams));
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(DEFAULT_STUDENT_PROFILE),
      );
      localStorage.setItem(INIT_KEY, '1');
      return {
        sessions: sampleSessions,
        weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
        datedGoal: defaultDatedGoal,
        exams: sampleExams,
        profile: DEFAULT_STUDENT_PROFILE,
      };
    }

    const rawSessions = localStorage.getItem(SESSIONS_KEY);
    const rawGoal = localStorage.getItem(GOAL_KEY);
    const rawDatedGoal = localStorage.getItem(DATED_GOAL_KEY);
    const rawExams = localStorage.getItem(EXAMS_KEY);
    const rawProfile = localStorage.getItem(PROFILE_KEY);

    const parsedSessions = rawSessions ? JSON.parse(rawSessions) : [];
    const parsedGoal = rawGoal ? Number(rawGoal) : DEFAULT_WEEKLY_GOAL_HOURS;
    const parsedDatedGoal = rawDatedGoal
      ? normalizeDatedGoal(JSON.parse(rawDatedGoal))
      : createDefaultDatedGoal();
    if (!rawDatedGoal) {
      localStorage.setItem(DATED_GOAL_KEY, JSON.stringify(parsedDatedGoal));
    }
    const parsedExams = rawExams ? JSON.parse(rawExams) : [];
    const parsedProfile = rawProfile
      ? normalizeProfile(JSON.parse(rawProfile))
      : DEFAULT_STUDENT_PROFILE;

    const normalizedSessions: StudySession[] = Array.isArray(parsedSessions)
      ? parsedSessions.map((item) => ({
          ...item,
          moneySpent:
            typeof item?.moneySpent === 'number' &&
            Number.isFinite(item.moneySpent) &&
            item.moneySpent > 0
              ? Math.round(item.moneySpent * 100) / 100
              : 0,
          spendCategory:
            typeof item?.spendCategory === 'string' && item.spendCategory.trim()
              ? item.spendCategory.trim()
              : undefined,
        }))
      : [];

    return {
      sessions: normalizedSessions,
      weeklyGoalHours:
        Number.isFinite(parsedGoal) && parsedGoal > 0
          ? parsedGoal
          : DEFAULT_WEEKLY_GOAL_HOURS,
      datedGoal: parsedDatedGoal,
      exams: Array.isArray(parsedExams) ? parsedExams : [],
      profile: parsedProfile,
    };
  } catch {
    return {
      sessions: createSampleSessions(),
      weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
      datedGoal: createDefaultDatedGoal(),
      exams: createSampleExams(),
      profile: DEFAULT_STUDENT_PROFILE,
    };
  }
}

export function saveSessions(sessions: StudySession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveWeeklyGoal(hours: number): void {
  try {
    localStorage.setItem(GOAL_KEY, String(hours));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveDatedGoal(goal: DatedStudyGoal): void {
  try {
    localStorage.setItem(DATED_GOAL_KEY, JSON.stringify(goal));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveExams(exams: ExamCountdown[]): void {
  try {
    localStorage.setItem(EXAMS_KEY, JSON.stringify(exams));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

const BEST_STREAK_KEY = 'studysprint_best_streak_v1';

export function loadBestStreak(fallbackStreak = 0): number {
  try {
    const raw = localStorage.getItem(BEST_STREAK_KEY);
    if (raw === null) {
      localStorage.setItem(BEST_STREAK_KEY, String(fallbackStreak));
      return fallbackStreak;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallbackStreak;
  } catch {
    return fallbackStreak;
  }
}

export function saveBestStreak(days: number): void {
  try {
    localStorage.setItem(BEST_STREAK_KEY, String(Math.max(0, Math.floor(days))));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createSampleWellnessLogs(): DailyWellnessEntry[] {
  const today = getTodayISO();
  const now = Date.now();
  return [
    {
      date: today,
      sleepHours: 7.5,
      waterGlasses: 5,
      physicalMinutes: 25,
      physicalType: 'Walk',
      updatedAt: now - 1000 * 60 * 30,
    },
    {
      date: addDaysISO(today, -1),
      sleepHours: 8,
      waterGlasses: 8,
      physicalMinutes: 35,
      physicalType: 'Yoga',
      updatedAt: now - 1000 * 60 * 60 * 24,
    },
    {
      date: addDaysISO(today, -2),
      sleepHours: 7,
      waterGlasses: 7,
      physicalMinutes: 30,
      physicalType: 'Stretching',
      updatedAt: now - 1000 * 60 * 60 * 48,
    },
    {
      date: addDaysISO(today, -3),
      sleepHours: 7.5,
      waterGlasses: 6,
      physicalMinutes: 20,
      physicalType: 'Walk',
      updatedAt: now - 1000 * 60 * 60 * 72,
    },
  ];
}

export function loadWellnessLogs(): DailyWellnessEntry[] {
  try {
    const raw = localStorage.getItem(WELLNESS_KEY);
    if (raw === null) {
      const sample = createSampleWellnessLogs();
      localStorage.setItem(WELLNESS_KEY, JSON.stringify(sample));
      return sample;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return createSampleWellnessLogs();
  }
}

export function saveWellnessLogs(logs: DailyWellnessEntry[]): void {
  try {
    localStorage.setItem(WELLNESS_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}
