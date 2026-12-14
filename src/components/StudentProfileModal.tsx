import React, { useEffect, useState } from 'react';
import { User, X } from 'lucide-react';
import { StudentProfile } from '../types/study';
import { CURRENCY_OPTIONS } from '../utils/storage';

interface StudentProfileModalProps {
  isOpen: boolean;
  profile: StudentProfile;
  onClose: () => void;
  onSave: (nextProfile: StudentProfile) => void;
}

const CLASS_OPTIONS = [
  'Class 1–5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'College / University',
  'Competitive Exams',
];

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(profile.name);
  const [classLevel, setClassLevel] = useState(profile.classLevel);
  const [targetGoal, setTargetGoal] = useState(profile.targetGoal);
  const [focusStream, setFocusStream] = useState(profile.focusStream);
  const [schoolOrTrack, setSchoolOrTrack] = useState(profile.schoolOrTrack);
  const [dailyTarget, setDailyTarget] = useState(
    String(profile.dailyTargetMinutes),
  );
  const [currency, setCurrency] = useState(profile.currency || '₹');
  const [sleepTarget, setSleepTarget] = useState(
    String(profile.sleepTargetHours),
  );
  const [waterTarget, setWaterTarget] = useState(
    String(profile.waterTargetGlasses),
  );
  const [physicalTarget, setPhysicalTarget] = useState(
    String(profile.physicalTargetMinutes),
  );
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setName(profile.name);
    setClassLevel(profile.classLevel);
    setTargetGoal(profile.targetGoal);
    setFocusStream(profile.focusStream);
    setSchoolOrTrack(profile.schoolOrTrack);
    setDailyTarget(String(profile.dailyTargetMinutes));
    setCurrency(profile.currency || '₹');
    setSleepTarget(String(profile.sleepTargetHours));
    setWaterTarget(String(profile.waterTargetGlasses));
    setPhysicalTarget(String(profile.physicalTargetMinutes));
    setError('');
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Please enter your student name.');
      setShakeKey((k) => k + 1);
      return;
    }
    const mins = Number(dailyTarget.trim());
    if (!Number.isFinite(mins) || mins < 10 || mins > 720) {
      setError('Daily study target must be between 10 and 720 minutes.');
      setShakeKey((k) => k + 1);
      return;
    }
    const sleepHrs = Number(sleepTarget.trim());
    if (!Number.isFinite(sleepHrs) || sleepHrs < 4 || sleepHrs > 14) {
      setError('Daily sleep target must be between 4 and 14 hours.');
      setShakeKey((k) => k + 1);
      return;
    }
    const waterGls = Number(waterTarget.trim());
    if (!Number.isFinite(waterGls) || waterGls < 2 || waterGls > 20) {
      setError('Daily water target must be between 2 and 20 glasses.');
      setShakeKey((k) => k + 1);
      return;
    }
    const physMins = Number(physicalTarget.trim());
    if (!Number.isFinite(physMins) || physMins < 5 || physMins > 300) {
      setError('Daily physical activity goal must be between 5 and 300 minutes.');
      setShakeKey((k) => k + 1);
      return;
    }
    onSave({
      name: cleanName,
      classLevel: classLevel.trim() || 'Class 10',
      targetGoal: targetGoal.trim() || 'Term Exam Prep',
      focusStream: focusStream.trim() || 'Core Subjects',
      schoolOrTrack: schoolOrTrack.trim() || 'Academic Track',
      dailyTargetMinutes: Math.round(mins),
      currency: currency || '₹',
      sleepTargetHours: Math.round(sleepHrs * 2) / 2,
      waterTargetGlasses: Math.round(waterGls),
      physicalTargetMinutes: Math.round(physMins),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div
        key={shakeKey}
        className={`w-full sm:max-w-lg ss-card border rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[92vh] overflow-y-auto ${
          shakeKey > 0 ? 'animate-shake' : 'animate-modal-in'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b ss-card sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--ss-accent)' }}
            >
              <User className="w-4 h-4" />
            </div>
            <h2
              id="profile-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Student Information
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close student info modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Student Name <span className="text-red-500">*</span>
              </label>
              <input
                id="student-name"
                type="text"
                maxLength={40}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Riya"
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-class"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Class / Grade
              </label>
              <select
                id="student-class"
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CLASS_OPTIONS.map((cls) => (
                  <option
                    key={cls}
                    value={cls}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label
                htmlFor="student-goal"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Target Exam / Goal
              </label>
              <input
                id="student-goal"
                type="text"
                maxLength={60}
                value={targetGoal}
                onChange={(e) => setTargetGoal(e.target.value)}
                placeholder="e.g. Board & Term Exam Prep"
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-daily-target"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Daily Target (mins)
              </label>
              <input
                id="student-daily-target"
                type="number"
                min={10}
                max={720}
                step={5}
                value={dailyTarget}
                onChange={(e) => {
                  setDailyTarget(e.target.value);
                  setError('');
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-currency"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Spend Currency
              </label>
              <select
                id="student-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option
                    key={opt.symbol}
                    value={opt.symbol}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-stream"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Focus Subjects
              </label>
              <input
                id="student-stream"
                type="text"
                maxLength={60}
                value={focusStream}
                onChange={(e) => setFocusStream(e.target.value)}
                placeholder="e.g. Maths & Science"
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-track"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Academic Track
              </label>
              <input
                id="student-track"
                type="text"
                maxLength={60}
                value={schoolOrTrack}
                onChange={(e) => setSchoolOrTrack(e.target.value)}
                placeholder="e.g. Science & Core Track"
                className="w-full min-h-[44px] px-3 py-2 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 space-y-2.5">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Daily Personal Wellness Targets
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="student-sleep-target"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Sleep (hours)
                </label>
                <input
                  id="student-sleep-target"
                  type="number"
                  min={4}
                  max={14}
                  step={0.5}
                  value={sleepTarget}
                  onChange={(e) => {
                    setSleepTarget(e.target.value);
                    setError('');
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label
                  htmlFor="student-water-target"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Water (glasses)
                </label>
                <input
                  id="student-water-target"
                  type="number"
                  min={2}
                  max={20}
                  step={1}
                  value={waterTarget}
                  onChange={(e) => {
                    setWaterTarget(e.target.value);
                    setError('');
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label
                  htmlFor="student-physical-target"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Physical (mins)
                </label>
                <input
                  id="student-physical-target"
                  type="number"
                  min={5}
                  max={300}
                  step={5}
                  value={physicalTarget}
                  onChange={(e) => {
                    setPhysicalTarget(e.target.value);
                    setError('');
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm ss-surface-muted border rounded-lg text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200/60 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 ss-surface-muted border rounded-lg hover:opacity-85 transition-opacity"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ backgroundColor: 'var(--ss-accent)' }}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              Save Info
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
