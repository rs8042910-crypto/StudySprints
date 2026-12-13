import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Moon, Palette, Sun } from 'lucide-react';
import { STUDY_THEMES, StudyThemeId } from '../utils/themes';

interface ThemeSelectorDropdownProps {
  themeId: StudyThemeId;
  onChangeTheme: (nextTheme: StudyThemeId) => void;
}

export const ThemeSelectorDropdown: React.FC<ThemeSelectorDropdownProps> = ({
  themeId,
  onChangeTheme,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeTheme =
    STUDY_THEMES.find((t) => t.id === themeId) ?? STUDY_THEMES[0];
  const darkThemes = STUDY_THEMES.filter((t) => t.isDark);
  const lightThemes = STUDY_THEMES.filter((t) => !t.isDark);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleSelect = (id: StudyThemeId) => {
    onChangeTheme(id);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
          <Palette className="w-3.5 h-3.5" />
          Theme
        </span>

        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Choose workspace theme"
          onClick={() => setOpen((prev) => !prev)}
          className="min-h-[38px] px-3 py-1.5 rounded-lg ss-surface-muted border text-xs font-semibold text-slate-800 dark:text-slate-100 hover:opacity-90 transition-opacity inline-flex items-center justify-between gap-2.5 min-w-[180px]"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <span
              className="w-3.5 h-3.5 rounded-sm border border-black/15 dark:border-white/25 flex items-center justify-center shrink-0"
              style={{ backgroundColor: activeTheme.surfaceColor }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: activeTheme.swatchColor }}
              />
            </span>
            <span className="truncate">{activeTheme.label}</span>
          </span>

          <span className="inline-flex items-center gap-1 text-slate-400 shrink-0">
            {activeTheme.isDark ? (
              <Moon className="w-3 h-3" />
            ) : (
              <Sun className="w-3 h-3" />
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
            />
          </span>
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Available themes"
          className="absolute left-0 mt-1.5 w-72 sm:w-80 ss-card border rounded-xl shadow-lg p-2.5 z-40 max-h-[380px] overflow-y-auto space-y-2.5"
        >
          <div>
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <Moon className="w-3 h-3" />
              Dark Themes ({darkThemes.length})
            </p>
            <div className="grid grid-cols-1 gap-0.5">
              {darkThemes.map((theme) => {
                const isSelected = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(theme.id)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--ss-accent-soft)',
                            color: 'var(--ss-accent-text)',
                          }
                        : undefined
                    }
                    className={`w-full min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-white/20 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: theme.surfaceColor }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: theme.swatchColor }}
                        />
                      </span>
                      <span className="truncate">{theme.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t ss-divider">
            <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <Sun className="w-3 h-3" />
              Light Themes ({lightThemes.length})
            </p>
            <div className="grid grid-cols-1 gap-0.5">
              {lightThemes.map((theme) => {
                const isSelected = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(theme.id)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--ss-accent-soft)',
                            color: 'var(--ss-accent-text)',
                          }
                        : undefined
                    }
                    className={`w-full min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-black/15 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: theme.surfaceColor }}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: theme.swatchColor }}
                        />
                      </span>
                      <span className="truncate">{theme.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
