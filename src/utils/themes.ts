export type StudyThemeId =
  | 'midnight'
  | 'violet'
  | 'cyber'
  | 'forest'
  | 'ember'
  | 'rose'
  | 'cobalt'
  | 'obsidian'
  | 'aurora'
  | 'daylight'
  | 'mint'
  | 'sand'
  | 'sky'
  | 'lavender'
  | 'blush'
  | 'slate';

export interface StudyThemeOption {
  id: StudyThemeId;
  label: string;
  isDark: boolean;
  swatchColor: string;
  surfaceColor: string;
}

export const STUDY_THEMES: StudyThemeOption[] = [
  {
    id: 'midnight',
    label: 'Midnight',
    isDark: true,
    swatchColor: '#5B6CF9',
    surfaceColor: '#0A0D18',
  },
  {
    id: 'violet',
    label: 'Dusk Violet',
    isDark: true,
    swatchColor: '#A855F7',
    surfaceColor: '#130821',
  },
  {
    id: 'cyber',
    label: 'Cyber Cyan',
    isDark: true,
    swatchColor: '#06B6D4',
    surfaceColor: '#031219',
  },
  {
    id: 'forest',
    label: 'Forest Dark',
    isDark: true,
    swatchColor: '#10B981',
    surfaceColor: '#05140E',
  },
  {
    id: 'ember',
    label: 'Sunset Ember',
    isDark: true,
    swatchColor: '#F97316',
    surfaceColor: '#190B06',
  },
  {
    id: 'rose',
    label: 'Rose Quartz',
    isDark: true,
    swatchColor: '#F43F5E',
    surfaceColor: '#1B0812',
  },
  {
    id: 'cobalt',
    label: 'Cobalt Navy',
    isDark: true,
    swatchColor: '#3B82F6',
    surfaceColor: '#050E22',
  },
  {
    id: 'obsidian',
    label: 'Gold Obsidian',
    isDark: true,
    swatchColor: '#EAB308',
    surfaceColor: '#121009',
  },
  {
    id: 'aurora',
    label: 'Aurora Jade',
    isDark: true,
    swatchColor: '#14B8A6',
    surfaceColor: '#041517',
  },
  {
    id: 'daylight',
    label: 'Daylight',
    isDark: false,
    swatchColor: '#4F46E5',
    surfaceColor: '#EEF2FA',
  },
  {
    id: 'mint',
    label: 'Paper Mint',
    isDark: false,
    swatchColor: '#059669',
    surfaceColor: '#E3F5ED',
  },
  {
    id: 'sand',
    label: 'Warm Sand',
    isDark: false,
    swatchColor: '#D97706',
    surfaceColor: '#F5ECD9',
  },
  {
    id: 'sky',
    label: 'Sky Breeze',
    isDark: false,
    swatchColor: '#0284C7',
    surfaceColor: '#E4F2FE',
  },
  {
    id: 'lavender',
    label: 'Lavender Mist',
    isDark: false,
    swatchColor: '#7C3AED',
    surfaceColor: '#EFE9FE',
  },
  {
    id: 'blush',
    label: 'Blush Petal',
    isDark: false,
    swatchColor: '#DB2777',
    surfaceColor: '#FCEBF2',
  },
  {
    id: 'slate',
    label: 'Studio Slate',
    isDark: false,
    swatchColor: '#E11D48',
    surfaceColor: '#E7EAEE',
  },
];

const THEME_STORAGE_KEY = 'studysprint_theme_v2';

const VALID_THEME_IDS = new Set<StudyThemeId>(STUDY_THEMES.map((t) => t.id));

export function loadSavedTheme(): StudyThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY) as StudyThemeId | null;
    if (raw && VALID_THEME_IDS.has(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'midnight';
}

export function applyThemeToDocument(themeId: StudyThemeId): void {
  const theme = STUDY_THEMES.find((t) => t.id === themeId) ?? STUDY_THEMES[0];
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.id);
  if (theme.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage errors
  }
}
