import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { parseWorkout } from '../scripts/workout-parser.mjs';

const FRONT = `---
title: Test Plan
sport: runner
description: A test plan.
tags: [A, B]
duration: 30 min
timerMinutes: 30
facts:
  Level: Easy
---
`;

const parse = (body, front = FRONT) => parseWorkout(front + body, { file: 'test.md' });
const GOOD = `
Intro text.

## Warm-up

### Leg Swings
- Sets: 10 each leg
- Demo: https://www.youtube.com/watch?v=abc

### Skips
- Sets: 2 x 20 m
- Cue: Tall

## Notes

### Tips
- Drink water.

> Stop if it hurts.
`;

describe('parseWorkout', () => {
  it('parses the template file', () => {
    const md = readFileSync(new URL('../workouts/_template.md', import.meta.url), 'utf8');
    const w = parseWorkout(md, { file: '_template.md' });
    assert.equal(w.meta.sport, 'swim');
    assert.equal(w.sections.length, 3);
    assert.equal(w.exerciseCount, 2);
  });

  it('reads meta, intro, sections and exercise ids in order', () => {
    const w = parse(GOOD);
    assert.equal(w.meta.title, 'Test Plan');
    assert.equal(w.meta.timerMinutes, 30);
    assert.deepEqual(w.meta.facts, [{ name: 'Level', value: 'Easy' }]);
    assert.deepEqual(w.intro, ['Intro text.']);
    assert.deepEqual(w.sections.map((s) => s.id), ['sec-1', 'sec-2']);
    const ex = w.sections[0].blocks;
    assert.deepEqual(ex.map((b) => b.id), ['ex-1', 'ex-2']);
    assert.equal(ex[0].demoUrl, 'https://www.youtube.com/watch?v=abc');
    assert.equal(ex[1].cue, 'Tall');
    assert.equal(ex[1].demoUrl, '');
    assert.equal(w.exerciseCount, 2);
  });

  it('treats ### without Sets as a note box and > as a callout', () => {
    const w = parse(GOOD);
    const [note] = w.sections[1].blocks;
    assert.equal(note.type, 'note');
    assert.deepEqual(note.blocks.map((b) => b.type), ['list', 'callout']);
  });

  it('allows a callout directly under a section', () => {
    const w = parse('\n## A\n\n> Careful.\n\n### X\n- Sets: 1\n');
    assert.deepEqual(w.sections[0].blocks.map((b) => b.type), ['callout', 'exercise']);
  });

  it('keeps emojis in headings and text', () => {
    const w = parse('\n## 🔥 Warm-up\n\n### Jog 🏃\n- Sets: 5 min\n');
    assert.equal(w.sections[0].title, '🔥 Warm-up');
    assert.equal(w.sections[0].blocks[0].nameText, 'Jog 🏃');
  });

  it('fails with file and line for a missing required field', () => {
    const front = FRONT.replace('title: Test Plan\n', '');
    assert.throws(() => parse(GOOD, front), /test\.md:\d+: front matter is missing required "title"/);
  });

  it('fails for an unknown sport, pointing at the sport line', () => {
    const front = FRONT.replace('sport: runner', 'sport: golf');
    assert.throws(() => parse(GOOD, front), /test\.md:3: unknown sport "golf"/);
  });

  it('fails for an unknown front matter field', () => {
    const front = FRONT.replace('duration:', 'durations:');
    assert.throws(() => parse(GOOD, front), /unknown front matter field "durations"/);
  });

  it('fails for an unknown exercise field with the right line', () => {
    const body = '\n## A\n\n### X\n- Sets: 3\n- Colour: red\n';
    assert.throws(() => parse(body), /test\.md:16: unknown exercise field "Colour"/);
  });

  it('suggests the right field for a typo', () => {
    assert.throws(() => parse('\n## A\n\n### X\n- Set: 3 x 10\n'), /did you mean "Sets"/);
  });

  it('fails for an exercise field list without Sets', () => {
    assert.throws(() => parse('\n## A\n\n### X\n- Load: 5 kg\n'), /needs a "Sets" field/);
  });

  it('fails for a non-https demo URL', () => {
    assert.throws(() => parse('\n## A\n\n### X\n- Sets: 3\n- Demo: http://example.com/v\n'), /Demo must be a plain https/);
    assert.throws(() => parse('\n## A\n\n### X\n- Sets: 3\n- Demo: watch it\n'), /Demo must be a plain https/);
  });

  it('rejects # headings, #### headings and raw HTML', () => {
    assert.throws(() => parse('\n# Title\n'), /heading level 1 is not supported/);
    assert.throws(() => parse('\n## A\n\n#### Deep\n'), /heading level 4 is not supported/);
    assert.throws(() => parse('\n## A\n\n<div>hi</div>\n'), /raw HTML is not supported/);
  });

  it('rejects a workout with no exercises', () => {
    assert.throws(() => parse('\n## A\n\nJust text.\n'), /has no exercises/);
  });

  it('rejects insecure links in text', () => {
    assert.throws(() => parse('\n## A\n\nSee [x](http://a.com).\n\n### X\n- Sets: 1\n'), /insecure link/);
  });

  it('fails when front matter is missing', () => {
    assert.throws(() => parseWorkout('## A\n', { file: 'x.md' }), /x\.md:1: missing front matter/);
  });
});
