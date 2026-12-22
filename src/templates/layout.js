import { esc } from './inline.js';

export { esc };

export function layout({ title, description, body, assets, scripts = [], bodyAttrs = '', sport = '' }) {
  const scriptTags = scripts
    .map((name) => `<script type="module" src="${assets.js(name)}"></script>`)
    .join('\n    ');
  return `<!doctype html>
<html lang="en"${sport ? ` data-sport="${esc(sport)}"` : ''}>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="color-scheme" content="light dark">
    <meta name="description" content="${esc(description)}">
    <meta name="theme-color" content="#0369a1">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="Workouts">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <title>${esc(title)}</title>
    <link rel="stylesheet" href="${assets.sportsCss}">
    <link rel="stylesheet" href="${assets.css}">
    <script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');</script>
    ${scriptTags}
  </head>
  <body class="min-h-dvh bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100"${bodyAttrs ? ' ' + bodyAttrs : ''}>
    ${body}
  </body>
</html>
`;
}

export function notFoundPage({ assets }) {
  const body = `<main class="mx-auto flex min-h-dvh max-w-3xl flex-col items-start justify-center gap-4 px-5 py-12">
      <h1 class="text-4xl font-extrabold text-brand-700 dark:text-brand-300">Page not found</h1>
      <p class="text-slate-600 dark:text-slate-300">That page does not exist. Head back to the workouts.</p>
      <a href="/" class="inline-flex min-h-11 items-center rounded-full bg-brand-700 px-6 font-semibold text-white focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:bg-brand-300 dark:text-brand-950">All workouts</a>
    </main>`;
  return layout({ title: 'Page not found | Gym Workout Hub', description: 'Page not found.', body, assets });
}
