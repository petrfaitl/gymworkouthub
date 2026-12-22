import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWorkout } from './workout-parser.mjs';
import { sportsCss } from '../src/sports.js';
import { dashboardPage } from '../src/templates/dashboard.js';
import { workoutPage } from '../src/templates/workout.js';
import { notFoundPage } from '../src/templates/layout.js';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '..');

export function resolveWorkoutsDir(root = projectRoot) {
  if (process.env.WORKOUTS_DIR) return resolve(process.env.WORKOUTS_DIR);
  return join(root, 'workouts');
}

const hash = (content) => createHash('sha256').update(content).digest('hex').slice(0, 10);

// foo_bar.md and foo-bar.md both become the slug "foo-bar", which is how duplicates are caught.
export const slugOf = (file) => file.replace(/\.md$/i, '').toLowerCase().replace(/_/g, '-');

export function loadWorkouts(workoutsDir) {
  if (!existsSync(workoutsDir)) {
    throw new Error(`workouts folder not found at ${workoutsDir}. Create workouts/<name>.md files (or set WORKOUTS_DIR).`);
  }
  const files = readdirSync(workoutsDir)
    .filter((f) => f.toLowerCase().endsWith('.md') && !f.startsWith('_'))
    .sort();
  if (files.length === 0) throw new Error(`no workouts found in ${workoutsDir}; add a .md file (files starting with _ are ignored)`);

  const seen = new Map();
  return files.map((file) => {
    const slug = slugOf(file);
    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw new Error(`${file}: the file name must use letters, digits, hyphens or underscores only`);
    }
    if (seen.has(slug)) throw new Error(`${file}: duplicate slug "${slug}" (same as ${seen.get(slug)})`);
    seen.set(slug, file);
    const workout = parseWorkout(readFileSync(join(workoutsDir, file), 'utf8'), { file });
    return { slug, file, workout };
  });
}

export function buildSite({ workoutsDir, outDir, css, jsDir = join(projectRoot, 'src', 'js'), publicDir = join(projectRoot, 'public'), swSource = join(projectRoot, 'src', 'sw.js') }) {
  const workouts = loadWorkouts(workoutsDir);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'assets'), { recursive: true });

  const cssName = `styles.${hash(css)}.css`;
  writeFileSync(join(outDir, 'assets', cssName), css);
  const sports = sportsCss();
  const sportsName = `sports.${hash(sports)}.css`;
  writeFileSync(join(outDir, 'assets', sportsName), sports);

  const jsFiles = existsSync(jsDir) ? readdirSync(jsDir).filter((f) => f.endsWith('.js')).sort() : [];
  const jsHash = hash(jsFiles.map((f) => readFileSync(join(jsDir, f), 'utf8')).join('\n'));
  if (jsFiles.length > 0) cpSync(jsDir, join(outDir, 'assets', 'js', jsHash), { recursive: true });

  const assets = {
    css: `/assets/${cssName}`,
    sportsCss: `/assets/${sportsName}`,
    js: (name) => {
      if (!jsFiles.includes(name)) throw new Error(`Template asks for src/js/${name} which does not exist`);
      return `/assets/js/${jsHash}/${name}`;
    },
  };

  const outputs = [
    ['index.html', dashboardPage({ workouts, assets })],
    ['404.html', notFoundPage({ assets })],
    ...workouts.map((w) => [`workouts/${w.slug}/index.html`, workoutPage({ slug: w.slug, workout: w.workout, assets })]),
  ];
  for (const [path, html] of outputs) {
    const target = join(outDir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
  }

  const publicFiles = existsSync(publicDir) ? readdirSync(publicDir).filter((f) => !f.startsWith('.')).sort() : [];
  for (const file of publicFiles) copyFileSync(join(publicDir, file), join(outDir, file));

  const urlOf = (path) => (path === 'index.html' ? '/' : `/${path.replace(/index\.html$/, '')}`);
  const precache = [
    ...outputs.map(([p]) => urlOf(p)),
    `/assets/${cssName}`,
    `/assets/${sportsName}`,
    ...jsFiles.map((f) => `/assets/js/${jsHash}/${f}`),
    ...publicFiles.map((f) => `/${f}`),
  ];
  const version = hash([
    ...outputs.map(([, html]) => html),
    ...precache,
    ...publicFiles.map((f) => readFileSync(join(publicDir, f), 'base64')),
  ].join('\n'));
  const sw = readFileSync(swSource, 'utf8')
    .replace('__BUILD_VERSION__', () => version)
    .replace('__PRECACHE__', () => JSON.stringify(precache, null, 2));
  writeFileSync(join(outDir, 'sw.js'), sw);

  return { workouts, outputs: outputs.map(([p]) => p), cssName, sportsName, jsHash, version, precache };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const workoutsDir = resolveWorkoutsDir();
  const outDir = join(projectRoot, 'dist');
  const cssPath = join(outDir, 'assets', 'styles.css');
  console.log(`Reading workouts from ${workoutsDir}`);
  try {
    if (!existsSync(cssPath)) throw new Error(`${cssPath} not found; run "npm run build" (it compiles the CSS first)`);
    const css = readFileSync(cssPath, 'utf8');
    const result = buildSite({ workoutsDir, outDir, css });
    console.log(`Built ${result.outputs.length} pages: ${result.outputs.join(', ')}`);
  } catch (error) {
    console.error(`Build failed: ${error.message}`);
    process.exit(1);
  }
}
