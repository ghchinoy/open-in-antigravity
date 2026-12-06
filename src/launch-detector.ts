export const DEFAULT_LAUNCH_TIMEOUT_MS = 1500;
export const DEFAULT_FALLBACK_RESET_MS = 8000;

export interface LaunchDetectorWindow {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
  setTimeout(handler: () => void, timeout: number): ReturnType<typeof setTimeout>;
  clearTimeout(id: ReturnType<typeof setTimeout>): void;
  matchMedia?(query: string): { matches: boolean };
}

export interface LaunchDetectorDocument {
  readonly visibilityState: string;
  hasFocus(): boolean;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

export interface LaunchDetectorEnv {
  win: LaunchDetectorWindow;
  doc: LaunchDetectorDocument;
}

export interface WatchProtocolLaunchOptions {
  onFallback: () => void;
  onOpened?: () => void;
  timeoutMs?: number;
  env?: LaunchDetectorEnv;
}

export function isCoarsePointerDevice(win?: Pick<Window, 'matchMedia'>): boolean {
  const target = win ?? (typeof window !== 'undefined' ? window : undefined);
  try {
    return Boolean(target?.matchMedia?.('(pointer: coarse)')?.matches);
  } catch {
    return false;
  }
}

export function isPrimaryUnmodifiedClick(e: MouseEvent): boolean {
  return (
    typeof e.button !== 'number' ||
    (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey)
  );
}

function getDefaultEnv(): LaunchDetectorEnv | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  return {
    win: {
      addEventListener: window.addEventListener.bind(window),
      removeEventListener: window.removeEventListener.bind(window),
      setTimeout: (fn, ms) => window.setTimeout(fn, ms),
      clearTimeout: (id) => window.clearTimeout(id),
      matchMedia: window.matchMedia?.bind(window)
    },
    doc: document
  };
}

/**
 * Watches browser focus/visibility signals after firing a custom protocol URI.
 * If the page remains visible and focused after `timeoutMs` (default 1500ms),
 * invokes `onFallback` so the UI can surface Web App / CLI / Download options.
 */
export function watchProtocolLaunch(options: WatchProtocolLaunchOptions): () => void {
  const env = options.env ?? getDefaultEnv();
  if (!env) return () => {};

  const { win, doc } = env;
  const timeoutMs = options.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS;
  let active = true;

  const cleanup = () => {
    if (!active) return;
    active = false;
    win.clearTimeout(timerId);
    win.removeEventListener('blur', handleOpened);
    win.removeEventListener('pagehide', handleOpened);
    doc.removeEventListener('visibilitychange', handleVisibility);
  };

  const handleOpened = () => {
    if (!active) return;
    cleanup();
    options.onOpened?.();
  };

  const handleVisibility = () => {
    if (doc.visibilityState === 'hidden') {
      handleOpened();
    }
  };

  const timerId = win.setTimeout(() => {
    if (!active) return;
    cleanup();
    if (doc.visibilityState === 'visible' && doc.hasFocus()) {
      options.onFallback();
    } else {
      options.onOpened?.();
    }
  }, timeoutMs);

  win.addEventListener('blur', handleOpened);
  win.addEventListener('pagehide', handleOpened);
  doc.addEventListener('visibilitychange', handleVisibility);

  return cleanup;
}

/**
 * Schedules a reset out of the `fallback` launch state after `resetMs` (default 8000ms)
 * or once the user switches away and returns to the tab.
 */
export function scheduleFallbackReset(
  onReset: () => void,
  resetMs: number = DEFAULT_FALLBACK_RESET_MS,
  envOverride?: LaunchDetectorEnv
): () => void {
  const env = envOverride ?? getDefaultEnv();
  if (!env) return () => {};

  const { win, doc } = env;
  let active = true;

  const cleanup = () => {
    if (!active) return;
    active = false;
    win.clearTimeout(timerId);
    win.removeEventListener('focus', triggerReset);
    win.removeEventListener('blur', triggerReset);
    doc.removeEventListener('visibilitychange', handleVisibility);
  };

  const triggerReset = () => {
    if (!active) return;
    cleanup();
    onReset();
  };

  const handleVisibility = () => {
    if (doc.visibilityState === 'hidden') {
      triggerReset();
    }
  };

  const timerId = win.setTimeout(triggerReset, resetMs);
  win.addEventListener('focus', triggerReset);
  win.addEventListener('blur', triggerReset);
  doc.addEventListener('visibilitychange', handleVisibility);

  return cleanup;
}
