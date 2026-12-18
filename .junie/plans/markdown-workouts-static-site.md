---
sessionId: session-261219-075332-1whe
---

# Requirements

### Overview & Goals
Convert gymworkouthub from 10 hand-written Tailwind-CDN HTML pages into a Markdown-driven static site that works like `trackworkouthub`. Each workout becomes one `.md` file with a fixed, simple structure. A Node build script turns it into a styled page, and the dashboard is generated from the same files. Adding a workout means adding one Markdown file.

### Scope
**In scope**
- All 10 workouts moved into `workouts/*.md`, with no Tailwind classes in the source.
- All styling moves into templates and one compiled Tailwind v4 stylesheet. The Tailwind CDN is no longer used.
- Per-sport colour palettes (legs orange, runner emerald, cyclist rose, tri blue, swim violet), picked automatically from the workout's `sport`.
- Responsive layout: one column on phones, two columns for exercise cards and the dashboard on `md` and wider.
- Emojis are allowed. They stay in headings (and as plain text in Markdown) wherever they communicate the section better. No emoji assets or image files are created. The UI controls (timer, reset, back, Keep Awake) copy trackworkouthub's elements exactly, including its few small inline SVG icons, which are code snippets copied from its `icons.js` and not asset files.
- Irregular workouts normalised to the common structure. Examples: each warm-up item gets its own exercise card, swim-pre-activation phase tabs become sections, and notes/nutrition become note boxes.
- "Weekly Training Schedule" removed from `swimmer-gym-teen`.
- Session bar on every workout page: countdown timer, Keep Awake switch, progress and reset. Ticks are saved in the browser.
- Section jump chips (the horizontal scroll bar) on every workout page, generated from the `##` headings.
- `README.md` explaining how to add and structure a plan, plus Netlify deployment (`netlify.toml`).

**Out of scope**
- Accounts, backend or user-specific schedules.
- Pixel-exact preservation of the old look (e.g. leg-day-circuit changes are accepted).
- Curating new demo videos. Existing demo links are kept.

### User Stories
- As the owner, I want to add a workout by writing one Markdown file so that I never touch HTML or CSS.
- As an athlete on a phone, I want one column, large tick boxes, a timer and Keep Awake so that I can train hands-free.
- As a visitor, I want each sport to have its own colour so that I can recognise plans quickly.
- As the owner, I want a README so that I can structure and deploy new plans without remembering the details.

### Functional Requirements
1. **Workout file** `workouts/<slug>.md`: YAML front matter plus Markdown body (format in Technical Design). The slug comes from the filename and the URL is `/workouts/<slug>/`.
2. **Dashboard** (`/`): generated cards (title, description, up to two tags, sport badge, coloured bar), search box, sport filter chips built from the sports actually present, a plan count, 1 column on mobile and 2 on `md`+.
3. **Workout page**: back link (copied from trackworkouthub: back-arrow icon plus "All workouts", where trackworkouthub says "All guides"), header (sport badge, duration, title, subtitle, fact chips), jump chips, sections in order. Exercise cards have a tick box, dosage, optional load, rest, tag, cue, why, equipment and a "Watch demo" link. Note boxes and callouts are available for the rest.
4. **Session bar** (fixed bottom, every workout page):
   - Same layout and labels as trackworkouthub's session bar:
     - Progress text `n/total done` with a gradient progress bar, and "All done. Great work!" when finished.
     - A timer toggle button (timer icon plus "Timer", showing the countdown while running) opens a "Countdown timer" panel with a `0:00` readout, preset buttons (the workout's `timerMinutes` plus short rest presets), a main button that cycles Start / Pause / Resume, and a "Reset timer" button. A beep and a vibration fire on finish.
     - Keep Awake: icon-only round switch (bolt icon, `role="switch"`, aria-label "Keep screen awake"), hidden if the Wake Lock API is missing.
     - Reset ticks: icon-only round button (reset icon, aria-label "Reset all ticks").
   - Ticks persist per workout in `localStorage`.
5. **Validation**: the build fails with file and line for a missing required field, an unknown sport, an unknown exercise field, a duplicate slug or a bad URL.
6. Dark mode follows the system setting, as today.

### Non-Functional Requirements
- Mobile-first, accessible (focus rings, aria labels, 44px touch targets, reduced-motion respected).
- No runtime CDN dependencies. Netlify builds with Node 20 (`npm run build`).

# Technical Design

### Current Implementation
- 10 standalone HTML files in the project root. Each loads `https://cdn.tailwindcss.com`, repeats a Tailwind config with a per-page `brand` palette, and embeds all markup and classes.
- `index.html` holds a hard-coded `workouts` JS array and renders cards, search and filter chips at runtime. Sport colours are already mapped there: `legs` orange, `runner` emerald, `cyclist` rose, `tri` blue, `swim` violet.
- `scripts/session-controls.js` is injected on every page. It finds cards by Tailwind class names, adds a done button, runs Keep Awake and reset, and has no timer and no persistence.
- Reference `trackworkouthub` (read only, not modified): `scripts/build.mjs`, `scripts/guide-parser.mjs`, `scripts/verify.mjs`, `scripts/preview.mjs`, `src/templates/{layout,guide,dashboard,icons,inline}.js`, `src/js/{timer,session,progress,storage,filter}.js`, `src/styles.css` (Tailwind v4 `@theme`), `netlify.toml`, `test/*.test.mjs`.

### Key Decisions
| Decision | Choice | Rationale |
|---|---|---|
| Pipeline | Build-time static generation (Node 20 + `marked` + `gray-matter`, Tailwind v4 CLI) | Confirmed by you; same as trackworkouthub, fast pages, errors caught at build |
| Metadata | YAML front matter per workout, no central list | Confirmed; one file per workout |
| Exercise format | `###` heading followed by a `- Field: value` list | Confirmed; handles optional fields on any screen size |
| Sport colours | Palettes defined once in `src/sports.js`. The build emits `sports.css`, which sets CSS variables `--brand-50..950` under `[data-sport="swim"]` etc. Tailwind `@theme inline` maps `--color-brand-*` to those variables | Templates use only `bg-brand-600`-style classes. The page sets `data-sport` on `<html>` and each dashboard card sets it on itself. A new sport is one entry |
| Layout | Reuse the existing slate neutrals; `brand-700`/`brand-300` for filled controls (white-text contrast) | Keeps the current look; follows trackworkouthub's colour pairing |
| URLs | `/workouts/<slug>/index.html`; old `*.html` URLs get 301 redirects in `netlify.toml` | Bookmarks keep working |
| Strictness | Parser rejects unknown fields and sports | Typos surface at build, not in production |

### Architecture Diagram
```mermaid
graph LR
  MD[workouts md] --> P[workout-parser]
  SP[sports.js] --> B[build.mjs]
  P --> B
  TPL[templates] --> B
  CSS[styles.css] --> TW[tailwind cli]
  TW --> B
  JS[src/js] --> B
  B --> D[dist]
  D --> N[Netlify]
```

### Markdown Contract (the "set structure")
```markdown
---
title: Swimmer Gym Plan          # required
subtitle: Safe bulk & injury prevention
sport: swim                      # required: legs | runner | cyclist | tri | swim
description: 13yo, 47 kg, safe bulk & swim-specific strength.   # required, dashboard card
tags: [Swimming, Youth, Bulking]
duration: ~45 min                # shown in header and on card
timerMinutes: 45                 # optional: adds a workout-length timer preset
facts:                           # optional header chips / overview
  Swimmer: 13yo
  Weight: 47 kg
  Frequency: 1-2 sessions / week
---

Optional intro paragraph(s).

## Warm-up (10 min)             <- section = jump chip
### Arm Circles                 <- exercise card (has a Sets field)
- Sets: 10 each way
- Cue: Slow and controlled
- Demo: https://www.youtube.com/watch?v=...

## Session A - Lower & Core
### Goblet Squat
- Sets: 3 x 10                  # required
- Load: Start 6-8 kg            # optional
- Rest: 60 s                    # optional
- Tag: lower body, compound     # optional
- Cue: ...                      # optional
- Why: ...                      # optional
- Equipment: Dumbbell           # optional
- Demo: https://...             # optional

## Training Notes
### Philosophy                  <- no Sets field = note box (list or paragraph inside)
- Build muscle safely.
> Report any joint pain immediately.   <- blockquote = callout
```
Rules: content before the first `##` is the intro. `##` is a section. `###` with a `Sets` field is an exercise (tick box, id `ex-<n>` in document order). A `###` without `Sets` is a note box. Paragraphs, lists, blockquotes (callouts) and tables are allowed anywhere inside a section. `#`, `####` and raw HTML are rejected. Emojis are allowed in headings and text (optional).

### Proposed Changes
- **`scripts/workout-parser.mjs`**: `parseWorkout(markdown, {file})` uses `gray-matter` for front matter and `marked.lexer` for the body (same pattern as `guide-parser.mjs`). It validates fields and returns `{meta, intro, sections:[{id,title,blocks}], exerciseCount}`. Block types are `paragraph|list|callout|table|exercise|note`.
- **`scripts/build.mjs`**: reads `workouts/*.md` (ignoring files that start with `_`), sorts them, builds `dist/index.html`, `404.html` and `workouts/<slug>/index.html`. It copies hashed `assets/styles.<hash>.css`, `assets/sports.<hash>.css` and `assets/js/<hash>/*.js`. `WORKOUTS_DIR` env var overrides the input folder (for tests).
- **`src/sports.js`**: `{ legs:{label:'Legs', palette:{50..950}}, runner:..., cyclist:..., tri:..., swim:... }` plus a `sportsCss()` generator.
- **`src/styles.css`**: `@import "tailwindcss" source(none)`, `@source` the templates/js, slate neutrals, `@theme inline` mapping `--color-brand-*` to `var(--brand-*)` with a default (sky) `:root` palette, smooth scroll with reduced-motion guard, responsive helper for tables.
- **`src/templates/`**: `layout.js` (head, CSS links, `data-sport`, body attrs), `workout.js` (header, jump chips, sections, exercise cards, note boxes, session bar), `dashboard.js`, `inline.js` (escape helpers), `icons.js` (copied from trackworkouthub: only the `timer`, `bolt`, `reset` and `back` inline SVG snippets). The session bar and back-link markup and classes are copied from trackworkouthub's `guide.js` (`sessionBar()` and the back link), with its brand/accent colour tokens mapped to the sport `brand` palette. No image or font files are added; the demo link keeps a plain play character.
- **`src/js/`** (adapted from trackworkouthub): `timer.js`, `storage.js` (`gymworkouthub:<slug>`), `progress.js`, `session.js` (ticks, progress bar, wake lock, reset, timer wiring), `filter.js` (dashboard search and sport chips). Cards are found by `data-exercise-card`, not by CSS class names. `session.js` keeps trackworkouthub's labels: Start / Pause / Resume, the "Timer" chip, `n/total done` and the screen-reader live announcements.
- **Migration**: `workouts/*.md` created for the 10 workouts, using kebab-case slugs. `leg-day-circuit` is renamed `lower-body-circuit` only if wanted (default: keep `leg-day-circuit`). `the_strength_that_shows_up_late` becomes `strength-that-shows-up-late`. The old `*.html` files, the root `index.html` and `scripts/session-controls.js` are deleted.
- **`package.json`** scripts: `build` (tailwind then `node scripts/build.mjs`), `preview`, `test`, `verify`. `netlify.toml` has the build command, `publish=dist`, Node 20, asset cache headers and old-URL redirects. `.gitignore` covers `node_modules` and `dist`.
- **`README.md`**: overview, local commands, the Markdown contract with a copy-paste template (also saved as `workouts/_template.md`), field reference, how to add a new sport colour, deployment to Netlify (GitHub import, CLI, drag and drop), troubleshooting.

### Risks
- Reordering exercises changes tick ids and resets saved ticks for that workout (documented in the README, as in trackworkouthub).
- Some old pages carry extra content (e.g. nutrition grids, phase tabs). It is mapped to note boxes, callouts and tables, and the wording is kept.
- `@theme inline` with runtime CSS variables must be checked so opacity utilities like `bg-brand-900/20` still compile. This is verified in the build output.
- The reference project is outside the repo. Its scripts are copied and adapted, not imported.

# Testing

### Validation Approach
Run everything from the project root with Node 20: `npm ci`, `npm run build`, `npm test`, `npm run verify`, then `npm run preview` and fetch pages with `curl`.

### Key Scenarios
- Parser unit tests: valid sample parses; exercise ids are in order; note box vs exercise detection by `Sets`.
- Build produces `index.html`, `404.html` and 10 `workouts/<slug>/index.html`. Card counts on each page equal the number of exercise headings in its `.md`.
- Each workout page has `data-sport` matching its front matter and links the sports CSS. The CSS defines the five palettes.
- Each workout page contains the session bar, jump chips and a back link. The dashboard lists all workouts and the sport filter chips.
- The session bar has a timer toggle, "Countdown timer" panel, "Reset timer" button, Keep Awake switch (aria-label "Keep screen awake") and reset-ticks button (aria-label "Reset all ticks"). The back link text is "All workouts".
- Timer and storage unit tests (ported from trackworkouthub `test/timer.test.mjs` and `storage.test.mjs`).
- `verify`: no `cdn.tailwindcss.com`, no dead internal links, `netlify.toml` settings present, and every old `.html` URL has a redirect.

### Edge Cases
- Missing `title`, `sport` or `description`, an unknown sport, an unknown exercise field, a `###` exercise without `Sets`, a duplicate slug and a non-http demo URL each fail the build with file and line. Emojis in headings and text are accepted.
- Files starting with `_` (the template) are ignored.
- Workout with no `timerMinutes` shows only short presets. Workout with no `Demo` shows no link.

### Test Changes
New: `test/parser.test.mjs`, `test/build.test.mjs`, `test/timer.test.mjs`, `test/storage.test.mjs`. Browser behaviour (Keep Awake, beep) is not testable here and is left for manual checking.

# Delivery Steps

### ✓ Step 1: Set up the Markdown build pipeline and parser
`npm run build` turns a sample `workouts/*.md` file into a static page set in `dist/`, with validation errors showing file and line.

- Create `package.json` (`marked`, `gray-matter`, `tailwindcss` v4 + `@tailwindcss/cli`) with `build`, `preview`, `test` and `verify` scripts, and `.gitignore`.
- Add `scripts/workout-parser.mjs`: front matter validation, `##` sections, exercise detection by `Sets`, note boxes, callouts, tables, field whitelist and URL checks (emojis are allowed and passed through).
- Add `scripts/build.mjs`, `scripts/preview.mjs`, `src/sports.js` (five palettes) and the sports CSS generator, with hashed assets and a duplicate-slug check.
- Add `test/parser.test.mjs` and `test/build.test.mjs`, plus `workouts/_template.md`.

### ✓ Step 2: Build templates and Tailwind styling with per-sport colours
Dashboard and workout pages render with the shared template, sport colours and the 1-column to 2-column responsive layout.

- Add `src/styles.css` (Tailwind v4 theme, `@theme inline` brand variables, default palette, smooth scroll).
- Add `src/templates/layout.js`, `workout.js`, `dashboard.js` and `inline.js` (header with facts, jump chips, exercise cards, note boxes, callouts, responsive tables, dashboard cards with sport bar).
- Add `src/templates/icons.js` with only the four inline SVG snippets copied from trackworkouthub (`timer`, `bolt`, `reset`, `back`). No image or asset files are created.
- Set `data-sport` on the page and on each dashboard card. Exercise cards and the dashboard use `md:grid-cols-2`.
- Keep existing emojis in headings and the play glyph as they are. Copy trackworkouthub's back-link markup and label ("All workouts") rather than designing a new one.

### ✓ Step 3: Add session bar, timer and scroll behaviour scripts
Every workout page has the countdown timer, Keep Awake, reset, saved ticks and working section jump chips; the dashboard has search and filters.

- Port and adapt `src/js/timer.js`, `storage.js`, `progress.js`, `session.js` and `filter.js` from trackworkouthub, using `data-exercise-card` and the `gymworkouthub:<slug>` storage key.
- Add the session bar markup in `workout.js`, copied from trackworkouthub's `sessionBar()`: progress text and bar, timer toggle and "Countdown timer" panel, Start/Pause/Resume, "Reset timer", icon-only Keep Awake switch (hidden if unsupported) and icon-only "Reset all ticks" button.
- Wire it in `session.js`: timer presets from `timerMinutes` plus short rest presets, beep and vibration on finish, wake lock, tick reset.
- Make jump chips scroll smoothly to sections (`scroll-mt` on sections, reduced-motion respected).
- Add `test/timer.test.mjs` and `test/storage.test.mjs`.

### ✓ Step 4: Migrate the 10 workouts to Markdown and remove old files
All 10 workouts exist as `workouts/*.md`, the old HTML and session script are removed, and the site builds and verifies cleanly.

- Convert each HTML page to the contract, keeping wording, doses and demo links: leg-day-circuit, runner-lower-body-workout, the strength that shows up late, endurance-cyclist-plan, triathlon-gym-plan, triathlon-strength-conditioning, swim-pre-activation, swimmer-gym-teen and the two youth-runner plans.
- Normalise irregular pages: one card per warm-up item, phase tabs become sections, notes and nutrition become note boxes or callouts, Weekly Training Schedule removed. Existing emojis in headings are kept where they help communicate the section.
- Delete the root workout `*.html` files, `index.html` and `scripts/session-controls.js`.
- Add `scripts/verify.mjs` (card counts equal exercise headings, no CDN, links, redirects) and run build, tests, verify and a preview check.

### ✓ Step 5: Write README and Netlify configuration
A new plan can be added and the site deployed to Netlify by following `README.md` alone.

- Add `netlify.toml`: `npm run build`, `publish = "dist"`, Node 20, asset cache and security headers, 301 redirects from every old `*.html` URL to `/workouts/<slug>/`.
- Write `README.md`: what the project is, local commands, the Markdown contract with a copy-paste template and field table, how sport colours work and how to add a sport, tick-reset warning when reordering exercises, deployment (GitHub plus Netlify, Netlify CLI, drag-and-drop), troubleshooting.
- Check that every command in the README works as written.