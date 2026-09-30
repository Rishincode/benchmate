# Benchmate

**The study planner that does the maths.**

Benchmate is a study and productivity web app for college students. Plenty of apps give you a to-do list and a Pomodoro timer. Benchmate goes further and answers the questions students actually ask each other:

- *"How many more classes can I bunk and still clear 75%?"*
- *"When do I actually need to **start** this lab record?"*
- *"Which topics have I already forgotten, and will I remember them on exam day?"*
- *"What do I need in the end-sem to get an A?"*

It runs entirely in the browser: no account, no server. It works offline and can be installed as an app on phones and laptops.

---

## Features you won't find in other productivity apps

### 1. Bunk Budget: attendance that looks ahead
Most attendance trackers show a percentage. Benchmate reads your **timetable** and counts every class left until the semester ends, skipping holidays. For each subject it tells you:

- how many classes you can skip **in a row** right now and still stay above the threshold
- how many you must attend in a row to recover if you're below it
- your **semester budget**: how many classes you can miss in total across the rest of the term and still finish at 75%
- a **"what if I skip N?"** stepper, plus the exact percentage you'd drop to if you skip today's class (shown next to each class on the Today page)

Subjects get a rubber-stamp status: **SAFE**, **CAREFUL** or **DANGER**.

### 2. Start-by dates and the Crunch Radar
A due date doesn't tell you when to start. Benchmate packs every open task **backwards** from its deadline into the study time you realistically have each day, taking the latest deadline first. The first day a task lands on is its **start-by date**.

The **Crunch Radar** shows the next six weeks as a stacked bar per day, flags weeks that are ≥80% booked (or have 4+ deadlines) as **CRUNCH**, and warns you on the home page before the week arrives. If the work no longer fits, it tells you how many hours behind you are.

### 3. Reality Check: learns how long your work really takes
When you tick off a task, Benchmate asks one question: *how long did it actually take?* From your recent answers it learns a **personal multiplier for each kind of work** (e.g. *"lab records take you 1.8× longer than you think"*) and quietly corrects every new estimate. Start-by dates and the radar use the corrected times.

### 4. Fade Map: your syllabus, forgetting in real time
Paste your syllabus and every topic becomes a tile that **empties as you forget it**, following the Ebbinghaus forgetting curve. Reviewing a topic (Blank / Fuzzy / Got it / Nailed it) makes it last longer each time. You get:

- a **review queue** ordered by what's *just* slipping, since those are the cheapest to rescue
- a per-topic **forgetting-curve chart** with your review history and a dashed forecast
- an **exam-day forecast**: how much you'd remember on exam morning if you stopped revising today, and the latest date to review each topic so you go in at 85%+

### 5. Parking Lot inside the focus timer
When a stray thought hits mid-session ("reply to Aditi", "check the fest date"), park it as a sticky note instead of picking up your phone. When the session ends, sort each note into a **task**, a **doubt**, or the bin.

### 6. Doubt Log that turns into a revision sheet
Every *"wait, what?"* from class goes on a board: **Open → Asked → Cleared**. Doubts older than a week get flagged. Each cleared doubt keeps your answer in your own words, and the **Revision Sheet** prints all of them grouped by subject: a sheet made of exactly the things you found hard.

### 7. Marks Needed: works out your end-sem target
Enter internal marks as they come out. For every grade (O, A+, A…) Benchmate shows the end-sem score you need, which grades are **already secured** and which are **out of reach**. It respects your college's "minimum marks in the final" rule. An **SGPA planner** lets you pick a target grade per subject and see the projected SGPA.

### 8. Weekly Receipt and sharpest hours
Your week, printed like a **shop receipt**: focus time per subject, sessions, tasks done, classes attended, bunks used, topics revised, doubts cleared, an effort rating and a barcode. Save it as a PNG or share it. After each focus session you rate it (Foggy / Okay / Locked in), and Benchmate works out your **sharpest 2-hour window** of the day.

### Tap, don't type
Almost everything is picked from chips instead of typed:
- **Setup** is three short steps: pick your branch and year, tap your subjects from a built-in catalogue of common B.Tech subjects (CSE, IT, ECE, EEE, Mech, Civil), then tap when classes started and how long the semester runs. Standard syllabus topics come with each subject, so the Fade Map is ready straight away.
- **New task:** tap the kind of work and the subject, and a title like *"DBMS Assignment 4"* fills itself in. Due date and length are chips too.
- **Classes:** tap the start time, length and days. Rooms you've used before appear as chips.
- **Doubts:** tap the subject and topic, then a starter such as *"What's the difference between…"*.
- **Settings:** common values are one tap. Attendance you missed before joining is entered with − / + steppers.

Typing boxes are still there whenever you want something custom.

### Everyday tools
- **Today** dashboard: classes with one-tap attendance, what to start now, fading topics, open doubts
- **Quick add (⌘K / Ctrl K or `/`)** with natural language: `DBMS assignment 3 fri 2h`, `#cn lab record by 14 oct 90m`
- **Weekly timetable** (grid on desktop, day tabs on phones)
- **Focus timer** linked to a subject, task or topic, with time credited to the task automatically; it keeps running across pages and tab reloads
- Light (“Paper”) and dark (“Desk lamp”) themes
- Backup to JSON, restore, a sample semester, and undo on deletes

---

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19 + TypeScript |
| Build | Vite 8 |
| Routing | React Router 7 (lazy-loaded pages) |
| State | Zustand, persisted to `localStorage` |
| Dates | date-fns |
| Icons | Phosphor Icons |
| Styling | Hand-written CSS: design tokens + CSS Modules, no UI kit |
| Fonts | Schibsted Grotesk (UI), JetBrains Mono (numbers), Kalam (handwriting); self-hosted via Fontsource |
| Offline | vite-plugin-pwa (Workbox service worker, installable) |
| Tests | Vitest (52 tests: core algorithms, catalogue, undo) |
| Lint | oxlint |

---

## Getting started

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173
```

On first launch, either set up your own semester or click **Explore with a sample semester** to load a realistic demo student.

Other scripts:

```bash
npm test           # run unit tests
npm run lint       # lint
npm run typecheck  # TypeScript
npm run build      # production build → dist/
npm run preview    # serve the production build
```

### Deploying
`dist/` is a static site. `vercel.json` (Vercel) and `public/_redirects` (Netlify) are included so client-side routes work on refresh. Any static host works.

---

## Project structure

```
src/
  lib/            Pure logic: no React, fully unit-tested
    attendance.ts   bunk budget maths
    schedule.ts     backwards planner + crunch radar
    calibration.ts  estimate "reality check"
    retention.ts    forgetting curve / spaced review
    grades.ts       marks-needed + SGPA
    quickadd.ts     natural-language task parser
    recap.ts        weekly receipt + sharpest hours
    __tests__/      Vitest specs
  store/          Zustand store, derived-data hooks, seed data, UI state
  components/
    ui/             Buttons, fields, modal, segmented control, toasts
    common/         Subject tag, stamp, task row, topic tile, charts
    forms/          Task / doubt editors, topic review, session rating
    global/         Command palette, timer watcher, theme sync
    layout/         App shell: sidebar, icon rail, mobile tab bar
  pages/          One folder per screen (+ its CSS module)
  styles/         tokens.css, base.css, components.css
```

---

## How the maths works

**Attendance.** With `a` classes attended out of `h` held and threshold `t` (e.g. 0.75):

- Safe bunks in a row: `floor(a / t − h)`
- Classes needed to recover: `ceil((t·h − a) / (1 − t))`
- Semester budget with `r` classes left on the timetable: `floor(a + r − t·(h + r))`

**Forgetting curve.** Predicted recall is `R = e^(−t/S)`, where `t` is days since the last review and `S` is the topic's stability. A review with grade `g` updates `S`. Good recalls multiply it by `1.8 + 1.2·(1 − R)` (or `2.6 + 1.5·(1 − R)` for "nailed it"), so reviewing just as a topic starts to fade gives the biggest boost (the spacing effect). A topic is due for review when `R < 0.7`.

**Start-by dates.** Tasks are sorted by deadline, latest first. Each task's remaining (calibrated) minutes are packed into the free capacity of each day, walking backwards from its deadline. Earlier deadlines therefore get pushed earlier when later work already fills the days. Anything that can't fit before today is reported as overflow.

**Reality check.** For each kind of task, the median of `actual ÷ estimate` over the last 12 finished tasks (at least 3 are needed, otherwise the overall median is used, clamped to 0.4–3.5×).

**Marks needed.** Pending internals are assumed to go like the graded ones so far. For each grade: `need = ceil(min% × total − secured − expected pending)`, raised to the final's own pass mark. If that's above the final's maximum, the grade is out of reach.

---

## Design notes

The look is **paper and ink**: warm off-white paper, a black notebook-spine sidebar, 1.5px ink borders, hard offset shadows and a single highlighter-yellow accent. It uses **flat colour only**, with no gradients, glassmorphism or glow. Each subject gets one flat colour that carries through tags, timetable blocks, charts and tiles. Details from real stationery (rubber stamps, sticky notes with tape, a torn-edge receipt, handwritten margin notes) give the app some personality without getting in the way.

Accessibility: keyboard navigation throughout, visible focus rings, focus-trapped dialogs, ARIA roles on custom controls, and `prefers-reduced-motion` support. Layouts adapt from a full sidebar (desktop) to an icon rail (tablet) to a bottom tab bar with sheet dialogs (phone).

---

## Privacy

All data lives in your browser's `localStorage`. Nothing is sent anywhere. Use **Settings → Export backup** to move data between devices.

## Future scope

- Optional cloud sync and login so data follows you across devices
- Shared timetables and doubt boards for a class section
- Import the timetable from a photo or PDF
- Push reminders for start-by dates and reviews
