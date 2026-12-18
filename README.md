# Gym Workout Hub

Mobile-first workout plans built from Markdown. Each workout is one `.md` file in `workouts/`. A Node build script turns the files into a static site (dashboard plus one page per workout), styled with Tailwind CSS v4. There is no runtime CDN and no backend.

Every workout page has tick boxes, section jump chips and a fixed session bar (countdown timer, Keep Awake, progress, reset). Ticks are saved in the browser.

## Local commands

Requires Node 20 or newer.

```bash
npm ci            # install dependencies
npm run build     # compile CSS and generate dist/
npm test          # parser, build, timer and storage tests
npm run verify    # check the built site (card counts, links, redirects, no CDN)
npm run preview   # serve dist/ at http://localhost:4173 (PORT=... to change)
```

Run `npm run build` before `npm run verify` and `npm run preview`.

## Add a workout

1. Copy `workouts/_template.md` to `workouts/my-plan.md` (lowercase, hyphens; the file name becomes the URL `/workouts/my-plan/`).
2. Edit the front matter and the body.
3. Run `npm run build`. Errors show the file and line.
4. Commit and push. Netlify rebuilds the site, and the dashboard picks up the new plan automatically.

Files that start with `_` are ignored by the build.

## Markdown structure

```markdown
---
title: Swimmer Gym Plan          # required
subtitle: Safe bulk & injury prevention
sport: swim                      # required: legs | runner | cyclist | tri | swim
description: Shown on the dashboard card.   # required
tags: [Swimming, Youth]          # the first two show on the card
duration: ~45 min
timerMinutes: 45                 # optional: adds a "Workout (45 min)" timer preset
facts:                           # optional header chips
  Swimmer: 13yo
  Frequency: 1-2 sessions / week
---

Optional intro paragraph.

## 🔥 Warm-up (10 min)           <- section, also a jump chip

### Arm Circles                  <- exercise card (has a Sets field)
- Sets: 10 each way
- Cue: Slow and controlled
- Demo: https://www.youtube.com/watch?v=...

## 📝 Notes

### Philosophy                   <- no field list = note box
- Build muscle safely.

> Report any joint pain immediately.   <- callout
```

Rules:

- Text before the first `##` is the intro (paragraphs, or a `>` callout).
- `##` starts a section. `###` is an exercise (when followed by a field list containing `Sets`) or a note box (when it has normal text or lists).
- `#`, `####`, raw HTML and images are not allowed.
- Paragraphs, lists, `>` callouts and tables can go in any section or note box.
- Emojis are welcome in headings and text.
- Links must be `https://`.

### Front matter fields

| Field | Required | Notes |
|---|---|---|
| `title` | yes | Page and card title |
| `sport` | yes | `legs`, `runner`, `cyclist`, `tri` or `swim`; sets the colour |
| `description` | yes | Dashboard card text |
| `subtitle` | no | Shown under the title |
| `tags` | no | List of words |
| `duration` | no | Free text, shown in the header and on the card |
| `timerMinutes` | no | Number; adds a workout-length timer preset |
| `facts` | no | `Name: value` pairs shown as header chips |

### Exercise fields

| Field | Required | Meaning |
|---|---|---|
| `Sets` | yes | Dose, e.g. `3 x 10` |
| `Load` | no | Weight or intensity |
| `Rest` | no | Rest time |
| `Tag` | no | Short category label |
| `Cue` | no | Coaching cue |
| `Why` | no | Purpose of the exercise |
| `Equipment` | no | What you need |
| `Demo` | no | Plain `https://` link; shows a "Watch demo" button |

Unknown fields fail the build and suggest the closest match.

**Warning:** exercise tick ids follow the order of exercises in the file (`ex-1`, `ex-2`, ...). Reordering, adding or removing exercises in a workout resets its saved ticks for people who already ticked some.

## Sport colours

Each sport has a palette in `src/sports.js`. The build writes them to `sports.css` as `--brand-50 ... --brand-950` variables under `[data-sport="..."]`. The workout page and each dashboard card set `data-sport` from the front matter, so templates only use classes like `bg-brand-700`.

To add a sport, add an entry in `src/sports.js` (label plus 11 shades from 50 to 950), then use its key as `sport:` in a workout. Nothing else changes.

## Old URLs

The previous standalone pages (for example `/swimmer-gym-teen.html`) are redirected with 301 to `/workouts/<slug>/` in `netlify.toml`.

## Deploy to Netlify

`netlify.toml` already sets the build command (`npm run build`), the publish folder (`dist`) and Node 20.

**GitHub (recommended)**

1. Push the repository to GitHub.
2. In Netlify choose Add new site, then Import an existing project, and pick the repository.
3. Keep the detected settings and deploy. Every push redeploys.

**Netlify CLI**

```bash
npm install -g netlify-cli
netlify login
npm run build
netlify deploy --dir=dist          # draft deploy
netlify deploy --dir=dist --prod   # production deploy
```

**Drag and drop**

1. Run `npm run build`.
2. Drag the `dist` folder onto the Netlify Drop page (app.netlify.com/drop).

Note that redirects and headers from `netlify.toml` only apply with the GitHub or CLI methods.

## Troubleshooting

- **`Build failed: file.md:12: ...`**: open that file at that line. The message says what is wrong (missing field, unknown sport, unknown exercise field, bad link).
- **`dist/assets/styles.css not found`**: run `npm run build`, not `node scripts/build.mjs` directly.
- **A plan is missing from the dashboard**: check the file ends in `.md` and does not start with `_`.
- **Ticks disappeared**: exercises were reordered or removed (see the warning above), or browser data was cleared.
- **Keep Awake button is missing**: the browser does not support the Wake Lock API.
- **Duplicate slug**: two files map to the same URL (for example `a_b.md` and `a-b.md`); rename one.
