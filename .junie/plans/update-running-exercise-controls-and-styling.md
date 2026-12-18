---
sessionId: session-260929-130824-1cet
---

# Requirements

### Overview & Goals
Update `the_strength_that_shows_up_late.html` to align with the visual styling, theme support, and interactive session controls used in other running workouts across the repository (e.g. `runner-lower-body-workout.html`).

### Scope
- **In Scope:**
  - Standardize Tailwind configuration with `darkMode: 'media'` and the green/emerald `brand` palette.
  - Implement full light and dark mode styles (`bg-slate-50 dark:bg-slate-950`, `text-slate-900 dark:text-slate-100`, etc.).
  - Add the standard `← Back to Dashboard` navigation link.
  - Standardize exercise card structure using `[data-exercise-card]` to integrate with `scripts/session-controls.js`.
  - Add the floating bottom session control bar with "Keep Awake" screen wake lock toggle, progress tracker, and reset button.
  - Preserve all existing content: 3 blocks (Warm-up & Activation, Main Strength, Accessory & Stability), exercise progressions, "Coach's Eye" callouts, evidence accordions, 50-minute countdown timer, and Teen vs Adult profile weight recommendations.
- **Out of Scope:**
  - Modifying other workout HTML files or changing `scripts/session-controls.js`.
  - Altering the underlying training advice or research references.

### User Stories
- **As a runner using the workout hub**, I want `the_strength_that_shows_up_late.html` to match the look, feel, and navigation of other running workouts so that my user experience is consistent.
- **As an athlete working out in the gym**, I want a "Keep Awake" toggle so my phone screen doesn't turn off mid-session.
- **As an athlete tracking my session**, I want to tap exercise cards to mark them complete and track my total progress with a single-click reset option.
- **As a user viewing in light or dark system appearance**, I want the page to automatically adapt with clear contrast and polished styling.

### Functional Requirements
- **Theme & Dark Mode Support:** Configure Tailwind CSS `darkMode: 'media'` with responsive slate neutrals and emerald brand accents that react automatically to the user's system preferences.
- **Session Controls Bar:** Fixed bottom floating bar matching `runner-lower-body-workout.html` containing:
  - Keep Awake switch powered by Screen Wake Lock API.
  - Completed counter showing `X/Y Done`.
  - Reset button to clear all completed states.
- **Card Task Completion:** Automatic insertion of circular done/undone indicator buttons on each card via `session-controls.js`.
- **Navigation:** Back link navigating to `index.html`.
- **Interactive Widgets:** Retain functioning 50-minute countdown timer (Start/Pause/Reset) and Teen vs Adult load toggle.

# Technical Design

### Current Implementation
- `the_strength_that_shows_up_late.html` currently uses a custom dark-only stylesheet (`.glass-panel`, `.bg-slate-950`) without Tailwind `darkMode` configuration or light mode support.
- Exercise cards currently embed manual `<input type="checkbox">` elements instead of conforming to the `data-exercise-card` contract used by `scripts/session-controls.js`.
- It lacks the fixed bottom `#session-controls` toolbar (Keep Awake, progress display, reset button) and the back link to `index.html`.

### Key Decisions
1. **Design System & Palette Alignment:**
   - Adopt Tailwind configuration with `darkMode: 'media'` and the emerald `brand` color scale from `runner-lower-body-workout.html`.
   - Apply base font `-apple-system, 'Segoe UI', Roboto, system-ui, sans-serif` for consistency across all workout views.
2. **Session Controls Integration:**
   - Add `data-exercise-card` to each of the 7 workout cards across the 3 blocks.
   - Remove manual checkboxes and attach `scripts/session-controls.js` to handle card completion, opacity fading, and progress tallying.
   - Include the standard `#session-controls` floating toolbar template at the bottom of the body.
3. **Preserving Workout-Specific Features:**
   - Restyle the Teen vs Adult profile selector into a modern segmented pill control compatible with light and dark mode.
   - Restyle the 50-minute countdown timer to sit cleanly in the header or overview section with polished slate/emerald badge styling.
   - Preserve all detailed evidence and research dropdown accordions (`<details>` / `<summary>`) with updated styling.

### Component Structure
```mermaid
graph TD
    A[index.html Dashboard] -->|Opens| B[the_strength_that_shows_up_late.html]
    B --> C[Header & Nav: Back Link, Title, 50m Timer, Teen/Adult Toggle]
    B --> D[Session Overview: Pay-off Banner & Snapshot]
    B --> E[Block 1: Warm-up & Activation Cards data-exercise-card]
    B --> F[Block 2: Main Strength Cards data-exercise-card]
    B --> G[Block 3: Accessory & Stability Cards data-exercise-card]
    B --> H[Footer: Credits, Research References, Disclaimer]
    B --> I[Floating Toolbar: Keep Awake, Progress Text, Reset Button]
    I -.->|Controlled by| J[scripts/session-controls.js]
    J -.->|Attaches completion button & tracks status| E
    J -.->|Attaches completion button & tracks status| F
    J -.->|Attaches completion button & tracks status| G
```

### Proposed Changes Summary
- **File to modify:** `the_strength_that_shows_up_late.html`
- **Head & Config:**
  - Add Tailwind `darkMode: 'media'` config block with `brand` palette.
  - Update font stack to system fonts.
- **Body & Header:**
  - Add `bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen transition-colors duration-300`.
  - Add `← Back to Dashboard` link.
  - Modernize header with gradient title, profile badge, timer, and weight toggle.
- **Cards & Blocks:**
  - Wrap each exercise unit in `<div data-exercise-card class="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">`.
  - Add emerald vertical indicator tag `<div class="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-2xl bg-emerald-500"></div>`.
  - Style Coach's Eye boxes with subtle amber/slate background.
  - Modernize `<details>` programming/evidence accordions.
- **Controls & Script:**
  - Add `#session-controls` container.
  - Link `scripts/session-controls.js`.

# Testing

### Validation Approach
- Verify responsive layout and visual consistency with `runner-lower-body-workout.html`.
- Verify light and dark mode color contrast and typography.
- Verify interactive behaviors in browser environment.

### Key Scenarios
1. **Back Navigation:** Clicking `← Back to Dashboard` successfully leads back to `index.html`.
2. **Session Completion:**
   - Tapping an exercise card completion button marks the card as done (dims opacity, changes circular icon to checkmark).
   - The bottom progress counter accurately reflects `X/7 Done`.
   - Clicking the Reset button clears all completed cards and resets counter to `0/7 Done`.
3. **Keep Awake Toggle:** Toggling "Keep Awake" requests Wake Lock (or handles environments without Wake Lock gracefully without console exceptions).
4. **Weight Profile Toggle:** Clicking "Teen (16yo, 51kg)" and "Adult Male (50yo)" swaps the displayed recommended loads on all cards.
5. **Countdown Timer:** Starting, pausing, and resetting the 50:00 timer functions correctly.
6. **Dark / Light Mode:** Page renders cleanly with readable text, borders, and badges in both color modes.

# Delivery Steps

### ✓ Step 1: Standardize page layout, dark mode configuration, and header controls
`the_strength_that_shows_up_late.html` will have the standard Tailwind configuration, theme transition classes, back navigation, and styled header elements.

- Update `<head>` in `the_strength_that_shows_up_late.html` to configure `tailwind.config` with `darkMode: 'media'` and emerald/brand palette matching `runner-lower-body-workout.html`.
- Add the `← Back to Dashboard` navigation link to `index.html`.
- Refactor the page container to use standard responsive container classes (`max-w-3xl` or `max-w-4xl`, `bg-slate-50 dark:bg-slate-950`).
- Redesign the header, pay-off banner, weight profile toggle (Teen vs Adult), and session timer to match the modern card and badge styling in both light and dark modes.

### ✓ Step 2: Refactor workout blocks and exercise cards to runner card styling
All exercise cards across Blocks 1, 2, and 3 will match the runner workout visual design and support automated session controls.

- Add `data-exercise-card` and standard group/card classes (`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm`) to each exercise card.
- Remove redundant custom inline checkboxes so that `session-controls.js` can manage task completion and progress tracking automatically.
- Restyle exercise tags, left accent indicator bars (`bg-emerald-500`), Coach's Eye callout containers, load recommendations, and expandable evidence/programming accordions.
- Update Block headers (01 Warm-up & Activation, 02 Main Strength, 03 Accessory & Stability) and credit/disclaimer footer to support light and dark theme semantics.

### ✓ Step 3: Integrate session controls toolbar and verify interactivity
The bottom session bar with Keep Awake and task progress tracker is fully functional and interactive widgets operate seamlessly.

- Add the standard `#session-controls` floating toolbar HTML markup with the wake lock toggle, progress counter (`#progress-text`), and reset button (`#reset-session`).
- Include `<script src="scripts/session-controls.js"></script>` at the end of the document.
- Retain and verify the JavaScript logic for the 50-minute countdown timer and the Teen vs Adult weight profile toggle.
- Verify completion toggling, progress counting, wake lock, and light/dark theme appearance.