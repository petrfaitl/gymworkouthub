import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWorkouts, resolveWorkoutsDir } from './build.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

// Old standalone pages and the workout each one became (redirected in netlify.toml).
export const LEGACY_REDIRECTS = {
  'leg-day-circuit.html': 'leg-day-circuit',
  'runner-lower-body-workout.html': 'runner-lower-body-workout',
  'the_strength_that_shows_up_late.html': 'strength-that-shows-up-late',
  'endurance-cyclist-plan.html': 'endurance-cyclist-plan',
  'triathlon-gym-plan.html': 'triathlon-gym-plan',
  'triathlon-strength-conditioning.html': 'triathlon-strength-conditioning',
  'swim-pre-activation.html': 'swim-pre-activation',
  'swimmer-gym-teen.html': 'swimmer-gym-teen',
  'youth-runner-strength-build-up.html': 'youth-runner-strength-build-up',
  'youth-runner-strength-conditioning.html': 'youth-runner-strength-conditioning',
};

const errors = [];
const fail = (message) => errors.push(message);

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return htmlFiles(full);
    return name.endsWith('.html') ? [full] : [];
  });
}

function resolvesInDist(url) {
  const path = decodeURIComponent(url.split('#')[0].split('?')[0]);
  const target = join(dist, path);
  if (existsSync(target) && statSync(target).isFile()) return true;
  return existsSync(join(target, 'index.html'));
}

if (!existsSync(dist)) {
  console.error('dist/ not found. Run "npm run build" first.');
  process.exit(1);
}

const workouts = loadWorkouts(resolveWorkoutsDir(root));
const pages = htmlFiles(dist);

// Card counts match the exercise headings in each Markdown file.
for (const { slug, file, workout } of workouts) {
  const page = join(dist, 'workouts', slug, 'index.html');
  if (!existsSync(page)) {
    fail(`${file}: no built page at workouts/${slug}/index.html`);
    continue;
  }
  const html = readFileSync(page, 'utf8');
  const cards = (html.match(/<article data-exercise-card/g) ?? []).length;
  if (cards !== workout.exerciseCount) fail(`${file}: page has ${cards} exercise cards but the Markdown has ${workout.exerciseCount}`);
  if (!html.includes('data-session-bar')) fail(`${file}: session bar missing`);
  if (!new RegExp(`<html lang="en" data-sport="${workout.meta.sport}">`).test(html)) fail(`${file}: data-sport is not "${workout.meta.sport}"`);
  const chips = (html.match(/class="chip /g) ?? []).length;
  if (chips !== workout.sections.length) fail(`${file}: ${chips} jump chips but ${workout.sections.length} sections`);
}

const dashboard = readFileSync(join(dist, 'index.html'), 'utf8');
const listed = (dashboard.match(/data-workout-card/g) ?? []).length;
if (listed !== workouts.length) fail(`dashboard lists ${listed} workouts but there are ${workouts.length} Markdown files`);

// No CDN, no dead internal links or assets.
for (const page of pages) {
  const rel = page.slice(dist.length + 1);
  const html = readFileSync(page, 'utf8');
  if (/cdn\.tailwindcss\.com/i.test(html)) fail(`${rel}: still loads the Tailwind CDN`);
  if (/<script[^>]+src="https?:/i.test(html) || /<link[^>]+href="https?:[^>]*stylesheet/i.test(html)) fail(`${rel}: loads a remote script or stylesheet`);
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    if (!resolvesInDist(url)) fail(`${rel}: dead internal link ${url}`);
  }
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
    if (!html.includes(`id="${id}"`)) fail(`${rel}: jump link #${id} has no target`);
  }
}

// Installable app and offline cache.
const manifestPath = join(dist, 'manifest.webmanifest');
if (!existsSync(manifestPath)) {
  fail('manifest.webmanifest is missing from dist/');
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  for (const icon of manifest.icons ?? []) {
    if (!resolvesInDist(icon.src)) fail(`manifest.webmanifest: icon ${icon.src} is missing from dist/`);
  }
}
if (!existsSync(join(dist, 'apple-touch-icon.png'))) fail('apple-touch-icon.png is missing from dist/');
const swPath = join(dist, 'sw.js');
if (!existsSync(swPath)) {
  fail('sw.js is missing from dist/');
} else if (/__BUILD_VERSION__|__PRECACHE__/.test(readFileSync(swPath, 'utf8'))) {
  fail('sw.js still has unfilled placeholders');
}

// Netlify settings and old URL redirects.
const tomlPath = join(root, 'netlify.toml');
if (!existsSync(tomlPath)) {
  fail('netlify.toml is missing');
} else {
  const toml = readFileSync(tomlPath, 'utf8');
  if (!/command\s*=\s*"npm run build"/.test(toml)) fail('netlify.toml: build command should be "npm run build"');
  if (!/publish\s*=\s*"dist"/.test(toml)) fail('netlify.toml: publish should be "dist"');
  if (!/NODE_VERSION\s*=\s*"20"/.test(toml)) fail('netlify.toml: NODE_VERSION should be "20"');
  const slugs = new Set(workouts.map((w) => w.slug));
  for (const [oldFile, slug] of Object.entries(LEGACY_REDIRECTS)) {
    if (!slugs.has(slug)) {
      fail(`legacy page ${oldFile} maps to "${slug}" but workouts/${slug}.md does not exist`);
      continue;
    }
    const block = new RegExp(`from\\s*=\\s*"/${oldFile.replace(/[.]/g, '\\.')}"[^\\[]*?to\\s*=\\s*"/workouts/${slug}/"[^\\[]*?status\\s*=\\s*301`, 's');
    if (!block.test(toml)) fail(`netlify.toml: missing 301 redirect /${oldFile} -> /workouts/${slug}/`);
  }
}

if (errors.length > 0) {
  console.error(`Verify failed with ${errors.length} problem${errors.length === 1 ? '' : 's'}:`);
  for (const message of errors) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`Verify OK: ${workouts.length} workouts, ${pages.length} pages, no CDN, no dead links, redirects present.`);
