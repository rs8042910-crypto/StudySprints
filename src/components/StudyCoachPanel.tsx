import React, { useState } from 'react';
import { BookOpen, Loader2, RotateCcw, Send } from 'lucide-react';
import { ExamCountdown, StudyDashboardStats } from '../types/study';

interface StudyCoachPanelProps {
  stats: StudyDashboardStats;
  exams: ExamCountdown[];
  studentName?: string;
  defaultClassLevel?: string;
  currency?: string;
}

interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const CLASS_LEVELS = [
  'Any Class (Auto)',
  'Class 1–5',
  'Class 6–8',
  'Class 9–10',
  'Class 11–12',
  'College / University',
  'Competitive Exams',
];

const QUICK_PROMPTS = [
  'Give me a 3-day revision plan based on my study logs',
  'Explain Photosynthesis step by step for Class 10',
  'Quiz me with 3 practice questions on Quadratic Equations',
  'How should I improve my weakest subject right now?',
];

function mapStudentClassToCoachLevel(cls?: string): string {
  if (!cls) return 'Any Class (Auto)';
  const normalized = cls.trim();
  if (CLASS_LEVELS.includes(normalized)) return normalized;
  if (/^(Class [1-5])$/.test(normalized)) return 'Class 1–5';
  if (/^(Class [6-8])$/.test(normalized)) return 'Class 6–8';
  if (/^(Class 9|Class 10)$/.test(normalized)) return 'Class 9–10';
  if (/^(Class 11|Class 12)$/.test(normalized)) return 'Class 11–12';
  return 'Any Class (Auto)';
}

export const StudyCoachPanel: React.FC<StudyCoachPanelProps> = ({
  stats,
  exams,
  studentName = 'Riya',
  defaultClassLevel,
  currency = '₹',
}) => {
  const [classLevel, setClassLevel] = useState<string>(() =>
    mapStudentClassToCoachLevel(defaultClassLevel),
  );
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const askCoach = async (promptText: string) => {
    const cleanPrompt = promptText.trim() || QUICK_PROMPTS[0];
    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanPrompt,
    };

    const historyForApi = messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleanPrompt,
          classLevel,
          history: historyForApi,
          summary: {
            studentName,
            currency,
            last7Hours: stats.last7Hours,
            weeklyGoalHours: stats.weeklyGoalHours,
            remainingHours: stats.remainingHours,
            streakDays: stats.streakDays,
            totalMoneySpent: stats.totalMoneySpent,
            last7MoneySpent: stats.last7MoneySpent,
            weakestSubject: stats.weakestSubject
              ? {
                  subject: stats.weakestSubject.subject,
                  avgConfidence: stats.weakestSubject.avgConfidence,
                  last7Minutes: stats.weakestSubject.last7Minutes,
                }
              : null,
            subjects: stats.subjectBreakdown.map((s) => ({
              subject: s.subject,
              last7Minutes: s.last7Minutes,
              totalMoneySpent: s.totalMoneySpent,
              avgConfidence: s.avgConfidence,
              daysSinceLastStudied: s.daysSinceLastStudied,
            })),
            upcomingExams: exams.map((e) => ({
              subject: e.subject,
              title: e.title,
              date: e.date,
            })),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not reach the AI Study Coach.');
      }

      const assistantMsg: CoachMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.advice || '',
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Study coach is currently unavailable. Your local tracker still works offline.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    askCoach(question);
  };

  return (
    <section
      id="coach-section"
      aria-labelledby="coach-heading"
      className="ss-card border rounded-xl p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="coach-heading"
            className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Study Tutor &amp; Planner
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ask anything about any subject or class — concepts, practice quizzes, homework help, or study plans
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 ss-surface-muted border rounded-lg">
            <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Select class or grade level"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value)}
              className="text-xs font-medium bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none py-1"
            >
              {CLASS_LEVELS.map((lvl) => (
                <option
                  key={lvl}
                  value={lvl}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError('');
              }}
              className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => askCoach(prompt)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 active:scale-95 disabled:opacity-50 transition-all text-left"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Multi-turn Conversation History */}
      {messages.length > 0 && (
        <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`animate-data-enter p-3.5 rounded-xl border text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'ss-surface-muted text-slate-900 dark:text-slate-100 ml-6 sm:ml-12'
                  : 'ss-card text-slate-800 dark:text-slate-200 mr-2 sm:mr-8'
              }`}
            >
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {msg.role === 'user' ? 'You' : 'StudySprint Coach'}
              </p>
              <div className="whitespace-pre-line">{msg.text}</div>
            </div>
          ))}
        </div>
      )}

      {/* Ask Form */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          aria-label="Ask AI study coach"
          placeholder="Ask any question for any class (e.g. Explain Newton's 2nd Law for Class 9, or quiz me on History)..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="flex-1 min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          style={{ backgroundColor: 'var(--ss-accent)' }}
          className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white rounded-xl hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Thinking...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Ask Coach
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="animate-data-enter p-3.5 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl">
          {error}
        </div>
      )}
    </section>
  );
};
