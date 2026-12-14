import React, { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { ExamCountdown, SubjectSummary } from '../types/study';
import {
  diffDays,
  formatMinutesToDuration,
  getTodayISO,
  validateExamDate,
} from '../utils/dateUtils';

interface ExamCountdownsProps {
  exams: ExamCountdown[];
  subjects?: SubjectSummary[];
  highlightExamId?: string | null;
  onAddExam: (exam: Omit<ExamCountdown, 'id'>) => void;
  onDeleteExam: (id: string) => void;
}

export const ExamCountdowns: React.FC<ExamCountdownsProps> = ({
  exams,
  subjects = [],
  highlightExamId = null,
  onAddExam,
  onDeleteExam,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const todayISO = getTodayISO();

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      setError('Enter the exam subject.');
      setShakeKey((k) => k + 1);
      return;
    }
    if (!title.trim()) {
      setError('Enter the exam title.');
      setShakeKey((k) => k + 1);
      return;
    }
    const dateErr = validateExamDate(date);
    if (dateErr) {
      setError(dateErr);
      setShakeKey((k) => k + 1);
      return;
    }
    onAddExam({
      subject: subject.trim(),
      title: title.trim(),
      date: date.trim(),
    });
    setSubject('');
    setTitle('');
    setDate('');
    setError('');
    setShowForm(false);
  };

  return (
    <div className="ss-card border rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            Exam Countdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track upcoming tests to feed smart revision reminders
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((s) => !s);
            setError('');
          }}
          style={{
            backgroundColor: 'var(--ss-accent-soft)',
            color: 'var(--ss-accent-text)',
          }}
          className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity inline-flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          {showForm ? 'Close' : 'Add Exam'}
        </button>
      </div>

      {showForm && (
        <form
          key={shakeKey}
          onSubmit={handleSubmit}
          noValidate
          className={`p-3.5 ss-surface-muted border rounded-xl space-y-3 ${
            shakeKey > 0 ? 'animate-shake' : 'animate-data-enter'
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="Subject (e.g. Science)"
              aria-label="Exam subject"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setError('');
              }}
              className="min-h-[40px] px-3 py-1.5 text-sm ss-card text-slate-900 dark:text-slate-100 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              placeholder="Exam title (e.g. Midterm)"
              aria-label="Exam title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              className="min-h-[40px] px-3 py-1.5 text-sm ss-card text-slate-900 dark:text-slate-100 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="date"
              aria-label="Exam date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setError('');
              }}
              className="min-h-[40px] px-3 py-1.5 text-sm ss-card text-slate-900 dark:text-slate-100 border rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          {error && (
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              style={{ backgroundColor: 'var(--ss-accent)' }}
              className="min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              Save Exam
            </button>
          </div>
        </form>
      )}

      {sortedExams.length === 0 ? (
        <div className="py-6 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
          <Calendar className="w-5 h-5 text-slate-400 dark:text-slate-500 mx-auto mb-1.5" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No upcoming exams added yet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {sortedExams.map((exam) => {
            const daysLeft = diffDays(todayISO, exam.date);
            const subjStat = subjects.find(
              (s) =>
                s.subject.trim().toLowerCase() ===
                exam.subject.trim().toLowerCase(),
            );
            const countdownLabel =
              daysLeft < 0
                ? `${Math.abs(daysLeft)}d ago`
                : daysLeft === 0
                  ? 'Today'
                  : `${daysLeft}d left`;

            const isHighlighted = highlightExamId === exam.id;

            return (
              <div
                key={exam.id}
                className={`py-3 px-2 -mx-2 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                  isHighlighted ? 'animate-data-enter animate-row-highlight' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {exam.subject} · {exam.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {exam.date}
                    {subjStat
                      ? ` · 7d: ${formatMinutesToDuration(subjStat.last7Minutes)} · Conf ${subjStat.avgConfidence.toFixed(1)}/5`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-semibold font-mono-tabular ${
                      daysLeft >= 0 && daysLeft <= 7
                        ? 'text-amber-700 dark:text-amber-400'
                        : daysLeft < 0
                          ? 'text-slate-400 dark:text-slate-500'
                          : ''
                    }`}
                    style={
                      daysLeft > 7
                        ? { color: 'var(--ss-accent-text)' }
                        : undefined
                    }
                  >
                    {countdownLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExam(exam.id)}
                    aria-label={`Remove ${exam.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
