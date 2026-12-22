import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { buildSite, loadWorkouts, slugOf } from '../scripts/build.mjs';

const workout = (title, sport, exercises = 2) => `---
title: ${title}
sport: ${sport}
description: Description of ${title}.
---

## Main

${Array.from({ length: exercises }, (_, i) => `### Move ${i + 1}\n- Sets: 3 x 10\n`).join('\n')}
`;

let root;
let dir;
before(() => {
  root = mkdtempSync(join(tmpdir(), 'gwh-'));
  dir = join(root, 'workouts');
  mkdirSync(dir);
  writeFileSync(join(dir, 'alpha-plan.md'), workout('Alpha', 'swim', 3));
  writeFileSync(join(dir, 'beta_plan.md'), workout('Beta', 'legs', 2));
  writeFileSync(join(dir, '_ignored.md'), 'not a workout');
});
after(() => rmSync(root, { recursive: true, force: true }));

describe('slugOf', () => {
  it('lower-cases and replaces underscores', () => {
    assert.equal(slugOf('The_Strength.md'), 'the-strength');
  });
});

describe('loadWorkouts', () => {
  it('ignores files starting with an underscore and sorts by name', () => {
    assert.deepEqual(loadWorkouts(dir).map((w) => w.slug), ['alpha-plan', 'beta-plan']);
  });

  it('fails on a duplicate slug', () => {
    const dup = join(root, 'dup');
    mkdirSync(dup);
    writeFileSync(join(dup, 'a-b.md'), workout('One', 'swim'));
    writeFileSync(join(dup, 'a_b.md'), workout('Two', 'swim'));
    assert.throws(() => loadWorkouts(dup), /duplicate slug "a-b"/);
  });

  it('reports the failing file name', () => {
    const bad = join(root, 'bad');
    mkdirSync(bad);
    writeFileSync(join(bad, 'broken.md'), workout('Bad', 'golf'));
    assert.throws(() => loadWorkouts(bad), /broken\.md:\d+: unknown sport "golf"/);
  });

  it('fails when the folder is missing or empty', () => {
    assert.throws(() => loadWorkouts(join(root, 'nope')), /workouts folder not found/);
    const empty = join(root, 'empty');
    mkdirSync(empty);
    assert.throws(() => loadWorkouts(empty), /no workouts found/);
  });
});

describe('buildSite', () => {
  let out;
  let result;
  before(() => {
    out = join(root, 'dist');
    result = buildSite({ workoutsDir: dir, outDir: out, css: 'body{}' });
  });

  it('writes the dashboard, 404 and one page per workout', () => {
    assert.deepEqual(result.outputs.sort(), ['404.html', 'index.html', 'workouts/alpha-plan/index.html', 'workouts/beta-plan/index.html']);
    for (const p of result.outputs) assert.ok(existsSync(join(out, p)), p);
  });

  it('sets data-sport from the front matter and links both stylesheets', () => {
    const alpha = readFileSync(join(out, 'workouts/alpha-plan/index.html'), 'utf8');
    const beta = readFileSync(join(out, 'workouts/beta-plan/index.html'), 'utf8');
    assert.match(alpha, /<html lang="en" data-sport="swim">/);
    assert.match(beta, /<html lang="en" data-sport="legs">/);
    assert.match(alpha, new RegExp(`/assets/${result.sportsName}`));
    assert.match(alpha, new RegExp(`/assets/${result.cssName}`));
  });

  it('defines every sport palette in the sports CSS', () => {
    const css = readFileSync(join(out, 'assets', result.sportsName), 'utf8');
    for (const sport of ['legs', 'runner', 'cyclist', 'tri', 'swim']) {
      assert.match(css, new RegExp(`\\[data-sport="${sport}"\\]\\{--brand-50:#[0-9a-f]{6};`));
    }
    assert.match(css, /--brand-950:#[0-9a-f]{6}\}/);
  });

  it('puts the session bar, jump chips and back link on every workout page', () => {
    for (const slug of ['alpha-plan', 'beta-plan']) {
      const html = readFileSync(join(out, `workouts/${slug}/index.html`), 'utf8');
      assert.match(html, /data-session-bar/);
      assert.match(html, /Countdown timer/);
      assert.match(html, /Reset timer/);
      assert.match(html, /aria-label="Keep screen awake"/);
      assert.match(html, /role="switch"/);
      assert.match(html, /aria-label="Reset all ticks"/);
      assert.match(html, /<span data-timer-display class="tabular-nums">Timer<\/span>/);
      assert.match(html, /aria-label="Jump to a section"/);
      assert.match(html, /href="#sec-1"/);
      assert.match(html, /All workouts<\/a>/);
      assert.match(html, /src="\/assets\/js\/[0-9a-f]+\/session\.js"/);
    }
  });

  it('counts exercise cards and shows the workout-length preset only when timerMinutes is set', () => {
    const alpha = readFileSync(join(out, 'workouts/alpha-plan/index.html'), 'utf8');
    assert.equal((alpha.match(/<article data-exercise-card/g) ?? []).length, 3);
    assert.match(alpha, /0\/3 done/);
    assert.doesNotMatch(alpha, /Workout \(/);
    const timed = join(root, 'timed');
    mkdirSync(timed);
    writeFileSync(join(timed, 'timed.md'), workout('Timed', 'tri').replace('sport: tri', 'sport: tri\ntimerMinutes: 40'));
    buildSite({ workoutsDir: timed, outDir: join(root, 'dist-timed'), css: 'body{}' });
    const html = readFileSync(join(root, 'dist-timed/workouts/timed/index.html'), 'utf8');
    assert.match(html, /data-preset-seconds="2400"[^>]*>Workout \(40 min\)/);
  });

  it('lists every workout and each present sport on the dashboard', () => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    assert.equal((html.match(/data-workout-card/g) ?? []).length, 2);
    assert.match(html, /data-filter="swim"/);
    assert.match(html, /data-filter="legs"/);
    assert.doesNotMatch(html, /data-filter="tri"/);
    assert.match(html, /2 plans/);
  });

  it('copies the scripts into a hashed folder', () => {
    assert.ok(readdirSync(join(out, 'assets', 'js', result.jsHash)).includes('session.js'));
  });
});

describe('installable app and offline cache', () => {
  let out;
  let result;
  before(() => {
    const pub = join(root, 'public');
    mkdirSync(pub);
    writeFileSync(join(pub, 'manifest.webmanifest'), '{}');
    writeFileSync(join(pub, 'icon-192.png'), 'png');
    writeFileSync(join(pub, '.DS_Store'), 'junk');
    out = join(root, 'dist-pwa');
    result = buildSite({ workoutsDir: dir, outDir: out, css: 'body{}', publicDir: pub });
  });

  it('copies public files into dist and skips hidden files', () => {
    assert.ok(existsSync(join(out, 'manifest.webmanifest')));
    assert.ok(existsSync(join(out, 'icon-192.png')));
    assert.ok(!existsSync(join(out, '.DS_Store')));
  });

  it('links the manifest, apple icon and service worker on every page', () => {
    for (const p of result.outputs) {
      const html = readFileSync(join(out, p), 'utf8');
      assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest">/, p);
      assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/, p);
      assert.match(html, /navigator\.serviceWorker\.register\('\/sw\.js'\)/, p);
    }
  });

  it('writes a service worker that precaches every page, asset and public file', () => {
    const sw = readFileSync(join(out, 'sw.js'), 'utf8');
    assert.doesNotMatch(sw, /__BUILD_VERSION__|__PRECACHE__/);
    assert.ok(sw.includes(`const VERSION = '${result.version}'`));
    assert.ok(result.precache.includes('/'));
    assert.ok(result.precache.includes('/404.html'));
    assert.ok(result.precache.includes('/workouts/alpha-plan/'));
    assert.ok(result.precache.includes(`/assets/${result.cssName}`));
    assert.ok(result.precache.includes('/manifest.webmanifest'));
    assert.ok(!result.precache.includes('/.DS_Store'));
  });

  it('changes the service worker version when the content changes', () => {
    const other = buildSite({ workoutsDir: dir, outDir: join(root, 'dist-pwa-2'), css: 'body{color:red}', publicDir: join(root, 'public') });
    assert.notEqual(other.version, result.version);
  });
});
