import { describe, it, expect } from 'vitest';
import { wakeLockSupported, createWakeLock } from '../src/lib/wakeLock.js';

function fakeNavigator({ fail = false } = {}) {
  const listeners = [];
  const sentinel = {
    released: false,
    addEventListener: (type, fn) => type === 'release' && listeners.push(fn),
    release: async () => {
      sentinel.released = true;
      listeners.forEach((fn) => fn());
    }
  };
  return {
    sentinel,
    nav: { wakeLock: { request: async () => { if (fail) throw new Error('NotAllowedError'); return sentinel; } } }
  };
}

describe('keep screen on', () => {
  it('detects support', () => {
    expect(wakeLockSupported({})).toBe(false);
    expect(wakeLockSupported(undefined)).toBe(false);
    expect(wakeLockSupported(fakeNavigator().nav)).toBe(true);
  });

  it('turns on and off and reports each change', async () => {
    const { nav, sentinel } = fakeNavigator();
    const seen = [];
    const lock = createWakeLock((on) => seen.push(on), nav);
    expect(await lock.enable()).toBe(true);
    expect(lock.wanted).toBe(true);
    await lock.disable();
    expect(sentinel.released).toBe(true);
    expect(lock.wanted).toBe(false);
    expect(seen[0]).toBe(true);
    expect(seen.at(-1)).toBe(false);
  });

  it('asks again after the browser releases the lock (tab hidden), only while wanted', async () => {
    const { nav, sentinel } = fakeNavigator();
    const lock = createWakeLock(() => {}, nav);
    await lock.enable();
    await sentinel.release(); // the browser drops the lock when the tab is hidden
    expect(await lock.reacquire()).toBe(true);
    await lock.disable();
    expect(await lock.reacquire()).toBe(false);
  });

  it('reports failure when the browser refuses', async () => {
    const seen = [];
    const lock = createWakeLock((on) => seen.push(on), fakeNavigator({ fail: true }).nav);
    expect(await lock.enable()).toBe(false);
    expect(seen).toEqual([false]);
    expect(await createWakeLock(() => {}, {}).enable()).toBe(false);
  });
});
