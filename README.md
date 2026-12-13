# StudySprint — Smart Study Planner

StudySprint is a responsive, zero-login browser study planner, analytics dashboard, expense ledger, and personal wellness workspace personalized for **Riya** (and editable for any student under **Edit Info**). It turns daily study logs and optional study expenses into clear visual feedback, dated milestone and rolling weekly goal tracking, date-driven pace insights, a Pomodoro focus timer with automatic session pre-fill, study streak celebrations, a separated daily wellness tracker, a consistency heatmap calendar, 16 offline ambient study soundscapes, 16 distinct light/dark themes, and an all-class Study Tutor.

---

## Key Features

### Core Study Tracking, Expenses & Analytics
- **Log Study Sessions & Study Spend (`+ Log Session`)**: Record date, subject, optional topic/focus note, minutes studied (`1–1440`), optional money spent with quick-add presets and currency selector (`₹`, `$`, `€`, `£`), spend category (`Books & Guides`, `Tuition / Coaching`, `Mock Tests`, `Stationery`, `Online Course`, `Snacks / Cafe`, `Other`), and confidence rating (`1–5`) with strict inline validation.
- **Study & Expense Ledger (`Study History`)**: Sortable table (`Date`, `Duration`, `Spent`, `Confidence`) with live keyword search, subject filter, expense filter (`All Expenses`, `With Spend Only`, or by category), custom date range, quick presets (`All Dates`, `Last 7 Days`, `Last 30 Days`), inline delete confirmation, and **Export CSV** download.
- **Persistent Local Storage (`localStorage`)**: Study sessions, study expenses, dated & weekly goals, exam countdowns, daily wellness logs, best streak records, student profile, currency, theme, and audio settings persist locally in your browser with zero login required.
- **Dashboard Command & Interactive Charts**:
  - **4-Column Architectural KPI Strip**: 7-day study volume with SVG area sparkline & week-over-week delta, dated goal pace bar with expected-today tick, priority focus subject with 5-bar confidence meter, and consecutive study streak with a 7-day consistency strip.
  - **Custom Dated Study Goal & Rolling Weekly Target**: Set goal title, subject scope (`All Subjects` or specific subject), target hours, start date, deadline date (plus `7d`, `14d`, and `30d` presets), and inspect logged vs. target hours, remaining hours, required daily pace, current 7-day average, projected completion date, and 7d/total study spend.
  - **Multi-Mode Analytics Canvas**: Switch between **Pace Curve** (smooth monotone cumulative hours vs. ideal pace and current-pace projection with interactive hover tooltips), **Daily Bars** (`7d` / `14d` vertical bar chart with 3-day moving average line, daily target benchmark, and session/spend tooltips), and **Subjects** (ranked horizontal comparison matrix).
  - **Interactive Allocation Donut**: Toggle between **Time** (`7d` | `All`) and **Spend** by category with hover-reactive segments, live center readout, and proportional share bars, paired with a **Subject Performance & Spend Ledger** table.
- **Pace & Date Insights**:
  - Filterable alerts (`All`, `Goal & Pace`, `Dates & Gaps`, `Exams & Focus`) showing calculation hints and direct action triggers (`Adjust Goal`, `Focus Sprint`, `Log <Subject>`).
  - Tracks goal pace shortfalls/ahead status, overall and per-subject inactivity gaps (`≥ 3 days`), upcoming exam prep allocations (`≤ 21 days`), active streak risk, week-over-week momentum shifts, weakest-confidence subjects, and low-sleep recovery trends.

### Focus, Streaks, Wellness & Personalization
- **Pomodoro Focus Timer (`Focus Mode`)**: Circular SVG ring timer with `25m Focus`, `50m Deep`, `5m Break`, `15m Break`, `Custom (1–180m)`, and `Stopwatch` modes, 4-Pomodoro cycle indicator, Web Audio completion chime, and automatic **Log Session** modal pre-fill when a sprint completes.
- **Study Streak & Milestone Banner**: Tracks consecutive study days and historical personal best, triggering a milestone banner comparing active streaks against upcoming milestones (`3, 7, 14, 21, 30, 60, 90, 180, 365` days).
- **Separated Daily Wellness Panel (`Wellness`)**: Dedicated panel accessible from the sidebar, mobile bottom bar, and Dashboard header button to log **Sleep Duration** (`±0.5h` & quick presets), **Water Intake** (`±1 glass`, interactive cups, liters conversion), and **Physical Activity** (`Walk`, `Stretching`, `Yoga`, `Workout`, `Sports`, `Cycling` + `-10m/+15m/+30m`) with radial SVG progress gauges, date switcher, customizable targets under **Edit Info**, and an expandable **7-Day Check-In Grid**.
- **Live Neural Launch Screen**: Interactive 60fps `<canvas>` + SVG intro screen with pointer-reactive tilt, volumetric rays, click shockwaves, live initialization readout, **Enter StudySprint** button, and **Replay Intro** footer action.
- **Theme Selector Dropdown (16 Distinct Themes)**:
  - **9 Dark Themes**: Midnight, Dusk Violet, Cyber Cyan, Forest Dark, Sunset Ember, Rose Quartz, Cobalt Navy, Gold Obsidian, Aurora Jade.
  - **7 Light Themes**: Daylight, Paper Mint, Warm Sand, Sky Breeze, Lavender Mist, Blush Petal, Studio Slate.
- **16 Offline Procedural Soundscapes (`Web Audio API`)**: Built-in `AmbientMusicEngine` with zero external audio files (Lo-Fi Warm Chords, Midnight Jazz Rhodes, Minimal Piano Notes, Sakura Kalimba, Starlight Harp, Zen Bamboo Flute, Deep Cello Warmth, Evening Music Box, Deep Focus Pad, Alpha Study 10Hz binaural, Soft Rain, Distant Thunder & Rain, Ocean Waves, Forest Breeze & Birds, Fireplace Crackle, Brown Noise).
- **Consistency Heatmap, Subjects Dossier & Exam Countdowns**: Monthly calendar and 12-week contribution heatmap with daily spend readout, subject dossier cards with 5-bar confidence meters, and exam countdown tracker showing 7-day prep time and confidence.
- **All-Class Study Tutor (`Study Tutor`)**: Multi-turn Gemini tutor (`POST /api/coach`) tailored to class level (`Class 1–5` through `Competitive Exams`) with live study, confidence, exam, and spend context.

---

## Screenshots & Visual Preview

### 1. Live Neural Launch Screen
![StudySprint Live Launch Screen](public/assets/aistudio/image_4882473f.png)

### 2. Dashboard, KPI Strip & Dated Goal Trajectory
![StudySprint Dashboard Overview](public/assets/aistudio/image_505b77e9.png)

### 3. Subjects Dossier & Pace Insights
![StudySprint Subjects Dossier and Pace Insights](public/assets/aistudio/image_1cabbd08.png)

### 4. Consistency Heatmap Calendar & Exam Countdown
![StudySprint Consistency Heatmap and Exam Countdown](public/assets/aistudio/image_019d9cd6.png)

### 5. Study & Expense History Ledger
![StudySprint Study and Expense History Ledger](public/assets/aistudio/image_38e98170.png)

### 6. Separated Daily Wellness Panel (Sleep, Water & Physical Activity)
![StudySprint Daily Wellness Panel](public/assets/aistudio/image_ff2df4d0.png)

### 7. Focus Mode (Pomodoro Timer & Stopwatch)
![StudySprint Focus Mode Pomodoro Timer](public/assets/aistudio/image_070dae7e.png)

### 8. Study Tutor & Planner
![StudySprint Study Tutor and Planner](public/assets/aistudio/image_e80e78b9.png)

### 9. Log Study Session & Expense Modal
![StudySprint Log Study Session Modal](public/assets/aistudio/image_5318ed77.png)

---

## Tools, Libraries & Technologies Used

### Frontend & UI
- **React** (`^19.0.1`) & **React DOM** (`^19.0.1`) — Component architecture and hooks-based state management
- **TypeScript** (`^7.0.2`) — Strict static typing across analytics, goals, expenses, wellness logs, and UI components
- **Tailwind CSS** (`^4.3.3`) & **`@tailwindcss/vite`** (`^4.3.3`) — Utility-first styling, responsive grid layouts, and 16 CSS-variable themes
- **Lucide React** (`^0.546.0`) — UI iconography across navigation, charts, insights, wellness, and modals
- **Motion** (`^12.23.24`) — Animation library alongside CSS keyframes and `requestAnimationFrame` transitions
- **Google Fonts** (`Plus Jakarta Sans`, `JetBrains Mono`) — Editorial typography and tabular numeric alignment

### Browser APIs & Custom Graphics
- **Web Storage API (`localStorage`)** — Zero-login client-side persistence for sessions, study spending, dated & weekly goals, exams, wellness entries, streaks, profile, theme, and music settings
- **Web Audio API (`AudioContext`)** — Procedural real-time audio synthesis (oscillators, filters, LFOs, noise buffers, stereo merging) for 16 study soundscapes and Pomodoro completion chimes
- **HTML5 `<canvas>`, Custom SVG & `requestAnimationFrame`** — Interactive 60fps launch screen effects, monotone Goal Pace Trajectory curve, 7d/14d Daily Bars with moving average, interactive Subject/Spend Donut, circular focus/wellness gauges, and heatmap matrix

### Backend & AI Integration
- **Express** (`^4.21.2`) — Node.js server serving Vite dev middleware, static production builds, and `POST /api/coach`
- **`@google/genai`** (`^3.7.0`) — Official Google Gen AI SDK (`apiVersion: 'v1beta'`) powering the Study Tutor (`gemini-4-hydrogen` with `gemini-3.1-flash-lite` fallback)
- **`dotenv`** (`^17.2.3`) — Server-side environment variable management (`GEMINI_API_KEY`)

### Build & Development Tooling
- **Vite** (`^8.3.0`) & **`@vitejs/plugin-react`** (`^6.1.1`) — Fast dev server and production bundler
- **`tsx`** (`^4.21.0`) — Direct TypeScript execution for `server.ts`
- **`esbuild`** (`^0.25.0`) & **`autoprefixer`** (`^10.4.21`) — Compilation and CSS vendor prefixing
- **TypeScript Definitions**: `@types/node`, `@types/react`, `@types/react-dom`, `@types/express`

---

## Project Structure

```text
.
├── public/
│   └── assets/aistudio/              # Static visual assets & README screenshots
├── src/
│   ├── components/
│   │   ├── AmbientMusicPlayer.tsx    # 16-track Web Audio study music bar (Prev/Select/Next/Volume)
│   │   ├── DashboardCharts.tsx       # KPIs, Dated Goal editor, Pace Curve, Daily Bars, Matrix & Donut
│   │   ├── ExamCountdowns.tsx        # Upcoming exam countdown tracker with 7d study & confidence context
│   │   ├── FocusTimer.tsx            # Pomodoro countdown & stopwatch studio with auto log prompt
│   │   ├── LoadingScreen.tsx         # Interactive 60fps canvas + SVG neural launch screen
│   │   ├── PersonalWellnessPanel.tsx # Separated Wellness panel (Sleep, Water, Physical + 7-day grid)
│   │   ├── SessionFormModal.tsx      # Validated add/edit session & expense modal (supports Pomodoro pre-fill)
│   │   ├── SessionHistory.tsx        # Sortable, searchable ledger with expense filters & CSV export
│   │   ├── SmartAlertsPanel.tsx      # Date-calculated pace, gap, exam, streak & momentum insights
│   │   ├── StreakCelebrationBanner.tsx# Record milestone banner vs historical best progress bar
│   │   ├── StudentProfileModal.tsx   # Student info, currency & daily study/wellness targets editor
│   │   ├── StudyCoachPanel.tsx       # All-class multi-turn Gemini Study Tutor & Planner
│   │   ├── StudyHeatmapCalendar.tsx  # Monthly heatmap & 12-week matrix with daily spend readout
│   │   ├── SubjectCardsGrid.tsx      # Subjects Dossier cards with 5-bar confidence & share meters
│   │   └── ThemeSelectorDropdown.tsx # Grouped 16-theme dropdown with color swatches
│   ├── types/
│   │   └── study.ts                  # TypeScript interfaces (StudySession, DatedStudyGoal, Wellness, etc.)
│   ├── utils/
│   │   ├── ambientAudio.ts           # Web Audio API synthesizer for 16 study soundscapes
│   │   ├── dateUtils.ts              # Local calendar date helpers, currency formatter & validation
│   │   ├── storage.ts                # Browser localStorage persistence & sample data
│   │   ├── studyAnalytics.ts         # Dated goal pace, trajectory series, spend & insights engine
│   │   └── themes.ts                 # 16 light/dark theme definitions & document applier
│   ├── App.tsx                       # Main workspace layout, sidebar, mobile 6-tab bar & state wiring
│   ├── index.css                     # Tailwind v4 setup, 16 theme CSS variables & surface styles
│   └── main.tsx                      # React entry point
├── server.ts                         # Express + Vite server & /api/coach Gemini route
├── index.html                        # Document metadata & Google Fonts links
├── package.json                      # Dependencies and npm scripts
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite & Tailwind CSS plugin configuration
├── .env.example                      # Example environment variables (no secrets)
└── .gitignore                        # Ignores node_modules, dist, logs, and .env* files
```

---

## Local Setup & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables (optional for Study Tutor)**:
   Copy `.env.example` to `.env` (never commit `.env`) and set your Gemini API key:
   ```bash
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```
   > Note: All core study tracking, expense logging, CSV export, dated goals, pace insights, wellness logs, heatmaps, Pomodoro timers, themes, and Web Audio soundscapes work locally in the browser even without an API key.

3. **Run in development mode** (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```

4. **Type-check and build for production**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
