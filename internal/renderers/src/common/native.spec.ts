import { expect, it, vi } from 'vitest';

import { mountFrame } from '../Frame/dom';

it('reports focus once for the frame and each child, then removes both handlers', () => {
  const host = document.createElement('section');
  document.body.append(host);
  const input = document.createElement('input');
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  const options = { children: input, tabIndex: 0, onFocus, onBlur };
  const frame = mountFrame(host, options);
  try {
    const root = host.querySelector('div');
    if (!root) throw new Error('Missing frame');
    root.focus();
    frame.update(options);
    input.focus();
    input.blur();
    expect(onFocus).toHaveBeenCalledTimes(2);
    expect(onBlur).toHaveBeenCalledTimes(2);
    expect(onFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({ target: input })
    );
    frame.update({ children: input });
    input.focus();
    input.blur();
    frame.update(options);
    frame.destroy();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(onFocus).toHaveBeenCalledTimes(2);
    expect(onBlur).toHaveBeenCalledTimes(2);
  } finally {
    host.remove();
  }
});
