import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ConfidenceLevel, StudySession } from '../types/study';
import { getTodayISO, validateSessionDate } from '../utils/dateUtils';
import { SPEND_CATEGORIES, SUGGESTED_SUBJECTS } from '../utils/storage';

interface SessionFormModalProps {
  isOpen: boolean;
  editingSession: StudySession | null;
  prefillDate?: string;
  prefillSubject?: string;
  prefillMinutes?: number;
  prefillTopic?: string;
  pomodoroBannerMinutes?: number | null;
  existingSubjects: string[];
  currency?: string;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceLevel;
    moneySpent: number;
    spendCategory?: string;
  }) => void;
}

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  1: 'Struggling',
  2: 'Shaky',
  3: 'Moderate',
  4: 'Solid',
  5: 'Mastered',
};

export const SessionFormModal: React.FC<SessionFormModalProps> = ({
  isOpen,
  editingSession,
  prefillDate,
  prefillSubject,
  prefillMinutes,
  prefillTopic,
  pomodoroBannerMinutes,
  existingSubjects,
  currency = '₹',
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState(getTodayISO());
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [minutesInput, setMinutesInput] = useState('45');
  const [moneyInput, setMoneyInput] = useState('');
  const [spendCategory, setSpendCategory] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel>(3);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    if (editingSession) {
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setTopic(editingSession.topic);
      setMinutesInput(String(editingSession.minutes));
      setMoneyInput(
        editingSession.moneySpent && editingSession.moneySpent > 0
          ? String(editingSession.moneySpent)
          : '',
      );
      setSpendCategory(editingSession.spendCategory ?? '');
      setConfidence(editingSession.confidence);
    } else {
      setDate(prefillDate ?? getTodayISO());
      setSubject(prefillSubject ?? '');
      setTopic(prefillTopic ?? '');
      setMinutesInput(prefillMinutes ? String(prefillMinutes) : '45');
      setMoneyInput('');
      setSpendCategory('');
      setConfidence(3);
    }
    setErrors({});
  }, [
    isOpen,
    editingSession,
    prefillDate,
    prefillSubject,
    prefillMinutes,
    prefillTopic,
  ]);

  if (!isOpen) return null;

  const subjectQuickPicks = Array.from(
    new Set([...existingSubjects, ...SUGGESTED_SUBJECTS]),
  ).slice(0, 8);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const dateErr = validateSessionDate(date);
    if (dateErr) nextErrors.date = dateErr;

    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      nextErrors.subject = 'Please enter a subject name.';
    } else if (trimmedSubject.length > 50) {
      nextErrors.subject = 'Subject name must be 50 characters or fewer.';
    }

    const rawMinutes = minutesInput.trim();
    const parsedMinutes = Number(rawMinutes);
    if (!rawMinutes) {
      nextErrors.minutes = 'Please enter minutes studied.';
    } else if (!Number.isFinite(parsedMinutes) || parsedMinutes <= 0) {
      nextErrors.minutes = 'Minutes studied must be a positive number.';
    } else if (parsedMinutes > 1440) {
      nextErrors.minutes = 'A single session cannot exceed 1,440 minutes (24 hours).';
    } else if (!Number.isInteger(parsedMinutes)) {
      nextErrors.minutes = 'Please enter a whole number of minutes.';
    }

    const rawMoney = moneyInput.trim();
    let parsedMoney = 0;
    if (rawMoney !== '') {
      const n = Number(rawMoney);
      if (!Number.isFinite(n) || n < 0) {
        nextErrors.moneySpent = 'Amount spent cannot be negative.';
      } else if (n > 1_000_000) {
        nextErrors.moneySpent = 'Amount spent must be 1,000,000 or less.';
      } else {
        parsedMoney = Math.round(n * 100) / 100;
      }
    }

    if (![1, 2, 3, 4, 5].includes(confidence)) {
      nextErrors.confidence = 'Choose a confidence rating from 1 to 5.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setShakeKey((k) => k + 1);
      return;
    }

    onSave({
      id: editingSession?.id,
      date: date.trim(),
      subject: trimmedSubject,
      topic: topic.trim(),
      minutes: parsedMinutes,
      confidence,
      moneySpent: parsedMoney,
      spendCategory:
        parsedMoney > 0 && spendCategory.trim()
          ? spendCategory.trim()
          : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div
        key={shakeKey}
        className={`w-full sm:max-w-lg ss-card border rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto ${
          shakeKey > 0 ? 'animate-shake' : 'animate-modal-in'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b ss-card sticky top-0 z-10">
          <h2
            id="session-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingSession ? 'Edit Study Session' : 'Log Study Session'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          {!editingSession && pomodoroBannerMinutes && pomodoroBannerMinutes > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
              Pomodoro finished! Pre-filled with{' '}
              <span className="font-semibold font-mono-tabular">
                {pomodoroBannerMinutes} min
              </span>{' '}
              elapsed — pick a subject and confidence rating to save to your study history.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="session-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Date <span className="text-red-500">*</span>
              </label>
              <input
                id="session-date"
                type="date"
                max={getTodayISO()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
                }}
                className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.date
                    ? 'border-red-500'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
              {errors.date && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="session-minutes"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Minutes studied <span className="text-red-500">*</span>
              </label>
              <input
                id="session-minutes"
                type="number"
                min={1}
                max={1440}
                step={1}
                inputMode="numeric"
                placeholder="e.g. 45"
                value={minutesInput}
                onChange={(e) => {
                  setMinutesInput(e.target.value);
                  if (errors.minutes)
                    setErrors((prev) => ({ ...prev, minutes: '' }));
                }}
                className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.minutes
                    ? 'border-red-500'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
              {errors.minutes && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.minutes}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="session-subject"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Subject <span className="text-red-500">*</span>
            </label>
            <input
              id="session-subject"
              type="text"
              placeholder="e.g. Maths, Science, History"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject)
                  setErrors((prev) => ({ ...prev, subject: '' }));
              }}
              className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                errors.subject
                  ? 'border-red-500'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            />
            {errors.subject && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.subject}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {subjectQuickPicks.map((item) => {
                const active =
                  subject.trim().toLowerCase() === item.toLowerCase();
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setSubject(item);
                      if (errors.subject)
                        setErrors((prev) => ({ ...prev, subject: '' }));
                    }}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--ss-accent)',
                            borderColor: 'var(--ss-accent)',
                          }
                        : undefined
                    }
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white scale-[1.02]'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="session-topic"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Topic or focus note{' '}
              <span className="text-slate-400 dark:text-slate-500 font-normal">
                (optional)
              </span>
            </label>
            <input
              id="session-topic"
              type="text"
              maxLength={80}
              placeholder="e.g. Algebra, Chemical Equations, Past Paper 2"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="session-money-spent"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Money spent ({currency}){' '}
                <span className="text-slate-400 dark:text-slate-500 font-normal">
                  (optional)
                </span>
              </label>
              <input
                id="session-money-spent"
                type="number"
                min={0}
                max={1000000}
                step="any"
                inputMode="decimal"
                placeholder="0"
                value={moneyInput}
                onChange={(e) => {
                  setMoneyInput(e.target.value);
                  if (errors.moneySpent) {
                    setErrors((prev) => ({ ...prev, moneySpent: '' }));
                  }
                }}
                className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                  errors.moneySpent
                    ? 'border-red-500'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              />
              {errors.moneySpent && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.moneySpent}
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[50, 100, 250].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      const current = Number(moneyInput);
                      const base =
                        Number.isFinite(current) && current > 0 ? current : 0;
                      setMoneyInput(String(Math.round((base + amt) * 100) / 100));
                      if (errors.moneySpent) {
                        setErrors((prev) => ({ ...prev, moneySpent: '' }));
                      }
                    }}
                    className="px-2 py-0.5 text-[11px] font-mono-tabular font-medium rounded-md border bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all"
                  >
                    +{currency}
                    {amt}
                  </button>
                ))}
                {moneyInput.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoneyInput('');
                      setErrors((prev) => ({ ...prev, moneySpent: '' }));
                    }}
                    className="px-2 py-0.5 text-[11px] font-medium rounded-md border bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="session-spend-category"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Spend category{' '}
                <span className="text-slate-400 dark:text-slate-500 font-normal">
                  (optional)
                </span>
              </label>
              <select
                id="session-spend-category"
                value={spendCategory}
                onChange={(e) => setSpendCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">None / Not specified</option>
                {SPEND_CATEGORIES.map((cat) => (
                  <option
                    key={cat}
                    value={cat}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {cat}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                Books, tuition, mock tests, stationery, or snacks.
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Confidence rating <span className="text-red-500">*</span>
              </span>
              <span
                key={confidence}
                className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums animate-value-bump"
              >
                {confidence}/5 — {CONFIDENCE_LABELS[confidence]}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((level) => {
                const selected = confidence === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setConfidence(level)}
                    style={
                      selected
                        ? {
                            backgroundColor: 'var(--ss-accent)',
                            borderColor: 'var(--ss-accent)',
                          }
                        : undefined
                    }
                    className={`min-h-[44px] rounded-lg border text-sm font-semibold tabular-nums transition-all active:scale-95 ${
                      selected
                        ? 'text-white scale-[1.02]'
                        : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
            {errors.confidence && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.confidence}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ backgroundColor: 'var(--ss-accent)' }}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {editingSession ? 'Save Changes' : 'Save Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
