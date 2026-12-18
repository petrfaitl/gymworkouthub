import { esc, layout } from './layout.js';
import { icons } from './icons.js';
import { SPORTS } from '../sports.js';
import { presetList } from '../js/timer.js';

const SITE = 'Gym Workout Hub';

export const FOCUS =
  'focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:focus-visible:ring-brand-300';

const CHIP = 'rounded-2xl bg-brand-100 px-3 py-1 font-semibold text-brand-800 dark:bg-brand-950 dark:text-brand-200';

function exerciseCard(row) {
  const id = row.id;
  const chips = [
    `<p class="${CHIP}"><span class="sr-only">Sets: </span>${row.sets}</p>`,
    row.load ? `<p class="${CHIP}"><span class="font-normal">Load:</span> ${row.load}</p>` : '',
    row.rest ? `<p class="${CHIP}"><span class="font-normal">Rest:</span> ${row.rest}</p>` : '',
    row.tag ? `<p class="rounded-2xl border border-brand-200 px-3 py-1 font-semibold text-brand-800 dark:border-slate-700 dark:text-brand-200"><span class="sr-only">Tag: </span>${row.tag}</p>` : '',
  ]
    .filter(Boolean)
    .join('\n                ');
  const detail = (label, value) =>
    value
      ? `<p class="text-slate-600 dark:text-slate-300"><span class="font-semibold text-slate-900 dark:text-slate-100">${label}:</span> ${value}</p>`
      : '';
  const demo = row.demoUrl
    ? `<a href="${esc(row.demoUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white hover:bg-brand-800 ${FOCUS} dark:bg-brand-300 dark:text-brand-950 dark:hover:bg-brand-200"><span aria-hidden="true">▶</span>Watch demo<span class="sr-only"> of ${esc(row.nameText)} on YouTube (opens in a new tab)</span></a>`
    : '';
  return `<article data-exercise-card id="${id}" class="group flex gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs transition has-checked:opacity-70 dark:border-slate-800 dark:bg-slate-900">
            <span class="relative size-11 shrink-0">
              <input type="checkbox" id="${id}-check" class="peer absolute inset-0 size-11 cursor-pointer opacity-0">
              <span aria-hidden="true" class="pointer-events-none absolute inset-1.5 rounded-full border-2 border-brand-600 transition peer-checked:bg-brand-600 peer-focus-visible:ring-3 peer-focus-visible:ring-brand-600 dark:border-brand-400 dark:peer-checked:bg-brand-400 dark:peer-focus-visible:ring-brand-300"></span>
              <span aria-hidden="true" class="pointer-events-none absolute inset-0 flex items-center justify-center text-lg font-bold text-white opacity-0 transition peer-checked:opacity-100 dark:text-brand-950">✓</span>
            </span>
            <div class="min-w-0 grow space-y-2">
              <label for="${id}-check" class="block cursor-pointer text-lg leading-snug font-bold group-has-checked:line-through">${row.name}</label>
              <div class="flex flex-wrap gap-2 text-sm">
                ${chips}
              </div>
              ${detail('Cue', row.cue)}
              ${detail('Why', row.why)}
              ${detail('Equipment', row.equipment)}
              ${demo}
            </div>
          </article>`;
}

function table(block) {
  const head = block.headers
    .map((h) => `<th scope="col" class="px-4 py-3 text-sm font-bold">${esc(h)}</th>`)
    .join('');
  const rows = block.rows
    .map(
      (cells) =>
        `<tr class="border-t border-slate-200 dark:border-slate-800">${cells
          .map(
            (cell, i) =>
              `<td data-label="${esc(block.headers[i])}" class="px-4 py-3 align-top ${i === 0 ? 'font-semibold' : ''}">${cell}</td>`
          )
          .join('')}</tr>`
    )
    .join('\n          ');
  return `<div class="resp-table my-4 overflow-hidden rounded-3xl border border-slate-200 bg-white text-sm leading-relaxed dark:border-slate-800 dark:bg-slate-900">
        <table class="w-full text-left">
          <thead class="bg-brand-100 text-brand-900 dark:bg-slate-800 dark:text-slate-100"><tr>${head}</tr></thead>
          <tbody>
          ${rows}
          </tbody>
        </table>
      </div>`;
}

function simple(b) {
  switch (b.type) {
    case 'paragraph':
      return `<p class="my-3 leading-relaxed">${b.html}</p>`;
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      const style = b.ordered ? 'list-decimal' : 'list-disc';
      return `<${tag} class="my-3 ${style} space-y-1.5 pl-6 leading-relaxed marker:text-brand-600 dark:marker:text-brand-300">${b.items
        .map((i) => `<li>${i}</li>`)
        .join('')}</${tag}>`;
    }
    case 'callout':
      return `<aside role="note" class="my-4 rounded-3xl border border-brand-300 bg-brand-50 px-4 py-3 text-brand-900 dark:border-brand-800 dark:bg-brand-950 dark:text-brand-100">${b.blocks.map(simple).join('')}</aside>`;
    case 'table':
      return table(b);
    default:
      throw new Error(`Unknown block type ${b.type}`);
  }
}

function noteBox(b) {
  return `<section class="my-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 class="text-lg font-bold">${b.title}</h3>
          ${b.blocks.map(simple).join('\n          ')}
        </section>`;
}

// Consecutive exercises share one grid: 1 column on phones, 2 from md.
function blocks(list) {
  const out = [];
  let run = [];
  const flush = () => {
    if (run.length === 0) return;
    out.push(`<div class="my-4 grid gap-3 md:grid-cols-2">
          ${run.map(exerciseCard).join('\n          ')}
        </div>`);
    run = [];
  };
  for (const b of list) {
    if (b.type === 'exercise') {
      run.push(b);
    } else {
      flush();
      out.push(b.type === 'note' ? noteBox(b) : simple(b));
    }
  }
  flush();
  return out.join('\n        ');
}

function section(s) {
  return `<section id="${s.id}" aria-labelledby="${s.id}-title" class="mt-12 scroll-mt-4">
      <h2 id="${s.id}-title" class="text-2xl font-extrabold">${s.titleHtml}</h2>
      ${blocks(s.blocks)}
    </section>`;
}

// Copied from trackworkouthub's sessionBar(); its brand/accent tokens both map to the sport brand palette.
function sessionBar(meta, total) {
  const presetButton =
    'inline-flex min-h-11 items-center rounded-full border border-brand-300 bg-brand-100 px-4 text-sm font-semibold text-brand-800 aria-pressed:border-brand-700 aria-pressed:bg-brand-700 aria-pressed:text-white focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-brand-200 dark:aria-pressed:border-brand-300 dark:aria-pressed:bg-brand-300 dark:aria-pressed:text-brand-950 dark:focus-visible:ring-brand-300';
  const iconButton =
    'inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-full border border-brand-300 bg-brand-100 p-3 text-brand-800 focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-brand-200 dark:focus-visible:ring-brand-300';
  const presets = presetList(meta.timerMinutes)
    .map(
      (p) =>
        `<button type="button" class="${presetButton}" data-preset-seconds="${p.seconds}" aria-pressed="false">${esc(p.label)}</button>`
    )
    .join('\n            ');
  return `<p data-live class="sr-only" aria-live="polite"></p>
    <div data-session-bar hidden class="session-bar fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-lg backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div class="mx-auto max-w-3xl space-y-3 px-4 py-2">
        <div id="timer-panel" data-timer-panel hidden class="space-y-3 rounded-3xl border border-brand-300 bg-brand-50 p-4 dark:border-slate-700 dark:bg-slate-950">
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-bold text-brand-800 dark:text-brand-200">Countdown timer</p>
            <p data-timer-readout role="timer" class="text-3xl font-extrabold tabular-nums text-slate-900 data-[state=finished]:text-brand-700 dark:text-slate-100 dark:data-[state=finished]:text-brand-300">0:00</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${presets}
          </div>
          <div class="flex gap-2">
            <button type="button" data-timer-main class="inline-flex min-h-11 grow items-center justify-center rounded-full bg-brand-700 px-5 font-semibold text-white disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:bg-brand-300 dark:text-brand-950 dark:focus-visible:ring-brand-300">Start</button>
            <button type="button" data-timer-reset class="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-brand-300 bg-brand-100 px-5 font-semibold text-brand-800 disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-brand-200 dark:focus-visible:ring-brand-300"><span class="size-4">${icons.reset()}</span>Reset timer</button>
          </div>
        </div>
        <p data-complete hidden class="text-center text-sm font-bold text-brand-700 dark:text-brand-300">All done. Great work!</p>
        <div class="flex items-center gap-2">
          <div class="min-w-0 grow">
            <p data-progress-text aria-live="polite" class="text-sm font-bold">0/${total} done</p>
            <div data-progress-track role="progressbar" aria-label="Exercises done" aria-valuemin="0" aria-valuenow="0" aria-valuemax="${total}" class="mt-1 h-2 overflow-hidden rounded-full bg-brand-100 dark:bg-slate-800">
              <div data-progress-bar class="h-full w-0 rounded-full bg-linear-to-r from-brand-600 to-brand-400 transition-[width] dark:from-brand-400 dark:to-brand-200"></div>
            </div>
          </div>
          <button type="button" data-timer-toggle aria-expanded="false" aria-controls="timer-panel" class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white focus-visible:ring-3 focus-visible:ring-brand-400 focus-visible:outline-hidden dark:bg-brand-300 dark:text-brand-950 dark:focus-visible:ring-brand-600"><span class="size-4">${icons.timer()}</span><span data-timer-display class="tabular-nums">Timer</span></button>
          <button type="button" data-wake-toggle hidden role="switch" aria-checked="false" aria-label="Keep screen awake" class="${iconButton} aria-checked:border-brand-700 aria-checked:bg-brand-700 aria-checked:text-white dark:aria-checked:border-brand-300 dark:aria-checked:bg-brand-300 dark:aria-checked:text-brand-950"><span class="size-5">${icons.bolt()}</span></button>
          <button type="button" data-reset aria-label="Reset all ticks" class="${iconButton}"><span class="size-5">${icons.reset()}</span></button>
        </div>
      </div>
    </div>`;
}

export function workoutPage({ slug, workout, assets }) {
  const { meta } = workout;
  const sport = SPORTS[meta.sport];
  const nav = workout.sections
    .map(
      (s) =>
        `<a href="#${s.id}" class="chip inline-flex min-h-11 shrink-0 items-center rounded-full border border-brand-300 bg-brand-100 px-4 text-sm font-semibold text-brand-800 ${FOCUS} dark:border-slate-700 dark:bg-slate-800 dark:text-brand-200">${esc(s.title)}</a>`
    )
    .join('\n          ');
  const facts = meta.facts
    .map(
      (f) =>
        `<li class="rounded-full border border-slate-200 px-3 py-1 text-slate-600 dark:border-slate-700 dark:text-slate-300"><span class="font-semibold text-slate-900 dark:text-slate-100">${esc(f.name)}:</span> ${esc(f.value)}</li>`
    )
    .join('\n          ');
  const body = `<main class="mx-auto max-w-5xl px-5 pt-6 pb-40">
      <a href="/" class="inline-flex min-h-11 items-center gap-2 rounded-full pr-3 font-semibold text-brand-700 hover:text-brand-900 ${FOCUS} dark:text-brand-300 dark:hover:text-brand-100"><span class="size-5">${icons.back()}</span>All workouts</a>
      <header class="mt-4">
        <div class="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
          <span class="inline-flex items-center rounded-full bg-brand-100 px-3 py-1 text-brand-800 dark:bg-brand-950 dark:text-brand-200">${esc(sport.label)}</span>
          ${meta.duration ? `<span class="rounded-full border border-slate-200 px-3 py-1 text-slate-600 dark:border-slate-700 dark:text-slate-300">${esc(meta.duration)}</span>` : ''}
        </div>
        <h1 class="bg-linear-to-r from-brand-600 to-brand-400 bg-clip-text pb-1 text-4xl leading-tight font-extrabold text-transparent sm:text-5xl dark:from-brand-300 dark:to-brand-100">${esc(meta.title)}</h1>
        ${meta.subtitle ? `<p class="mt-2 text-xl font-semibold text-slate-600 dark:text-slate-300">${esc(meta.subtitle)}</p>` : ''}
        ${workout.intro.map((p) => `<p class="mt-3 max-w-3xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">${p}</p>`).join('')}
        ${facts ? `<ul class="mt-4 flex flex-wrap gap-2 text-sm">\n          ${facts}\n        </ul>` : ''}
      </header>
      <nav aria-label="Jump to a section" class="-mx-5 mt-6 overflow-x-auto px-5">
        <div class="flex gap-2 pb-2">
          ${nav}
        </div>
      </nav>
      ${workout.sections.map(section).join('\n      ')}
    </main>
    ${sessionBar(meta, workout.exerciseCount)}`;
  return layout({
    title: `${meta.title} | ${SITE}`,
    description: meta.description,
    body,
    assets,
    sport: meta.sport,
    scripts: ['session.js'],
    bodyAttrs: `data-slug="${esc(slug)}"${meta.timerMinutes ? ` data-timer-minutes="${esc(meta.timerMinutes)}"` : ''} data-exercise-count="${workout.exerciseCount}"`,
  });
}
