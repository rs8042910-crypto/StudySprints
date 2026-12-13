import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { StudySession } from '../types/study';
import {
  addDaysISO,
  formatCurrency,
  formatDisplayDate,
  formatMinutesToDuration,
  getTodayISO,
} from '../utils/dateUtils';

interface StudyHeatmapCalendarProps {
  sessions: StudySession[];
  currency?: string;
  onLogForDate: (dateISO: string) => void;
}

type HeatmapMode = 'month' | 'quarter';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getIntensityLevel(minutes: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

function getHeatBackground(level: 0 | 1 | 2 | 3 | 4): string {
  return `var(--heat-${level})`;
}

export const StudyHeatmapCalendar: React.FC<StudyHeatmapCalendarProps> = ({
  sessions,
  currency = '₹',
  onLogForDate,
}) => {
  const todayISO = getTodayISO();
  const initialYear = Number(todayISO.slice(0, 4));
  const initialMonth = Number(todayISO.slice(5, 7)); // 1-12

  const [mode, setMode] = useState<HeatmapMode>('month');
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);

  // Aggregate sessions by YYYY-MM-DD
  const dailyMap = useMemo(() => {
    const map = new Map<
      string,
      { minutes: number; spent: number; sessions: StudySession[] }
    >();
    for (const s of sessions) {
      const sSpent = s.moneySpent ?? 0;
      const existing = map.get(s.date);
      if (!existing) {
        map.set(s.date, { minutes: s.minutes, spent: sSpent, sessions: [s] });
      } else {
        existing.minutes += s.minutes;
        existing.spent += sSpent;
        existing.sessions.push(s);
      }
    }
    return map;
  }, [sessions]);

  // Build calendar cells for selected month
  const monthGrid = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    const startWeekday = firstDayUtc.getUTCDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

    const cells: Array<{
      dateISO: string | null;
      dayNum: number | null;
      minutes: number;
      level: 0 | 1 | 2 | 3 | 4;
    }> = [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ dateISO: null, dayNum: null, minutes: 0, level: 0 });
    }

    let activeDays = 0;
    let totalMinutes = 0;

    for (let d = 1; d <= daysInMonth; d += 1) {
      const mStr = String(viewMonth).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const dateISO = `${viewYear}-${mStr}-${dStr}`;
      const entry = dailyMap.get(dateISO);
      const mins = entry?.minutes ?? 0;
      if (mins > 0) activeDays += 1;
      totalMinutes += mins;
      cells.push({
        dateISO,
        dayNum: d,
        minutes: mins,
        level: getIntensityLevel(mins),
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push({ dateISO: null, dayNum: null, minutes: 0, level: 0 });
    }

    return { cells, daysInMonth, activeDays, totalMinutes };
  }, [viewYear, viewMonth, dailyMap]);

  // Build GitHub-style 12-week (84 days) contribution grid ending on Saturday of current week
  const quarterColumns = useMemo(() => {
    const [ty, tm, td] = todayISO.split('-').map(Number);
    const todayUtc = new Date(Date.UTC(ty, tm - 1, td));
    const todayWeekday = todayUtc.getUTCDay();
    const endGridISO = addDaysISO(todayISO, 6 - todayWeekday);
    const startGridISO = addDaysISO(endGridISO, -(12 * 7 - 1));

    const weeks: Array<
      Array<{
        dateISO: string;
        minutes: number;
        level: 0 | 1 | 2 | 3 | 4;
        isFuture: boolean;
      }>
    > = [];

    for (let w = 0; w < 12; w += 1) {
      const col: Array<{
        dateISO: string;
        minutes: number;
        level: 0 | 1 | 2 | 3 | 4;
        isFuture: boolean;
      }> = [];
      for (let d = 0; d < 7; d += 1) {
        const dateISO = addDaysISO(startGridISO, w * 7 + d);
        const isFuture = dateISO > todayISO;
        const mins = isFuture ? 0 : dailyMap.get(dateISO)?.minutes ?? 0;
        col.push({
          dateISO,
          minutes: mins,
          level: isFuture ? 0 : getIntensityLevel(mins),
          isFuture,
        });
      }
      weeks.push(col);
    }

    return weeks;
  }, [todayISO, dailyMap]);

  const monthTitle = useMemo(() => {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    return dt.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goCurrentMonth = () => {
    setViewYear(initialYear);
    setViewMonth(initialMonth);
    setSelectedDate(todayISO);
  };

  const selectedDayData = dailyMap.get(selectedDate);
  const canLogSelectedDate = selectedDate <= todayISO;

  return (
    <section
      id="heatmap-section"
      aria-labelledby="heatmap-heading"
      className="ss-card border rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="heatmap-heading"
            className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Daily Study Consistency Heatmap
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {mode === 'month'
              ? `${monthGrid.activeDays} of ${monthGrid.daysInMonth} days studied · ${formatMinutesToDuration(monthGrid.totalMinutes)} in ${monthTitle}`
              : 'Rolling 12-week study activity matrix'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 ss-surface-muted border rounded-lg">
            <button
              type="button"
              onClick={() => setMode('month')}
              style={
                mode === 'month'
                  ? { backgroundColor: 'var(--ss-card)' }
                  : undefined
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'month'
                  ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Month View
            </button>
            <button
              type="button"
              onClick={() => setMode('quarter')}
              style={
                mode === 'quarter'
                  ? { backgroundColor: 'var(--ss-card)' }
                  : undefined
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'quarter'
                  ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              12-Week Grid
            </button>
          </div>
        </div>
      </div>

      {mode === 'month' ? (
        <div className="space-y-3">
          {/* Month Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 min-w-[140px] text-center">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {(viewYear !== initialYear || viewMonth !== initialMonth) && (
              <button
                type="button"
                onClick={goCurrentMonth}
                className="min-h-[36px] px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                This Month
              </button>
            )}
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-medium text-slate-500 dark:text-slate-400 py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Cells */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthGrid.cells.map((cell, idx) => {
              if (!cell.dateISO || cell.dayNum === null) {
                return (
                  <div
                    key={`pad-${idx}`}
                    className="aspect-square sm:aspect-auto sm:h-11 rounded-lg bg-transparent"
                  />
                );
              }
              const isSelected = selectedDate === cell.dateISO;
              const isToday = cell.dateISO === todayISO;
              const isFuture = cell.dateISO > todayISO;

              return (
                <button
                  key={cell.dateISO}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateISO!)}
                  title={`${cell.dateISO}: ${cell.minutes} minutes`}
                  aria-label={`${cell.dateISO}, ${cell.minutes} minutes studied`}
                  style={{
                    backgroundColor: getHeatBackground(cell.level),
                  }}
                  className={`aspect-square sm:aspect-auto sm:h-11 rounded-lg flex flex-col items-center justify-center transition-transform active:scale-95 relative ${
                    isSelected
                      ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                      : isToday
                        ? 'ring-1 ring-slate-400 dark:ring-slate-500'
                        : ''
                  } ${isFuture ? 'opacity-45' : ''}`}
                >
                  <span
                    className={`text-xs font-mono-tabular font-semibold ${
                      cell.level >= 3
                        ? 'text-white'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {cell.minutes > 0 && (
                    <span
                      className={`hidden sm:block text-[10px] font-mono-tabular leading-none mt-0.5 ${
                        cell.level >= 3
                          ? 'text-white/90'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cell.minutes}m
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* 12-Week GitHub-Style Matrix */
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex items-start gap-2 min-w-full sm:min-w-0">
            <div className="grid grid-rows-7 gap-1.5 pt-0.5 pr-1 text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
              {WEEKDAYS.map((w, idx) => (
                <div key={w} className="h-5 flex items-center">
                  {idx % 2 === 1 ? w : ''}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-12 gap-1.5 flex-1 max-w-2xl">
              {quarterColumns.map((week, wIdx) => (
                <div key={`w-${wIdx}`} className="grid grid-rows-7 gap-1.5">
                  {week.map((day) => {
                    const isSelected = selectedDate === day.dateISO;
                    return (
                      <button
                        key={day.dateISO}
                        type="button"
                        disabled={day.isFuture}
                        onClick={() => setSelectedDate(day.dateISO)}
                        title={`${day.dateISO}: ${day.minutes} minutes`}
                        aria-label={`${day.dateISO}, ${day.minutes} minutes studied`}
                        style={{
                          backgroundColor: getHeatBackground(day.level),
                        }}
                        className={`w-full aspect-square max-w-[24px] min-w-[16px] rounded-sm transition-transform ${
                          day.isFuture
                            ? 'opacity-30 cursor-default'
                            : 'hover:scale-110'
                        } ${
                          isSelected
                            ? 'ring-2 ring-slate-900 dark:ring-white'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Legend + Selected Day Details */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-slate-100 font-mono-tabular">
            {formatDisplayDate(selectedDate)} ({selectedDate})
          </span>
          <span aria-hidden="true">·</span>
          {selectedDayData && selectedDayData.minutes > 0 ? (
            <span className="tabular-nums">
              {formatMinutesToDuration(selectedDayData.minutes)} across{' '}
              {selectedDayData.sessions.length}{' '}
              {selectedDayData.sessions.length === 1 ? 'session' : 'sessions'} (
              {Array.from(
                new Set(selectedDayData.sessions.map((s) => s.subject)),
              ).join(', ')}
              )
              {selectedDayData.spent > 0
                ? ` · ${formatCurrency(selectedDayData.spent, currency)} spent`
                : ''}
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              No study logged on this day
            </span>
          )}
          {canLogSelectedDate && (
            <button
              type="button"
              onClick={() => onLogForDate(selectedDate)}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:underline ml-1"
              style={{ color: 'var(--ss-accent-text)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Log for this day
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="w-3.5 h-3.5 rounded-xs border border-slate-200/70 dark:border-slate-700/70"
              style={{ backgroundColor: getHeatBackground(lvl) }}
              title={
                lvl === 0
                  ? '0 min'
                  : lvl === 1
                    ? '1–29 min'
                    : lvl === 2
                      ? '30–59 min'
                      : lvl === 3
                        ? '60–119 min'
                        : '120+ min'
              }
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
};
