// "Keep screen on" while cooking: a thin wrapper over the Screen Wake Lock API (on-device, no network).
// The browser releases the lock when the tab is hidden, so `reacquire()` is called when it becomes visible again.

/** True when this browser can keep the screen awake. */
export function wakeLockSupported(nav = typeof navigator !== 'undefined' ? navigator : undefined) {
  return Boolean(nav && nav.wakeLock && typeof nav.wakeLock.request === 'function');
}

/**
 * Create a controller. `onChange(active)` is called whenever the lock is gained or lost.
 * @returns {{ enable(): Promise<boolean>, disable(): Promise<void>, reacquire(): Promise<boolean>, readonly wanted: boolean }}
 */
export function createWakeLock(onChange = () => {}, nav = typeof navigator !== 'undefined' ? navigator : undefined) {
  let sentinel = null;
  let wanted = false;
  async function request() {
    if (!wakeLockSupported(nav)) return false;
    try {
      sentinel = await nav.wakeLock.request('screen');
      sentinel.addEventListener?.('release', () => {
        sentinel = null;
        onChange(false);
      });
      onChange(true);
      return true;
    } catch {
      sentinel = null;
      onChange(false);
      return false;
    }
  }
  return {
    get wanted() {
      return wanted;
    },
    async enable() {
      wanted = true;
      return request();
    },
    async disable() {
      wanted = false;
      const s = sentinel;
      sentinel = null;
      if (s) await s.release().catch(() => {});
      onChange(false);
    },
    async reacquire() {
      return wanted && !sentinel ? request() : Boolean(sentinel);
    }
  };
}
