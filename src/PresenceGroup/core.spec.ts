import { afterEach, expect, it, vi } from 'vitest';

import { observeRoster } from './core';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('measures at mount, batches resize callbacks and cancels work on release', () => {
  vi.useFakeTimers();
  const disconnect = vi.fn();
  let resize = () => {};
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect = disconnect;
    }
  );
  const region = document.createElement('div');
  document.body.append(region);
  region.style.cssText = 'column-gap:8px;padding-inline:0';
  region.innerHTML = '<strong>Team</strong><ul><li>Ada</li></ul>';
  Object.defineProperty(region, 'clientWidth', { value: 300 });
  const capacity = vi.fn();
  const release = observeRoster(region, capacity);
  expect(capacity).toHaveBeenCalledTimes(1);
  resize();
  resize();
  expect(capacity).toHaveBeenCalledTimes(1);
  vi.advanceTimersToNextFrame();
  expect(capacity).toHaveBeenCalledTimes(2);
  resize();
  release?.();
  region.remove();
  vi.advanceTimersToNextFrame();
  expect(disconnect).toHaveBeenCalledTimes(1);
  expect(capacity).toHaveBeenCalledTimes(2);
});
