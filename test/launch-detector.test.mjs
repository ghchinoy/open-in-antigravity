import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isCoarsePointerDevice,
  isPrimaryUnmodifiedClick,
  scheduleFallbackReset,
  watchProtocolLaunch
} from '../dist/launch-detector.js';

function createMockEnv({ visibilityState = 'visible', focused = true } = {}) {
  const winListeners = new Map();
  const docListeners = new Map();
  let timerFn = null;
  let timerCleared = false;
  let currentVisibility = visibilityState;
  let currentFocused = focused;

  const add = (map, type, fn) => {
    if (!map.has(type)) map.set(type, new Set());
    map.get(type).add(fn);
  };
  const remove = (map, type, fn) => {
    map.get(type)?.delete(fn);
  };

  return {
    env: {
      win: {
        addEventListener: (type, fn) => add(winListeners, type, fn),
        removeEventListener: (type, fn) => remove(winListeners, type, fn),
        setTimeout: (fn) => {
          timerFn = fn;
          timerCleared = false;
          return 1;
        },
        clearTimeout: () => {
          timerCleared = true;
          timerFn = null;
        }
      },
      doc: {
        get visibilityState() {
          return currentVisibility;
        },
        hasFocus: () => currentFocused,
        addEventListener: (type, fn) => add(docListeners, type, fn),
        removeEventListener: (type, fn) => remove(docListeners, type, fn)
      }
    },
    emitWin(type) {
      for (const fn of Array.from(winListeners.get(type) ?? [])) fn();
    },
    emitDoc(type) {
      for (const fn of Array.from(docListeners.get(type) ?? [])) fn();
    },
    fireTimer() {
      const fn = timerFn;
      timerFn = null;
      fn?.();
    },
    setVisibility(v) {
      currentVisibility = v;
    },
    setFocused(f) {
      currentFocused = f;
    },
    isTimerCleared: () => timerCleared
  };
}

describe('watchProtocolLaunch', () => {
  it('triggers onFallback when timeout elapses while page is still visible and focused', () => {
    const mock = createMockEnv({ visibilityState: 'visible', focused: true });
    let fallbackCount = 0;
    let openedCount = 0;

    watchProtocolLaunch({
      env: mock.env,
      onFallback: () => {
        fallbackCount += 1;
      },
      onOpened: () => {
        openedCount += 1;
      }
    });

    mock.fireTimer();
    assert.equal(fallbackCount, 1);
    assert.equal(openedCount, 0);
  });

  it('triggers onOpened and cancels timer when window blurs before timeout', () => {
    const mock = createMockEnv({ visibilityState: 'visible', focused: true });
    let fallbackCount = 0;
    let openedCount = 0;

    watchProtocolLaunch({
      env: mock.env,
      onFallback: () => {
        fallbackCount += 1;
      },
      onOpened: () => {
        openedCount += 1;
      }
    });

    mock.emitWin('blur');
    mock.fireTimer();
    assert.equal(openedCount, 1);
    assert.equal(fallbackCount, 0);
    assert.equal(mock.isTimerCleared(), true);
  });

  it('triggers onOpened when document becomes hidden', () => {
    const mock = createMockEnv({ visibilityState: 'visible', focused: true });
    let openedCount = 0;

    watchProtocolLaunch({
      env: mock.env,
      onFallback: () => assert.fail('should not fall back'),
      onOpened: () => {
        openedCount += 1;
      }
    });

    mock.setVisibility('hidden');
    mock.emitDoc('visibilitychange');
    assert.equal(openedCount, 1);
  });

  it('treats unfocused document at timeout as opened rather than failed', () => {
    const mock = createMockEnv({ visibilityState: 'visible', focused: false });
    let openedCount = 0;

    watchProtocolLaunch({
      env: mock.env,
      onFallback: () => assert.fail('should not fall back when unfocused'),
      onOpened: () => {
        openedCount += 1;
      }
    });

    mock.fireTimer();
    assert.equal(openedCount, 1);
  });
});

describe('scheduleFallbackReset', () => {
  it('resets once on timer expiry or early on blur', () => {
    const mock = createMockEnv();
    let resets = 0;

    scheduleFallbackReset(() => {
      resets += 1;
    }, 8000, mock.env);

    mock.emitWin('blur');
    mock.fireTimer();
    assert.equal(resets, 1);
  });
});

describe('pointer and click helpers', () => {
  it('detects coarse pointer via matchMedia', () => {
    assert.equal(isCoarsePointerDevice({ matchMedia: () => ({ matches: true }) }), true);
    assert.equal(isCoarsePointerDevice({ matchMedia: () => ({ matches: false }) }), false);
  });

  it('allows unmodified primary click and ignores modified/middle clicks', () => {
    assert.equal(
      isPrimaryUnmodifiedClick({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }),
      true
    );
    assert.equal(
      isPrimaryUnmodifiedClick({ button: 1, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false }),
      false
    );
    assert.equal(
      isPrimaryUnmodifiedClick({ button: 0, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false }),
      false
    );
  });
});
