import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearDone, defaultStorage, loadDone, saveDone, storageKey } from '../src/js/storage.js';
import { progressInfo } from '../src/js/progress.js';

const memory = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
    data,
  };
};

const broken = () => ({
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('quota');
  },
  removeItem: () => {
    throw new Error('blocked');
  },
});

describe('storage', () => {
  it('saves and restores ticks per slug', () => {
    const s = memory();
    saveDone('800m-race-warm-up', ['ex-1', 'ex-3'], s);
    saveDone('post-race-cool-down', ['ex-2'], s);
    assert.deepEqual(loadDone('800m-race-warm-up', s), ['ex-1', 'ex-3']);
    assert.deepEqual(loadDone('post-race-cool-down', s), ['ex-2']);
    assert.deepEqual(loadDone('other', s), []);
    assert.equal(storageKey('x'), 'gymworkouthub:x');
  });

  it('removes duplicates and non-string ids', () => {
    const s = memory();
    s.setItem(storageKey('a'), JSON.stringify(['ex-1', 'ex-1', 5, null, 'ex-2']));
    assert.deepEqual(loadDone('a', s), ['ex-1', 'ex-2']);
  });

  it('falls back to an empty list for corrupted values', () => {
    const s = memory();
    s.setItem(storageKey('a'), '{not json');
    assert.deepEqual(loadDone('a', s), []);
    s.setItem(storageKey('a'), JSON.stringify({ ex: 1 }));
    assert.deepEqual(loadDone('a', s), []);
  });

  it('clears saved ticks', () => {
    const s = memory();
    saveDone('a', ['ex-1'], s);
    clearDone('a', s);
    assert.deepEqual(loadDone('a', s), []);
  });

  it('does not throw when storage is unavailable or blocked', () => {
    for (const s of [null, broken()]) {
      assert.deepEqual(loadDone('a', s), []);
      assert.equal(saveDone('a', ['ex-1'], s), false);
      assert.equal(clearDone('a', s), false);
    }
  });

  it('returns null storage when localStorage is missing in this environment', () => {
    assert.equal(defaultStorage(), null);
    assert.deepEqual(loadDone('a'), []);
  });
});

describe('progressInfo', () => {
  it('reports counts, percent and completion', () => {
    assert.deepEqual(progressInfo(3, 12), { done: 3, total: 12, percent: 25, complete: false, text: '3/12 done' });
    assert.equal(progressInfo(12, 12).complete, true);
  });

  it('handles a workout with no cards', () => {
    assert.deepEqual(progressInfo(0, 0), { done: 0, total: 0, percent: 0, complete: false, text: '0/0 done' });
  });

  it('clamps out-of-range values', () => {
    assert.equal(progressInfo(20, 10).done, 10);
    assert.equal(progressInfo(-3, 10).done, 0);
  });
});
