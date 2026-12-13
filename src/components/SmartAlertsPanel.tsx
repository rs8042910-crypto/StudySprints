import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Info,
  Pencil,
  Play,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { SmartAlert } from '../types/study';

interface SmartAlertsPanelProps {
  alerts: SmartAlert[];
  onQuickLogSubject: (subject?: string) => void;
  onEditGoal?: () => void;
  onOpenFocus?: () => void;
}

type AlertFilter = 'all' | 'pace' | 'dates' | 'focus';

export const SmartAlertsPanel: React.FC<SmartAlertsPanelProps> = ({
  alerts,
  onQuickLogSubject,
  onEditGoal,
  onOpenFocus,
}) => {
  const [filter, setFilter] = useState<AlertFilter>('all');
  const [expanded, setExpanded] = useState(false);

  const filteredAlerts = useMemo(() => {
    if (filter === 'all') return alerts;
    if (filter === 'pace') {
      return alerts.filter((a) => a.kind === 'goal' || a.kind === 'momentum');
    }
    if (filter === 'dates') {
      return alerts.filter(
        (a) => a.kind === 'inactivity' || a.kind === 'exam' || a.kind === 'streak',
      );
    }
    return alerts.filter(
      (a) => a.kind === 'confidence' || a.kind === 'exam' || a.kind === 'streak',
    );
  }, [alerts, filter]);

  if (alerts.length === 0) return null;

  const visibleAlerts = expanded ? filteredAlerts : filteredAlerts.slice(0, 3);
  const hiddenCount = Math.max(0, filteredAlerts.length - visibleAlerts.length);

  return (
    <section
      aria-labelledby="smart-alerts-heading"
      className="ss-card border rounded-xl overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b ss-divider flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="smart-alerts-heading"
            className="text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Pace &amp; Date Insights
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            Live deadline math, inactivity gaps, exam prep targets · {alerts.length}{' '}
            {alerts.length === 1 ? 'active' : 'active'}
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 ss-surface-muted border rounded-lg overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pace', label: 'Goal & Pace' },
              { id: 'dates', label: 'Dates & Gaps' },
              { id: 'focus', label: 'Exams & Focus' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              style={
                filter === tab.id
                  ? { backgroundColor: 'var(--ss-card)' }
                  : undefined
              }
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredAlerts.length === 0 ? (
        <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
          No alerts in this category right now. Switch to “All” to inspect every active date and pace calculation.
        </div>
      ) : (
        <div className="divide-y ss-divider">
          {visibleAlerts.map((alert) => {
            const isWarning = alert.severity === 'warning';
            const isSuccess = alert.severity === 'success';

            const severityColor = isWarning
              ? 'text-amber-600 dark:text-amber-400'
              : isSuccess
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-indigo-600 dark:text-indigo-300';

            const IconComponent =
              alert.kind === 'exam' || alert.kind === 'inactivity'
                ? CalendarClock
                : alert.kind === 'streak'
                  ? Flame
                  : alert.kind === 'momentum'
                    ? TrendingUp
                    : isWarning
                      ? AlertTriangle
                      : isSuccess
                        ? CheckCircle2
                        : Info;

            return (
              <article
                key={alert.id}
                className="px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={`mt-0.5 shrink-0 ${severityColor}`}>
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </h3>
                      {alert.metricLabel && (
                        <span
                          className={`text-xs font-mono-tabular font-semibold ${severityColor}`}
                        >
                          · {alert.metricLabel}
                        </span>
                      )}
                      {alert.dateMeta && (
                        <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                          · {alert.dateMeta}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {alert.message}
                    </p>
                    {alert.formulaHint && (
                      <p className="text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500">
                        {alert.formulaHint}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-7 md:pl-0">
                  {alert.actionType === 'edit-goal' && onEditGoal && (
                    <button
                      type="button"
                      onClick={onEditGoal}
                      className="min-h-[32px] px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap inline-flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      Adjust Goal
                    </button>
                  )}

                  {alert.actionType === 'focus' && onOpenFocus && (
                    <button
                      type="button"
                      onClick={onOpenFocus}
                      className="min-h-[32px] px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" />
                      Focus Sprint
                    </button>
                  )}

                  {alert.subject && (
                    <button
                      type="button"
                      onClick={() => onQuickLogSubject(alert.subject)}
                      style={{
                        backgroundColor: 'var(--ss-accent-soft)',
                        color: 'var(--ss-accent-text)',
                      }}
                      className="min-h-[32px] px-3 py-1 text-xs font-semibold rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Log {alert.subject}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {filteredAlerts.length > 3 && (
        <div className="px-5 py-2.5 border-t ss-divider flex items-center justify-between">
          <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
            Showing {visibleAlerts.length} of {filteredAlerts.length} insights
          </span>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            style={{ color: 'var(--ss-accent-text)' }}
            className="text-xs font-semibold hover:underline inline-flex items-center gap-1"
          >
            {expanded ? (
              <>
                Show fewer <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Show {hiddenCount} more <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
