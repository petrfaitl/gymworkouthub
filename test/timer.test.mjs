import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Countdown, format, presetList, remaining } from '../src/js/timer.js';

const clock = (start = 1_000_000) => {
  let t = start;
  return { now: () => t, advance: (ms) => (t += ms) };
};

describe('format', () => {
  it('formats minutes and seconds, rounding partial seconds up', () => {
    assert.equal(format(30_000), '0:30');
    assert.equal(format(65_000), '1:05');
    assert.equal(format(29_001), '0:30');
    assert.equal(format(0), '0:00');
    assert.equal(format(-500), '0:00');
    assert.equal(format(40 * 60_000), '40:00');
    assert.equal(format(3_725_000), '1:02:05');
  });
});

describe('remaining', () => {
  it('is computed from an end timestamp and never negative', () => {
    assert.equal(remaining(10_000, 4_000), 6_000);
    assert.equal(remaining(10_000, 10_000), 0);
    assert.equal(remaining(10_000, 12_000), 0);
  });
});

describe('presetList', () => {
  it('has the five fixed presets plus the workout length', () => {
    const list = presetList(35);
    assert.deepEqual(list.map((p) => p.seconds), [30, 45, 60, 120, 300, 2100]);
    assert.equal(list.at(-1).id, 'workout');
    assert.match(list.at(-1).label, /35 min/);
  });

  it('omits the workout length when the minutes are missing or invalid', () => {
    assert.equal(presetList(undefined).length, 5);
    assert.equal(presetList(0).length, 5);
    assert.equal(presetList('abc').length, 5);
  });
});

describe('Countdown', () => {
  it('counts down from the end timestamp, so background time is not lost', () => {
    const c = clock();
    const timer = new Countdown({ now: c.now });
    timer.select(60);
    assert.equal(timer.start(), true);
    assert.equal(timer.state, 'running');
    c.advance(45_000);
    assert.equal(timer.remaining(), 15_000);
    c.advance(10_000);
    assert.equal(timer.remaining(), 5_000);
  });

  it('keeps the remaining time across pause and resume', () => {
    const c = clock();
    const timer = new Countdown({ now: c.now });
    timer.select(120);
    timer.start();
    c.advance(30_000);
    timer.pause();
    assert.equal(timer.state, 'paused');
    assert.equal(timer.remaining(), 90_000);
    c.advance(600_000);
    assert.equal(timer.remaining(), 90_000);
    timer.resume();
    assert.equal(timer.state, 'running');
    c.advance(20_000);
    assert.equal(timer.remaining(), 70_000);
  });

  it('fires the finish callback exactly once', () => {
    const c = clock();
    let finished = 0;
    const timer = new Countdown({ now: c.now, onFinish: () => (finished += 1) });
    timer.select(30);
    timer.start();
    c.advance(29_999);
    assert.equal(timer.tick(), false);
    c.advance(1);
    assert.equal(timer.tick(), true);
    assert.equal(timer.tick(), false);
    c.advance(5_000);
    assert.equal(timer.tick(), false);
    assert.equal(finished, 1);
    assert.equal(timer.state, 'finished');
    assert.equal(timer.remaining(), 0);
  });

  it('finishes late ticks (background tab) without negative time', () => {
    const c = clock();
    let finished = 0;
    const timer = new Countdown({ now: c.now, onFinish: () => (finished += 1) });
    timer.select(30);
    timer.start();
    c.advance(300_000);
    assert.equal(timer.remaining(), 0);
    timer.tick();
    assert.equal(finished, 1);
  });

  it('resets to the selected duration and can restart after finishing', () => {
    const c = clock();
    const timer = new Countdown({ now: c.now });
    timer.select(45);
    timer.start();
    c.advance(10_000);
    timer.reset();
    assert.equal(timer.state, 'idle');
    assert.equal(timer.remaining(), 45_000);
    timer.start();
    c.advance(45_000);
    timer.tick();
    assert.equal(timer.state, 'finished');
    assert.equal(timer.start(), true);
    assert.equal(timer.state, 'running');
    assert.equal(timer.remaining(), 45_000);
  });

  it('refuses to start without a selected duration', () => {
    const timer = new Countdown({ now: clock().now });
    assert.equal(timer.start(), false);
    assert.equal(timer.state, 'idle');
  });

  it('selecting a new duration while running restarts from idle', () => {
    const c = clock();
    const timer = new Countdown({ now: c.now });
    timer.select(300);
    timer.start();
    c.advance(10_000);
    timer.select(30);
    assert.equal(timer.state, 'idle');
    assert.equal(timer.remaining(), 30_000);
  });
});
