import { esc, layout } from './layout.js';
import { FOCUS } from './workout.js';
import { SPORTS } from '../sports.js';

const SITE = 'Gym Workout Hub';

function card({ slug, workout }) {
  const { meta } = workout;
  const sport = SPORTS[meta.sport];
  const search = [meta.title, meta.subtitle, meta.description, ...meta.tags, sport.label].join(' ').toLowerCase();
  const tags = meta.tags
    .slice(0, 2)
    .map((t) => `<span class="rounded-full border border-slate-200 px-3 py-0.5 dark:border-slate-700">${esc(t)}</span>`)
    .join('');
  return `<li data-workout-card data-sport="${esc(meta.sport)}" data-search="${esc(search)}">
        <a href="/workouts/${esc(slug)}/" class="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition motion-safe:hover:-translate-y-0.5 hover:shadow-md ${FOCUS} dark:border-slate-800 dark:bg-slate-900">
          <span aria-hidden="true" class="h-2 w-full bg-brand-500"></span>
          <span class="flex grow flex-col gap-3 p-5">
            <span class="flex items-start justify-between gap-3">
              <span class="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-800 dark:bg-brand-950 dark:text-brand-200">${esc(sport.label)}</span>
              ${meta.duration ? `<span class="text-sm font-medium text-slate-600 dark:text-slate-300">${esc(meta.duration)}</span>` : ''}
            </span>
            <span class="text-xl leading-snug font-bold">${esc(meta.title)}</span>
            <span class="text-slate-600 dark:text-slate-300">${esc(meta.description)}</span>
            ${tags ? `<span class="mt-auto flex flex-wrap gap-2 pt-1 text-sm font-medium text-slate-600 dark:text-slate-300">${tags}</span>` : ''}
          </span>
        </a>
      </li>`;
}

export function dashboardPage({ workouts, assets }) {
  const chip =
    'chip inline-flex min-h-11 items-center rounded-full border border-slate-300 bg-slate-100 px-5 text-sm font-semibold text-slate-800 aria-pressed:border-slate-800 aria-pressed:bg-slate-800 aria-pressed:text-white focus-visible:ring-3 focus-visible:ring-sky-600 focus-visible:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:aria-pressed:border-slate-200 dark:aria-pressed:bg-slate-200 dark:aria-pressed:text-slate-900 dark:focus-visible:ring-sky-300';
  const present = [...new Set(workouts.map((w) => w.workout.meta.sport))].filter((k) => SPORTS[k]);
  const chips = present
    .map((key) => `<button type="button" class="${chip}" data-filter="${esc(key)}" aria-pressed="false">${esc(SPORTS[key].label)}</button>`)
    .join('\n        ');
  const body = `<main class="mx-auto max-w-5xl px-5 pt-10 pb-16">
      <header class="mb-8">
        <p class="mb-2 text-sm font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300">${SITE}</p>
        <h1 class="text-4xl leading-tight font-extrabold sm:text-5xl">Pick a plan and get to work.</h1>
        <p class="mt-3 max-w-xl text-lg text-slate-600 dark:text-slate-300">Tick off each exercise, time your rests and keep your place even if you refresh.</p>
      </header>
      <div class="mb-4">
        <label for="workout-search" class="sr-only">Search workouts</label>
        <input id="workout-search" type="search" data-search-input placeholder="Search workouts" autocomplete="off" class="min-h-11 w-full rounded-full border border-slate-300 bg-white px-5 text-base focus-visible:ring-3 focus-visible:ring-sky-600 focus-visible:outline-hidden dark:border-slate-700 dark:bg-slate-900 dark:focus-visible:ring-sky-300">
      </div>
      <div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by sport" data-filter-group>
        <button type="button" class="${chip}" data-filter="all" aria-pressed="true">All</button>
        ${chips}
      </div>
      <p class="mb-4 text-sm font-semibold text-slate-600 dark:text-slate-300" data-count aria-live="polite">${workouts.length} ${workouts.length === 1 ? 'plan' : 'plans'}</p>
      <ul class="grid gap-4 md:grid-cols-2" data-workout-list>
      ${workouts.map(card).join('\n      ')}
      </ul>
      <p data-empty hidden class="mt-6 text-slate-600 dark:text-slate-300">No workouts match your search.</p>
    </main>`;
  return layout({
    title: `${SITE} | Workout plans`,
    description: 'Mobile-first workout plans for gym, running, cycling, triathlon and swimming, with tick boxes and a countdown timer.',
    body,
    assets,
    scripts: ['filter.js'],
  });
}
