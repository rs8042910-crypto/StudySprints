import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { StudySession } from '../types/study';
import {
  addDaysISO,
  formatCurrency,
  formatDisplayDate,
  formatMinutesToDuration,
  getTodayISO,
} from '../utils/dateUtils';
import { sortSessionsNewestFirst } from '../utils/studyAnalytics';

interface SessionHistoryProps {
  sessions: StudySession[];
  currency?: string;
  highlightSessionId?: string | null;
  onEdit: (session: StudySession) => void;
  onDelete: (id: string) => void;
  onAddFirst: () => void;
  onResetSampleData: () => void;
  onClearAll: () => void;
}

type SortKey = 'date' | 'minutes' | 'moneySpent' | 'confidence';
type SortDir = 'asc' | 'desc';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  sessions,
  currency = '₹',
  highlightSessionId = null,
  onEdit,
  onDelete,
  onAddFirst,
  onResetSampleData,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const todayISO = getTodayISO();

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      const key = s.subject.trim().toLowerCase();
      if (!map.has(key)) map.set(key, s.subject.trim());
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [sessions]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      if ((s.moneySpent ?? 0) > 0 && s.spendCategory?.trim()) {
        set.add(s.spendCategory.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = sortSessionsNewestFirst(sessions).filter((s) => {
      if (
        subjectFilter !== 'ALL' &&
        s.subject.trim().toLowerCase() !== subjectFilter.toLowerCase()
      ) {
        return false;
      }
      const spent = s.moneySpent ?? 0;
      if (categoryFilter === 'WITH_SPEND' && spent <= 0) {
        return false;
      }
      if (
        categoryFilter !== 'ALL' &&
        categoryFilter !== 'WITH_SPEND' &&
        (s.spendCategory ?? '').trim().toLowerCase() !==
          categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (dateFrom && s.date < dateFrom) return false;
      if (dateTo && s.date > dateTo) return false;
      if (q) {
        const hay =
          `${s.subject} ${s.topic} ${s.spendCategory ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortKey === 'date' && sortDir === 'desc') {
      return base;
    }

    return [...base].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') {
        cmp = a.date.localeCompare(b.date);
        if (cmp === 0) cmp = a.createdAt - b.createdAt;
      } else if (sortKey === 'minutes') {
        cmp = a.minutes - b.minutes;
      } else if (sortKey === 'moneySpent') {
        cmp = (a.moneySpent ?? 0) - (b.moneySpent ?? 0);
      } else {
        cmp = a.confidence - b.confidence;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    sessions,
    searchQuery,
    subjectFilter,
    categoryFilter,
    dateFrom,
    dateTo,
    sortKey,
    sortDir,
  ]);

  const filteredMinutes = filteredSessions.reduce((acc, s) => acc + s.minutes, 0);
  const filteredMoneySpent =
    Math.round(
      filteredSessions.reduce((acc, s) => acc + (s.moneySpent ?? 0), 0) * 100,
    ) / 100;
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    subjectFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    dateFrom !== '' ||
    dateTo !== '';

  const applyPresetRange = (days: number | null) => {
    if (days === null) {
      setDateFrom('');
      setDateTo('');
    } else {
      setDateFrom(addDaysISO(todayISO, -(days - 1)));
      setDateTo(todayISO);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSubjectFilter('ALL');
    setCategoryFilter('ALL');
    setDateFrom('');
    setDateTo('');
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 opacity-50" />;
    return sortDir === 'desc' ? (
      <ArrowDown className="w-3 h-3" />
    ) : (
      <ArrowUp className="w-3 h-3" />
    );
  };

  const handleExportCsv = () => {
    if (filteredSessions.length === 0) return;
    const headers = [
      'Date',
      'Subject',
      'Topic',
      'Minutes',
      `Money Spent (${currency})`,
      'Spend Category',
      'Confidence (1-5)',
    ];
    const rows = filteredSessions.map((s) => [
      escapeCsvCell(s.date),
      escapeCsvCell(s.subject),
      escapeCsvCell(s.topic),
      escapeCsvCell(s.minutes),
      escapeCsvCell(s.moneySpent ?? 0),
      escapeCsvCell(s.spendCategory ?? ''),
      escapeCsvCell(s.confidence),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studysprint-log-${todayISO}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="history-section"
      aria-labelledby="history-heading"
      className="ss-card border rounded-xl overflow-hidden"
    >
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="history-heading"
              className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Study &amp; Expense Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {filteredSessions.length}{' '}
              {filteredSessions.length === 1 ? 'session' : 'sessions'} ·{' '}
              {formatMinutesToDuration(filteredMinutes)} total ·{' '}
              {formatCurrency(filteredMoneySpent, currency)} spent
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filteredSessions.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
            {sessions.length > 0 && !confirmClearAll && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
              >
                Clear All
              </button>
            )}
            {confirmClearAll && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="min-h-[34px] px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onResetSampleData}
              className="min-h-[34px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Load Demo Data
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search study sessions"
              placeholder="Search subject, topic, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 text-xs sm:text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Subjects</option>
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by spend category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 text-xs sm:text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Expenses</option>
              <option value="WITH_SPEND">With Spend Only</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 grid grid-cols-2 gap-2">
            <input
              type="date"
              aria-label="Filter from date"
              value={dateFrom}
              max={todayISO}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 text-xs ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="date"
              aria-label="Filter to date"
              value={dateTo}
              max={todayISO}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full min-h-[40px] px-2.5 py-1.5 text-xs ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Quick Date Range Segmented Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-0.5 ss-surface-muted border rounded-lg">
            <button
              type="button"
              onClick={() => applyPresetRange(null)}
              style={
                !dateFrom && !dateTo
                  ? { backgroundColor: 'var(--ss-card)' }
                  : undefined
              }
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !dateFrom && !dateTo
                  ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Dates
            </button>
            <button
              type="button"
              onClick={() => applyPresetRange(7)}
              style={
                dateFrom === addDaysISO(todayISO, -6) && dateTo === todayISO
                  ? { backgroundColor: 'var(--ss-card)' }
                  : undefined
              }
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                dateFrom === addDaysISO(todayISO, -6) && dateTo === todayISO
                  ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => applyPresetRange(30)}
              style={
                dateFrom === addDaysISO(todayISO, -29) && dateTo === todayISO
                  ? { backgroundColor: 'var(--ss-card)' }
                  : undefined
              }
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                dateFrom === addDaysISO(todayISO, -29) && dateTo === todayISO
                  ? 'text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Last 30 Days
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              style={{ color: 'var(--ss-accent-text)' }}
              className="text-xs font-medium hover:underline whitespace-nowrap"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State or Records */}
      {sessions.length === 0 ? (
        <div className="mx-5 mb-5 py-12 px-4 text-center border border-dashed ss-divider rounded-xl">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No study sessions logged yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Add your first study session to see weekly progress, subject breakdowns, spending, and date-based alerts.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddFirst}
              style={{ backgroundColor: 'var(--ss-accent)' }}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Log First Session
            </button>
            <button
              type="button"
              onClick={onResetSampleData}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity"
            >
              Load Demo Data
            </button>
          </div>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="mx-5 mb-5 py-10 px-4 text-center border border-dashed ss-divider rounded-xl">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No sessions match your current filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            style={{ color: 'var(--ss-accent-text)' }}
            className="mt-3 min-h-[36px] px-4 py-1.5 text-xs font-semibold ss-surface-muted border rounded-lg hover:opacity-90 transition-opacity"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Sortable Ledger Table */}
          <div className="hidden md:block overflow-x-auto border-t ss-divider">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b ss-divider text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-5 pr-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      Date {renderSortIcon('date')}
                    </button>
                  </th>
                  <th className="py-2.5 pr-4">Subject &amp; Topic</th>
                  <th className="py-2.5 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('minutes')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      Duration {renderSortIcon('minutes')}
                    </button>
                  </th>
                  <th className="py-2.5 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('moneySpent')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      Spent {renderSortIcon('moneySpent')}
                    </button>
                  </th>
                  <th className="py-2.5 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('confidence')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      Confidence {renderSortIcon('confidence')}
                    </button>
                  </th>
                  <th className="py-2.5 pl-2 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y ss-divider text-sm">
                {filteredSessions.map((session) => {
                  const isConfirming = confirmDeleteId === session.id;
                  const spent = session.moneySpent ?? 0;
                  const isHighlighted = session.id === highlightSessionId;
                  return (
                    <tr
                      key={session.id}
                      className={`hover:bg-slate-50/70 dark:hover:bg-white/[0.025] transition-colors ${
                        isHighlighted ? 'animate-data-enter animate-row-highlight' : ''
                      }`}
                    >
                      <td className="py-3 pl-5 pr-4 whitespace-nowrap font-mono-tabular text-slate-700 dark:text-slate-300">
                        <div className="text-xs font-medium">
                          {formatDisplayDate(session.date)}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {session.date}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {session.subject}
                        </div>
                        {session.topic && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {session.topic}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right whitespace-nowrap font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                        {session.minutes} min
                      </td>
                      <td className="py-3 pr-4 text-right whitespace-nowrap font-mono-tabular">
                        {spent > 0 ? (
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {formatCurrency(spent, currency)}
                            </div>
                            {session.spendCategory && (
                              <div className="text-[11px] text-slate-400 dark:text-slate-500">
                                {session.spendCategory}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right whitespace-nowrap font-mono-tabular">
                        <span
                          className={`font-semibold ${
                            session.confidence <= 2
                              ? 'text-amber-700 dark:text-amber-400'
                              : session.confidence >= 4
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {session.confidence}/5
                        </span>
                      </td>
                      <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(session.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(session)}
                              aria-label={`Edit ${session.subject} session`}
                              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(session.id)}
                              aria-label={`Delete ${session.subject} session`}
                              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y ss-divider border-t ss-divider px-5">
            {filteredSessions.map((session) => {
              const isConfirming = confirmDeleteId === session.id;
              const spent = session.moneySpent ?? 0;
              const isHighlighted = session.id === highlightSessionId;
              return (
                <div
                  key={session.id}
                  className={`py-3.5 space-y-2 rounded-lg px-2 -mx-2 ${
                    isHighlighted ? 'animate-data-enter animate-row-highlight' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {session.subject}
                        {session.topic ? ` · ${session.topic}` : ''}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                        {formatDisplayDate(session.date)} ({session.date}) ·{' '}
                        {session.minutes}m · Confidence {session.confidence}/5
                        {spent > 0
                          ? ` · ${formatCurrency(spent, currency)}${
                              session.spendCategory
                                ? ` (${session.spendCategory})`
                                : ''
                            }`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(session.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(session)}
                          className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(session.id)}
                          className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
