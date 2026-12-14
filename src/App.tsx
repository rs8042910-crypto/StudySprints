import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  HeartPulse,
  History,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { AmbientMusicPlayer } from './components/AmbientMusicPlayer';
import { DashboardCharts } from './components/DashboardCharts';
import { ExamCountdowns } from './components/ExamCountdowns';
import { FocusTimer } from './components/FocusTimer';
import { LoadingScreen } from './components/LoadingScreen';
import { PersonalWellnessPanel } from './components/PersonalWellnessPanel';
import { SessionFormModal } from './components/SessionFormModal';
import { SessionHistory } from './components/SessionHistory';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { StudyCoachPanel } from './components/StudyCoachPanel';
import { StudyHeatmapCalendar } from './components/StudyHeatmapCalendar';
import { StreakCelebrationBanner } from './components/StreakCelebrationBanner';
import { StudentProfileModal } from './components/StudentProfileModal';
import { SubjectCardsGrid } from './components/SubjectCardsGrid';
import { ThemeSelectorDropdown } from './components/ThemeSelectorDropdown';
import {
  ConfidenceLevel,
  DailyWellnessEntry,
  DatedStudyGoal,
  ExamCountdown,
  StudentProfile,
  StudySession,
} from './types/study';
import {
  createDefaultDatedGoal,
  createSampleExams,
  createSampleSessions,
  createSampleWellnessLogs,
  DEFAULT_WEEKLY_GOAL_HOURS,
  loadBestStreak,
  loadInitialState,
  loadWellnessLogs,
  saveBestStreak,
  saveDatedGoal,
  saveExams,
  saveProfile,
  saveSessions,
  saveWeeklyGoal,
  saveWellnessLogs,
} from './utils/storage';
import {
  diffDays,
  formatCurrency,
  formatMinutesToDuration,
} from './utils/dateUtils';
import { computeStudyStats } from './utils/studyAnalytics';
import {
  applyThemeToDocument,
  loadSavedTheme,
  STUDY_THEMES,
  StudyThemeId,
} from './utils/themes';

type ActiveView =
  | 'dashboard'
  | 'subjects'
  | 'calendar'
  | 'history'
  | 'wellness'
  | 'focus'
  | 'coach';

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'tools';
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'main' },
  { id: 'subjects', label: 'Subjects', icon: BookOpen, group: 'main' },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays, group: 'main' },
  { id: 'history', label: 'Study History', icon: History, group: 'main' },
  { id: 'wellness', label: 'Wellness', icon: HeartPulse, group: 'tools' },
  { id: 'focus', label: 'Focus Mode', icon: Clock, group: 'tools' },
  { id: 'coach', label: 'Study Tutor', icon: MessageSquareText, group: 'tools' },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [themeId, setThemeId] = useState<StudyThemeId>(() => {
    const saved = loadSavedTheme();
    applyThemeToDocument(saved);
    return saved;
  });

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  const [sessions, setSessions] = useState<StudySession[]>(initial.sessions);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(
    initial.weeklyGoalHours,
  );
  const [datedGoal, setDatedGoal] = useState<DatedStudyGoal>(
    initial.datedGoal,
  );
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);
  const [exams, setExams] = useState<ExamCountdown[]>(initial.exams);
  const [profile, setProfile] = useState<StudentProfile>(initial.profile);

  const [modalOpen, setModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [prefillSubject, setPrefillSubject] = useState<string | undefined>(
    undefined,
  );
  const [prefillMinutes, setPrefillMinutes] = useState<number | undefined>(
    undefined,
  );
  const [prefillTopic, setPrefillTopic] = useState<string | undefined>(undefined);
  const [pomodoroBannerMinutes, setPomodoroBannerMinutes] = useState<
    number | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [bestStreakDays, setBestStreakDays] = useState<number>(() => {
    const initialStats = computeStudyStats(
      initial.sessions,
      initial.weeklyGoalHours,
      initial.exams,
    );
    const seedBest = Math.max(
      initialStats.streakDays,
      initialStats.longestHistoricalStreak,
    );
    return Math.max(loadBestStreak(seedBest), seedBest);
  });
  const bestStreakRef = React.useRef<number>(bestStreakDays);
  const [streakCelebration, setStreakCelebration] = useState<{
    newRecord: number;
    previousRecord: number;
  } | null>(null);
  const [wellnessLogs, setWellnessLogs] = useState<DailyWellnessEntry[]>(() =>
    loadWellnessLogs(),
  );
  const [lastSavedSessionId, setLastSavedSessionId] = useState<string | null>(
    null,
  );
  const [lastAddedExamId, setLastAddedExamId] = useState<string | null>(null);
  const [goalUpdatePulse, setGoalUpdatePulse] = useState(0);
  const [profileUpdatePulse, setProfileUpdatePulse] = useState(0);

  useEffect(() => {
    applyThemeToDocument(themeId);
  }, [themeId]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveWeeklyGoal(weeklyGoalHours);
  }, [weeklyGoalHours]);

  useEffect(() => {
    saveDatedGoal(datedGoal);
  }, [datedGoal]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveWellnessLogs(wellnessLogs);
  }, [wellnessLogs]);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  useEffect(() => {
    if (!lastSavedSessionId) return;
    const id = window.setTimeout(() => setLastSavedSessionId(null), 1800);
    return () => window.clearTimeout(id);
  }, [lastSavedSessionId]);

  useEffect(() => {
    if (!lastAddedExamId) return;
    const id = window.setTimeout(() => setLastAddedExamId(null), 1800);
    return () => window.clearTimeout(id);
  }, [lastAddedExamId]);

  const stats = useMemo(
    () =>
      computeStudyStats(
        sessions,
        weeklyGoalHours,
        exams,
        datedGoal,
        wellnessLogs,
      ),
    [sessions, weeklyGoalHours, exams, datedGoal, wellnessLogs],
  );

  const existingSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      const key = s.subject.trim().toLowerCase();
      if (!map.has(key)) map.set(key, s.subject.trim());
    }
    return Array.from(map.values());
  }, [sessions]);

  useEffect(() => {
    const candidateBest = Math.max(
      stats.streakDays,
      stats.longestHistoricalStreak,
    );
    if (candidateBest > bestStreakRef.current && candidateBest >= 1) {
      const previousRecord = bestStreakRef.current;
      bestStreakRef.current = candidateBest;
      setBestStreakDays(candidateBest);
      saveBestStreak(candidateBest);
      setStreakCelebration({
        newRecord: candidateBest,
        previousRecord,
      });
      setToastMessage(
        previousRecord > 0
          ? `New Study Streak Record: ${candidateBest} days!`
          : `Study Streak started: ${candidateBest} day!`,
      );
    }
  }, [stats.streakDays, stats.longestHistoricalStreak]);

  const openNewSession = (
    subject?: string,
    minutes?: number,
    date?: string,
    options?: { fromPomodoro?: boolean; topic?: string },
  ) => {
    setEditingSession(null);
    setPrefillSubject(subject);
    setPrefillMinutes(minutes);
    setPrefillDate(date);
    setPrefillTopic(options?.topic);
    setPomodoroBannerMinutes(
      options?.fromPomodoro && minutes ? minutes : null,
    );
    setModalOpen(true);
  };

  const openEditSession = (session: StudySession) => {
    setEditingSession(session);
    setPrefillSubject(undefined);
    setPrefillMinutes(undefined);
    setPrefillDate(undefined);
    setPrefillTopic(undefined);
    setPomodoroBannerMinutes(null);
    setModalOpen(true);
  };

  const handleSaveSession = (data: {
    id?: string;
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceLevel;
    moneySpent: number;
    spendCategory?: string;
  }) => {
    const now = Date.now();
    const spendSuffix =
      data.moneySpent > 0
        ? ` · ${formatCurrency(data.moneySpent, profile.currency)}`
        : '';
    if (data.id) {
      setSessions((prev) =>
        prev.map((item) =>
          item.id === data.id
            ? {
                ...item,
                date: data.date,
                subject: data.subject,
                topic: data.topic,
                minutes: data.minutes,
                confidence: data.confidence,
                moneySpent: data.moneySpent,
                spendCategory: data.spendCategory,
                updatedAt: now,
              }
            : item,
        ),
      );
      setLastSavedSessionId(data.id);
      setToastMessage(`Updated ${data.subject} (${data.minutes}m${spendSuffix})`);
    } else {
      const created: StudySession = {
        id: `session-${now}-${Math.random().toString(36).slice(2, 7)}`,
        date: data.date,
        subject: data.subject,
        topic: data.topic,
        minutes: data.minutes,
        confidence: data.confidence,
        moneySpent: data.moneySpent,
        spendCategory: data.spendCategory,
        createdAt: now,
        updatedAt: now,
      };
      setSessions((prev) => [created, ...prev]);
      setLastSavedSessionId(created.id);
      setToastMessage(`Logged ${data.subject} (${data.minutes}m${spendSuffix})`);
    }
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((item) => item.id !== id));
    setToastMessage('Study session deleted');
  };

  const handleUpdateGoal = (newGoal: number) => {
    setWeeklyGoalHours(newGoal);
    setGoalUpdatePulse((p) => p + 1);
    setToastMessage(`Weekly goal updated to ${newGoal} hrs`);
  };

  const handleUpdateDatedGoal = (nextGoal: DatedStudyGoal) => {
    setDatedGoal(nextGoal);
    setGoalUpdatePulse((p) => p + 1);
    setToastMessage(`Updated goal: ${nextGoal.title} (${nextGoal.targetHours}h)`);
  };

  const handleOpenGoalEditor = () => {
    setActiveView('dashboard');
    setGoalEditorOpen(true);
    window.setTimeout(() => {
      document
        .getElementById('dated-goal-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleResetSampleData = () => {
    const sampleSessions = createSampleSessions();
    const sampleExams = createSampleExams();
    const defaultDated = createDefaultDatedGoal();
    const sampleStats = computeStudyStats(
      sampleSessions,
      DEFAULT_WEEKLY_GOAL_HOURS,
      sampleExams,
      defaultDated,
    );
    bestStreakRef.current = sampleStats.streakDays;
    setBestStreakDays(sampleStats.streakDays);
    saveBestStreak(sampleStats.streakDays);
    setStreakCelebration(null);
    setSessions(sampleSessions);
    setExams(sampleExams);
    setDatedGoal(defaultDated);
    setWellnessLogs(createSampleWellnessLogs());
    setWeeklyGoalHours(DEFAULT_WEEKLY_GOAL_HOURS);
    setToastMessage('Loaded demo study sessions');
  };

  const handleClearAll = () => {
    bestStreakRef.current = 0;
    setBestStreakDays(0);
    saveBestStreak(0);
    setStreakCelebration(null);
    setSessions([]);
    setToastMessage('All study sessions cleared');
  };

  const handleAddExam = (exam: Omit<ExamCountdown, 'id'>) => {
    const created: ExamCountdown = {
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...exam,
    };
    setExams((prev) => [...prev, created]);
    setLastAddedExamId(created.id);
    setToastMessage(`Added ${exam.subject} exam countdown`);
  };

  const handleDeleteExam = (id: string) => {
    setExams((prev) => prev.filter((e) => e.id !== id));
    setToastMessage('Exam removed');
  };

  const selectView = (view: ActiveView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const todayMinutes = useMemo(
    () =>
      sessions
        .filter((s) => s.date === stats.todayISO)
        .reduce((acc, s) => acc + s.minutes, 0),
    [sessions, stats.todayISO],
  );

  const nextExam = useMemo(() => {
    const upcoming = exams
      .filter((e) => diffDays(stats.todayISO, e.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    return upcoming[0] ?? null;
  }, [exams, stats.todayISO]);

  const todayWellness = useMemo(
    () => wellnessLogs.find((item) => item.date === stats.todayISO) ?? null,
    [wellnessLogs, stats.todayISO],
  );

  const handleUpsertWellnessLog = (entry: DailyWellnessEntry) => {
    setWellnessLogs((prev) => {
      const idx = prev.findIndex((item) => item.date === entry.date);
      if (idx === -1) return [entry, ...prev];
      const next = [...prev];
      next[idx] = entry;
      return next;
    });
  };

  const handleSaveProfile = (nextProfile: StudentProfile) => {
    setProfile(nextProfile);
    setProfileUpdatePulse((p) => p + 1);
    setToastMessage(`Updated student profile for ${nextProfile.name}`);
  };

  const viewTitleMap: Record<ActiveView, string> = {
    dashboard: `${getGreeting()}, ${profile.name}`,
    subjects: `${profile.name}’s Subjects & Confidence`,
    calendar: 'Consistency Calendar & Exams',
    history: 'Saved Study History',
    wellness: `${profile.name}’s Sleep, Water & Movement`,
    focus: 'Focus Sprint Studio',
    coach: 'Study Tutor & Planner',
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            type="button"
            onClick={() => selectView('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: 'var(--ss-accent)' }}
            >
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              StudySprint
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="space-y-5">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
              Main
            </p>
            {NAV_ITEMS.filter((i) => i.group === 'main').map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectView(item.id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--ss-accent-soft)',
                          color: 'var(--ss-accent-text)',
                        }
                      : undefined
                  }
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
              Tools
            </p>
            {NAV_ITEMS.filter((i) => i.group === 'tools').map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectView(item.id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--ss-accent-soft)',
                          color: 'var(--ss-accent-text)',
                        }
                      : undefined
                  }
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar Bottom Weekly Goal Card + Demo Reset */}
      <div className="space-y-3 pt-4">
        <div className="p-3.5 rounded-xl ss-surface-muted border space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400 truncate pr-2">
              {stats.datedGoalProgress.goal.title}
            </span>
            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 shrink-0">
              {stats.datedGoalProgress.progressPercent}%
            </span>
          </div>
          <div className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular">
            {stats.datedGoalProgress.loggedHours.toFixed(1)} /{' '}
            {stats.datedGoalProgress.goal.targetHours} hrs
          </div>
          <div className="w-full h-1.5 bg-slate-200/80 dark:bg-black/30 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${stats.datedGoalProgress.progressPercent}%`,
                backgroundColor: 'var(--ss-accent)',
              }}
            />
          </div>
          <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
            {stats.datedGoalProgress.isCompleted
              ? 'Target reached'
              : stats.datedGoalProgress.isOverdue
                ? 'Deadline passed'
                : `${stats.datedGoalProgress.requiredDailyMinutes}m/day · ${stats.datedGoalProgress.daysRemaining}d left`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetSampleData}
          className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 ss-surface-muted border hover:opacity-85 transition-opacity inline-flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Load Demo Data
        </button>

        {/* Student Profile Summary Button */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setProfileModalOpen(true);
          }}
          className="w-full p-2.5 rounded-xl ss-surface-muted border flex items-center justify-between gap-2.5 text-left hover:opacity-90 transition-opacity"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
              style={{
                backgroundColor: 'var(--ss-accent-soft)',
                color: 'var(--ss-accent-text)',
              }}
            >
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {profile.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profile.classLevel} · {profile.focusStream}
              </p>
            </div>
          </div>
          <span
            className="text-[11px] font-semibold shrink-0"
            style={{ color: 'var(--ss-accent-text)' }}
          >
            Edit
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      id="top"
      className="min-h-screen ss-app-bg text-slate-900 dark:text-slate-100 flex transition-colors"
    >
      {isInitialLoading && (
        <LoadingScreen
          studentName={profile.name}
          sessionCount={sessions.length}
          examCount={exams.length}
          weeklyGoalHours={weeklyGoalHours}
          todayMinutes={todayMinutes}
          weakestSubject={stats.weakestSubject?.subject ?? null}
          themeLabel={
            STUDY_THEMES.find((t) => t.id === themeId)?.label ?? 'Midnight'
          }
          onComplete={() => setIsInitialLoading(false)}
        />
      )}
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 ss-sidebar border-r sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full ss-sidebar border-r z-10 overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Workspace Header */}
        <header className="ss-header backdrop-blur-md border-b sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {viewTitleMap[activeView]}
                </h1>
                <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                  {profile.classLevel} · {profile.targetGoal} · {stats.todayISO}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => openNewSession()}
                style={{ backgroundColor: 'var(--ss-accent)' }}
                className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white rounded-xl hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                Log Session
              </button>
            </div>
          </div>
        </header>

        {/* Integrated Workspace Preferences Bar (Flush Hairline Strip) */}
        <div className="border-b ss-divider">
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <ThemeSelectorDropdown
              themeId={themeId}
              onChangeTheme={(next) => setThemeId(next)}
            />

            <div className="shrink-0">
              <AmbientMusicPlayer />
            </div>
          </div>
        </div>

        {/* Dynamic View Content */}
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 pb-24 lg:pb-12 space-y-6 flex-1">
          {streakCelebration && (
            <StreakCelebrationBanner
              newRecord={streakCelebration.newRecord}
              previousRecord={streakCelebration.previousRecord}
              currentStreak={stats.streakDays || streakCelebration.newRecord}
              studentName={profile.name}
              onDismiss={() => setStreakCelebration(null)}
            />
          )}

          {activeView === 'dashboard' && (
            <>
              {/* Compact Architectural Student Header Strip */}
              <section
                aria-label="Student information"
                className="ss-card border rounded-xl px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className="w-10 h-10 rounded-lg border ss-divider flex items-center justify-center text-sm font-bold shrink-0 mt-0.5"
                    style={{
                      backgroundColor: 'var(--ss-accent-soft)',
                      color: 'var(--ss-accent-text)',
                    }}
                    aria-hidden="true"
                  >
                    {profile.name.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        <span
                          key={profileUpdatePulse}
                          className={
                            profileUpdatePulse > 0 ? 'animate-value-bump' : undefined
                          }
                        >
                          {profile.name}
                        </span>
                      </h2>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--ss-accent-text)' }}
                      >
                        {profile.classLevel}
                      </span>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {profile.schoolOrTrack}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Goal:{' '}
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {profile.targetGoal}
                      </span>{' '}
                      · Focus:{' '}
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {profile.focusStream}
                      </span>
                      {nextExam
                        ? ` · Next Exam: ${nextExam.subject} (${diffDays(stats.todayISO, nextExam.date)}d left)`
                        : ''}
                    </p>
                    <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                      Wellness today: Sleep {todayWellness?.sleepHours ?? 0}/
                      {profile.sleepTargetHours}h · Water{' '}
                      {todayWellness?.waterGlasses ?? 0}/
                      {profile.waterTargetGlasses} gl · Move{' '}
                      {todayWellness?.physicalMinutes ?? 0}/
                      {profile.physicalTargetMinutes}m · Spend{' '}
                      {formatCurrency(stats.totalMoneySpent, profile.currency)} total
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3.5 shrink-0">
                  {(() => {
                    const todayPct = Math.min(
                      100,
                      Math.round(
                        (todayMinutes / Math.max(1, profile.dailyTargetMinutes)) *
                          100,
                      ),
                    );
                    const r = 18;
                    const c = 2 * Math.PI * r;
                    const offset = c - (todayPct / 100) * c;
                    return (
                      <div className="flex items-center gap-2.5 pr-2">
                        <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                          <svg className="w-11 h-11 -rotate-90" viewBox="0 0 46 46">
                            <circle
                              cx="23"
                              cy="23"
                              r={r}
                              fill="none"
                              className="stroke-slate-200 dark:stroke-slate-800"
                              strokeWidth="4"
                            />
                            <circle
                              cx="23"
                              cy="23"
                              r={r}
                              fill="none"
                              stroke={
                                todayPct >= 100 ? '#10B981' : 'var(--ss-accent)'
                              }
                              strokeWidth="4"
                              strokeLinecap="round"
                              strokeDasharray={c}
                              strokeDashoffset={offset}
                              className="transition-all duration-300"
                            />
                          </svg>
                          <span className="absolute text-[10px] font-bold font-mono-tabular text-slate-900 dark:text-white">
                            {todayPct}%
                          </span>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Today’s Study
                          </p>
                          <p className="text-xs font-bold font-mono-tabular text-slate-900 dark:text-white whitespace-nowrap">
                            <span key={todayMinutes} className="animate-value-bump">
                              {formatMinutesToDuration(todayMinutes)} /{' '}
                              {profile.dailyTargetMinutes}m
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => selectView('wellness')}
                      style={{
                        backgroundColor: 'var(--ss-accent-soft)',
                        color: 'var(--ss-accent-text)',
                      }}
                      className="min-h-[34px] px-3 py-1.5 text-xs font-semibold rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap inline-flex items-center gap-1.5"
                    >
                      <HeartPulse className="w-3.5 h-3.5" />
                      Wellness
                    </button>
                    <button
                      type="button"
                      onClick={() => selectView('focus')}
                      className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap inline-flex items-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Focus Timer
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileModalOpen(true)}
                      className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap"
                    >
                      Edit Info
                    </button>
                  </div>
                </div>
              </section>

              <DashboardCharts
                stats={stats}
                bestStreakDays={bestStreakDays}
                dailyTargetMinutes={profile.dailyTargetMinutes}
                currency={profile.currency}
                goalUpdatePulse={goalUpdatePulse}
                onUpdateGoal={handleUpdateGoal}
                onUpdateDatedGoal={handleUpdateDatedGoal}
                onQuickLogSubject={(subj) => openNewSession(subj)}
                goalEditorOpen={goalEditorOpen}
                onToggleGoalEditor={setGoalEditorOpen}
              />

              <SmartAlertsPanel
                alerts={stats.alerts}
                onQuickLogSubject={(subj) => openNewSession(subj)}
                onEditGoal={handleOpenGoalEditor}
                onOpenFocus={() => selectView('focus')}
              />

              <StudyHeatmapCalendar
                sessions={sessions}
                currency={profile.currency}
                onLogForDate={(dateISO) =>
                  openNewSession(undefined, undefined, dateISO)
                }
              />

              <SubjectCardsGrid
                subjects={stats.subjectBreakdown}
                currency={profile.currency}
                onQuickLogSubject={(subj) => openNewSession(subj)}
                onFilterSubject={() => selectView('history')}
              />

              <SessionHistory
                sessions={sessions}
                currency={profile.currency}
                highlightSessionId={lastSavedSessionId}
                onEdit={openEditSession}
                onDelete={handleDeleteSession}
                onAddFirst={() => openNewSession()}
                onResetSampleData={handleResetSampleData}
                onClearAll={handleClearAll}
              />

              <section
                aria-label="Study tools"
                className="grid grid-cols-1 lg:grid-cols-2 gap-5"
              >
                <FocusTimer
                  existingSubjects={existingSubjects}
                  onLogTimedSession={(subj, mins, options) =>
                    openNewSession(subj, mins, undefined, options)
                  }
                />
                <ExamCountdowns
                  exams={exams}
                  subjects={stats.subjectBreakdown}
                  highlightExamId={lastAddedExamId}
                  onAddExam={handleAddExam}
                  onDeleteExam={handleDeleteExam}
                />
              </section>

              <StudyCoachPanel
                stats={stats}
                exams={exams}
                studentName={profile.name}
                defaultClassLevel={profile.classLevel}
                currency={profile.currency}
              />
            </>
          )}

          {activeView === 'subjects' && (
            <>
              <SmartAlertsPanel
                alerts={stats.alerts.filter(
                  (a) => a.kind === 'inactivity' || a.kind === 'confidence',
                )}
                onQuickLogSubject={(subj) => openNewSession(subj)}
                onEditGoal={handleOpenGoalEditor}
                onOpenFocus={() => selectView('focus')}
              />
              <SubjectCardsGrid
                subjects={stats.subjectBreakdown}
                currency={profile.currency}
                onQuickLogSubject={(subj) => openNewSession(subj)}
                onFilterSubject={() => selectView('history')}
              />
            </>
          )}

          {activeView === 'calendar' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 space-y-5">
                <StudyHeatmapCalendar
                  sessions={sessions}
                  currency={profile.currency}
                  onLogForDate={(dateISO) =>
                    openNewSession(undefined, undefined, dateISO)
                  }
                />
              </div>
              <div className="xl:col-span-4 space-y-5">
                <ExamCountdowns
                  exams={exams}
                  subjects={stats.subjectBreakdown}
                  highlightExamId={lastAddedExamId}
                  onAddExam={handleAddExam}
                  onDeleteExam={handleDeleteExam}
                />
              </div>
            </div>
          )}

          {activeView === 'history' && (
            <SessionHistory
              sessions={sessions}
              currency={profile.currency}
              highlightSessionId={lastSavedSessionId}
              onEdit={openEditSession}
              onDelete={handleDeleteSession}
              onAddFirst={() => openNewSession()}
              onResetSampleData={handleResetSampleData}
              onClearAll={handleClearAll}
            />
          )}

          {activeView === 'wellness' && (
            <PersonalWellnessPanel
              profile={profile}
              logs={wellnessLogs}
              onUpsertDayLog={handleUpsertWellnessLog}
              onEditTargets={() => setProfileModalOpen(true)}
              defaultExpanded
            />
          )}

          {activeView === 'focus' && (
            <div className="max-w-xl mx-auto space-y-6">
              <FocusTimer
                existingSubjects={existingSubjects}
                onLogTimedSession={(subj, mins, options) =>
                  openNewSession(subj, mins, undefined, options)
                }
              />
            </div>
          )}

          {activeView === 'coach' && (
            <StudyCoachPanel
              stats={stats}
              exams={exams}
              studentName={profile.name}
              defaultClassLevel={profile.classLevel}
              currency={profile.currency}
            />
          )}
        </main>

        <footer className="border-t ss-sidebar py-5 mb-14 lg:mb-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>StudySprint — Smart Study Planner</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsInitialLoading(true)}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2 transition-colors"
              >
                Replay Intro
              </button>
              <span>Data stored locally in this browser · No login required</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar (56px height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 h-14 ss-header backdrop-blur-md border-t grid grid-cols-6 lg:hidden"
      >
        <button
          type="button"
          onClick={() => selectView('dashboard')}
          style={
            activeView === 'dashboard'
              ? { color: 'var(--ss-accent-text)' }
              : undefined
          }
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => selectView('subjects')}
          style={
            activeView === 'subjects'
              ? { color: 'var(--ss-accent-text)' }
              : undefined
          }
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400"
        >
          <BookOpen className="w-4 h-4" />
          <span>Subjects</span>
        </button>
        <button
          type="button"
          onClick={() => selectView('calendar')}
          style={
            activeView === 'calendar'
              ? { color: 'var(--ss-accent-text)' }
              : undefined
          }
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400"
        >
          <CalendarDays className="w-4 h-4" />
          <span>Calendar</span>
        </button>
        <button
          type="button"
          onClick={() => selectView('wellness')}
          style={
            activeView === 'wellness'
              ? { color: 'var(--ss-accent-text)' }
              : undefined
          }
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400"
        >
          <HeartPulse className="w-4 h-4" />
          <span>Wellness</span>
        </button>
        <button
          type="button"
          onClick={() => selectView('focus')}
          style={
            activeView === 'focus'
              ? { color: 'var(--ss-accent-text)' }
              : undefined
          }
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400"
        >
          <Clock className="w-4 h-4" />
          <span>Focus</span>
        </button>
        <button
          type="button"
          onClick={() => openNewSession()}
          style={{ color: 'var(--ss-accent-text)' }}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Log</span>
        </button>
      </nav>

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div
          key={toastMessage}
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed bottom-16 lg:bottom-6 right-4 z-50 px-4 py-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium rounded-xl shadow-lg inline-flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Add / Edit Study Session Modal */}
      <SessionFormModal
        isOpen={modalOpen}
        editingSession={editingSession}
        prefillDate={prefillDate}
        prefillSubject={prefillSubject}
        prefillMinutes={prefillMinutes}
        prefillTopic={prefillTopic}
        pomodoroBannerMinutes={pomodoroBannerMinutes}
        existingSubjects={existingSubjects}
        currency={profile.currency}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveSession}
      />

      {/* Student Profile & Info Modal */}
      <StudentProfileModal
        isOpen={profileModalOpen}
        profile={profile}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
