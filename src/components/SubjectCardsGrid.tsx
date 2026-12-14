import React from 'react';
import { Plus } from 'lucide-react';
import { SubjectSummary } from '../types/study';
import {
  formatCurrency,
  formatDisplayDate,
  formatMinutesToDuration,
} from '../utils/dateUtils';

interface SubjectCardsGridProps {
  subjects: SubjectSummary[];
  currency?: string;
  onQuickLogSubject: (subject?: string) => void;
  onFilterSubject?: (subject: string) => void;
}

export const SubjectCardsGrid: React.FC<SubjectCardsGridProps> = ({
  subjects,
  currency = '₹',
  onQuickLogSubject,
  onFilterSubject,
}) => {
  if (subjects.length === 0) {
    return (
      <section className="ss-card border rounded-xl p-8 text-center">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
          No subjects tracked yet
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Log your first study session to see subject confidence ratings, spending, and time breakdown.
        </p>
        <button
          type="button"
          onClick={() => onQuickLogSubject()}
          style={{ backgroundColor: 'var(--ss-accent)' }}
          className="mt-4 min-h-[38px] px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Log First Session
        </button>
      </section>
    );
  }

  const totalMinutesAll = subjects.reduce((acc, s) => acc + s.totalMinutes, 0);
  const totalSpendAll = subjects.reduce((acc, s) => acc + s.totalMoneySpent, 0);
  const avgConfidenceAll =
    subjects.reduce((acc, s) => acc + s.avgConfidence, 0) / subjects.length;

  return (
    <section aria-labelledby="subjects-grid-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="subjects-grid-heading"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Subjects Dossier
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {subjects.length} active {subjects.length === 1 ? 'subject' : 'subjects'} · Avg confidence{' '}
            {avgConfidenceAll.toFixed(1)}/5 · {formatMinutesToDuration(totalMinutesAll)} total ·{' '}
            {formatCurrency(totalSpendAll, currency)} spent
          </p>
        </div>
        <button
          type="button"
          onClick={() => onQuickLogSubject()}
          style={{ backgroundColor: 'var(--ss-accent)' }}
          className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Session
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {subjects.map((sub) => {
          const isNeglected = sub.daysSinceLastStudied >= 3;
          const sharePct =
            totalMinutesAll > 0
              ? Math.max(4, Math.round((sub.totalMinutes / totalMinutesAll) * 100))
              : 0;

          return (
            <div
              key={sub.subject}
              className="ss-card ss-card-lift border rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {sub.subject}
                    </h3>
                    {isNeglected && (
                      <span className="text-[11px] font-mono-tabular font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                        · {sub.daysSinceLastStudied}d gap
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {sub.sessionCount}{' '}
                    {sub.sessionCount === 1 ? 'session' : 'sessions'} · Last:{' '}
                    {formatDisplayDate(sub.lastStudiedDate)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickLogSubject(sub.subject)}
                  className="min-h-[32px] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Log
                </button>
              </div>

              {/* Confidence Meter */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Confidence rating
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                    {sub.avgConfidence.toFixed(1)}/5
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <span
                      key={lvl}
                      className="h-1.5 rounded-xs"
                      style={{
                        backgroundColor:
                          lvl <= Math.round(sub.avgConfidence)
                            ? sub.avgConfidence <= 2.5
                              ? '#D97706'
                              : 'var(--ss-accent)'
                            : 'var(--ss-border)',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Volume Share + Totals */}
              <div className="pt-3 border-t ss-divider space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    7d / Total ({sharePct}% share)
                  </span>
                  <button
                    type="button"
                    onClick={() => onFilterSubject?.(sub.subject)}
                    className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                  >
                    <span
                      key={`${sub.sessionCount}-${sub.totalMinutes}-${sub.totalMoneySpent}`}
                      className="animate-value-bump"
                    >
                      {formatMinutesToDuration(sub.last7Minutes)} /{' '}
                      {formatMinutesToDuration(sub.totalMinutes)}
                    </span>
                  </button>
                </div>

                <div className="w-full h-1 bg-slate-900/10 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${sharePct}%`,
                      backgroundColor: isNeglected
                        ? '#D97706'
                        : 'var(--ss-accent)',
                    }}
                  />
                </div>

                {sub.totalMoneySpent > 0 && (
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-slate-500 dark:text-slate-400">
                      Study spent (7d / Total)
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                      {formatCurrency(sub.last7MoneySpent, currency)} /{' '}
                      {formatCurrency(sub.totalMoneySpent, currency)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
