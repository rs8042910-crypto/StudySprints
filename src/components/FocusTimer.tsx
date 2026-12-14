import React, { useEffect, useRef, useState } from 'react';
import { Coffee, Flame, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { SUGGESTED_SUBJECTS } from '../utils/storage';

interface FocusTimerProps {
  existingSubjects: string[];
  onLogTimedSession: (
    subject: string,
    minutes: number,
    options?: { fromPomodoro?: boolean; topic?: string },
  ) => void;
}

type TimerMode = 'pomodoro' | 'stopwatch';
type PomodoroPhase = 'focus' | 'deep' | 'shortBreak' | 'longBreak' | 'custom';

interface PhasePreset {
  id: PomodoroPhase;
  label: string;
  shortLabel: string;
  minutes: number;
  isBreak: boolean;
}

const POMODORO_PRESETS: PhasePreset[] = [
  { id: 'focus', label: 'Pomodoro Focus', shortLabel: '25m Focus', minutes: 25, isBreak: false },
  { id: 'deep', label: 'Deep Focus', shortLabel: '50m Deep', minutes: 50, isBreak: false },
  { id: 'shortBreak', label: 'Short Break', shortLabel: '5m Break', minutes: 5, isBreak: true },
  { id: 'longBreak', label: 'Long Break', shortLabel: '15m Break', minutes: 15, isBreak: true },
];

function playCompletionChime(isBreak: boolean): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = isBreak ? [523.25, 659.25] : [587.33, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Ignore autoplay/AudioContext restrictions gracefully
  }
}

export const FocusTimer: React.FC<FocusTimerProps> = ({
  existingSubjects,
  onLogTimedSession,
}) => {
  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [customMinutes, setCustomMinutes] = useState<number>(15);
  const [targetMinutes, setTargetMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [completedPomodoros, setCompletedPomodoros] = useState<number>(0);
  const [completionNotice, setCompletionNotice] = useState<string | null>(null);

  const completionHandledRef = useRef(false);

  const activePreset =
    POMODORO_PRESETS.find((p) => p.id === phase) ?? {
      id: 'custom' as PomodoroPhase,
      label: 'Custom Focus',
      shortLabel: `${customMinutes}m Custom`,
      minutes: customMinutes,
      isBreak: false,
    };

  const subjectList = Array.from(
    new Set([...existingSubjects, ...SUGGESTED_SUBJECTS]),
  ).slice(0, 8);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      if (mode === 'pomodoro') {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
        setElapsedSeconds((prev) => prev + 1);
      } else {
        setElapsedSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, mode]);

  // Handle Pomodoro completion cleanly once when countdown hits 00:00
  useEffect(() => {
    if (mode !== 'pomodoro' || isRunning || secondsLeft !== 0 || elapsedSeconds === 0) {
      return;
    }
    if (completionHandledRef.current) return;
    completionHandledRef.current = true;

    const minsElapsed = Math.max(1, Math.round(elapsedSeconds / 60));
    playCompletionChime(activePreset.isBreak);

    if (activePreset.isBreak) {
      setCompletionNotice(
        `${activePreset.label} complete! Ready for your next focus sprint.`,
      );
    } else {
      setCompletedPomodoros((c) => c + 1);
      setCompletionNotice(
        `${activePreset.label} finished (${minsElapsed}m). Log dialog opened below!`,
      );
      onLogTimedSession(selectedSubject, minsElapsed, {
        fromPomodoro: true,
        topic: `${activePreset.label} (${minsElapsed}m)`,
      });
    }
  }, [
    mode,
    isRunning,
    secondsLeft,
    elapsedSeconds,
    activePreset,
    selectedSubject,
    onLogTimedSession,
  ]);

  const handleSelectMode = (nextMode: TimerMode) => {
    completionHandledRef.current = false;
    setCompletionNotice(null);
    setIsRunning(false);
    setMode(nextMode);
    setElapsedSeconds(0);
    if (nextMode === 'pomodoro') {
      const mins = phase === 'custom' ? customMinutes : activePreset.minutes;
      setTargetMinutes(mins);
      setSecondsLeft(mins * 60);
    }
  };

  const handleSelectPreset = (preset: PhasePreset) => {
    completionHandledRef.current = false;
    setCompletionNotice(null);
    setIsRunning(false);
    setMode('pomodoro');
    setPhase(preset.id);
    setTargetMinutes(preset.minutes);
    setSecondsLeft(preset.minutes * 60);
    setElapsedSeconds(0);
  };

  const handleCustomMinutesChange = (val: string) => {
    const num = Math.max(1, Math.min(180, Math.round(Number(val) || 1)));
    completionHandledRef.current = false;
    setCompletionNotice(null);
    setIsRunning(false);
    setMode('pomodoro');
    setPhase('custom');
    setCustomMinutes(num);
    setTargetMinutes(num);
    setSecondsLeft(num * 60);
    setElapsedSeconds(0);
  };

  const handleReset = () => {
    completionHandledRef.current = false;
    setCompletionNotice(null);
    setIsRunning(false);
    setElapsedSeconds(0);
    setSecondsLeft(targetMinutes * 60);
  };

  const handleStartPause = () => {
    if (mode === 'pomodoro' && secondsLeft === 0) {
      completionHandledRef.current = false;
      setCompletionNotice(null);
      setElapsedSeconds(0);
      setSecondsLeft(targetMinutes * 60);
      setIsRunning(true);
      return;
    }
    setCompletionNotice(null);
    setIsRunning((r) => !r);
  };

  const displaySeconds = mode === 'pomodoro' ? secondsLeft : elapsedSeconds;
  const minsPart = String(Math.floor(displaySeconds / 60)).padStart(2, '0');
  const secsPart = String(displaySeconds % 60).padStart(2, '0');
  const loggableMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  const ringRadius = 92;
  const ringCirc = 2 * Math.PI * ringRadius;
  const progressFraction =
    mode === 'pomodoro'
      ? Math.max(0, Math.min(1, secondsLeft / Math.max(1, targetMinutes * 60)))
      : (elapsedSeconds % 60) / 60;
  const ringOffset = ringCirc * (1 - progressFraction);

  const cycleProgress = completedPomodoros % 4;

  return (
    <div className="ss-card border rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            Pomodoro Focus Timer
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Complete a focus block to auto-open a pre-filled session log
          </p>
        </div>

        <div className="inline-flex items-center p-1 ss-surface-muted border rounded-lg">
          <button
            type="button"
            onClick={() => handleSelectMode('pomodoro')}
            style={
              mode === 'pomodoro'
                ? { backgroundColor: 'var(--ss-card)' }
                : undefined
            }
            className={`px-3 py-1.5 text-xs font-medium rounded-md active:scale-95 transition-all whitespace-nowrap shrink-0 ${
              mode === 'pomodoro'
                ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Pomodoro
          </button>
          <button
            type="button"
            onClick={() => handleSelectMode('stopwatch')}
            style={
              mode === 'stopwatch'
                ? { backgroundColor: 'var(--ss-card)' }
                : undefined
            }
            className={`px-3 py-1.5 text-xs font-medium rounded-md active:scale-95 transition-all whitespace-nowrap shrink-0 ${
              mode === 'stopwatch'
                ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Stopwatch
          </button>
        </div>
      </div>

      {mode === 'pomodoro' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {POMODORO_PRESETS.map((preset) => {
              const isActive = phase === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border active:scale-95 transition-all font-mono-tabular whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                    isActive
                      ? 'text-white border-transparent'
                      : 'ss-surface-muted text-slate-700 dark:text-slate-200 hover:opacity-85'
                  }`}
                  style={
                    isActive ? { backgroundColor: 'var(--ss-accent)' } : undefined
                  }
                >
                  {preset.isBreak && <Coffee className="w-3 h-3" />}
                  {preset.shortLabel}
                </button>
              );
            })}

            <div className="inline-flex items-center gap-1 pl-1">
              <label htmlFor="pomodoro-custom-mins" className="sr-only">
                Custom minutes
              </label>
              <input
                id="pomodoro-custom-mins"
                type="number"
                min={1}
                max={180}
                value={customMinutes}
                onChange={(e) => handleCustomMinutesChange(e.target.value)}
                aria-label="Custom Pomodoro minutes"
                className={`w-14 min-h-[32px] px-2 py-1 text-xs text-center rounded-lg border font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  phase === 'custom'
                    ? 'border-indigo-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-semibold'
                    : 'ss-surface-muted text-slate-700 dark:text-slate-200'
                }`}
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                m custom
              </span>
            </div>
          </div>

          {/* Pomodoro Cycle Indicators */}
          <div className="flex items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              {completedPomodoros}{' '}
              {completedPomodoros === 1 ? 'Pomodoro' : 'Pomodoros'} done
            </span>
            <span aria-hidden="true">·</span>
            <div className="flex items-center gap-1" aria-label="4-Pomodoro cycle progress">
              {[0, 1, 2, 3].map((dot) => {
                const filled =
                  completedPomodoros > 0 &&
                  (cycleProgress === 0 ? true : dot < cycleProgress);
                return (
                  <span
                    key={dot}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      filled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Centered Circular Ring Timer */}
      <div className="flex flex-col items-center justify-center py-1 space-y-5">
        <div className="relative w-56 h-56 flex items-center justify-center">
          <svg className="w-56 h-56 -rotate-90" viewBox="0 0 216 216">
            <defs>
              <linearGradient
                id="focusRingGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop
                  offset="0%"
                  stopColor={
                    mode === 'pomodoro' && activePreset.isBreak
                      ? '#10B981'
                      : 'var(--ss-accent)'
                  }
                />
                <stop
                  offset="100%"
                  stopColor={
                    mode === 'pomodoro' && activePreset.isBreak
                      ? '#34D399'
                      : 'var(--ss-accent-secondary)'
                  }
                />
              </linearGradient>
            </defs>
            <circle
              cx="108"
              cy="108"
              r={ringRadius}
              fill="none"
              className="stroke-slate-100 dark:stroke-slate-800/80"
              strokeWidth="10"
            />
            <circle
              cx="108"
              cy="108"
              r={ringRadius}
              fill="none"
              stroke="url(#focusRingGradient)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              className="transition-all duration-500"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
              {mode === 'pomodoro' && activePreset.isBreak
                ? activePreset.label
                : selectedSubject || activePreset.label}
            </span>
            <div className="text-4xl font-bold text-slate-900 dark:text-white font-mono-tabular tracking-tight mt-1">
              {minsPart}:{secsPart}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {elapsedSeconds > 0
                ? `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s elapsed`
                : mode === 'pomodoro'
                  ? `${targetMinutes} min ${activePreset.isBreak ? 'break' : 'focus'}`
                  : 'Stopwatch'}
            </span>
          </div>
        </div>

        {/* Precision Start/Pause + Reset + Save Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 active:scale-95 transition-all inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={handleStartPause}
            aria-label={isRunning ? 'Pause timer' : 'Start timer'}
            style={{
              backgroundColor:
                mode === 'pomodoro' && activePreset.isBreak
                  ? '#10B981'
                  : 'var(--ss-accent)',
            }}
            className="min-h-[42px] px-6 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all"
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start
              </>
            )}
          </button>

          <button
            type="button"
            disabled={elapsedSeconds < 10 || (mode === 'pomodoro' && activePreset.isBreak)}
            onClick={() => {
              setIsRunning(false);
              onLogTimedSession(selectedSubject, loggableMinutes, {
                fromPomodoro: true,
                topic: `${activePreset.label} (${loggableMinutes}m)`,
              });
            }}
            className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 ss-surface-muted border rounded-lg hover:opacity-85 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Save {elapsedSeconds >= 10 && !activePreset.isBreak ? `${loggableMinutes}m` : ''}
          </button>
        </div>

        {completionNotice && (
          <p className="animate-data-enter text-xs font-medium text-emerald-700 dark:text-emerald-300 text-center">
            {completionNotice}
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
        <select
          aria-label="Subject for timed session"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Choose subject for this Pomodoro (optional)</option>
          {subjectList.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
