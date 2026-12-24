import { fireEvent, render } from '@testing-library/react';
import React, { useState } from 'react';

import { teardown, useIsFocusVisible } from './useIsFocusVisible';

function FocusVisibleTarget() {
  const { isFocusVisible, onBlurVisible, ref } =
    useIsFocusVisible<HTMLButtonElement>();
  const [focusVisible, setFocusVisible] = useState(false);

  return (
    <button
      data-focus-visible={String(focusVisible)}
      onBlur={() => {
        if (focusVisible) {
          setFocusVisible(false);
          onBlurVisible();
        }
      }}
      onFocus={event => {
        if (isFocusVisible(event)) {
          setFocusVisible(true);
        }
      }}
      ref={ref}
      type='button'
    >
      Target
    </button>
  );
}

describe('useIsFocusVisible', () => {
  const originalVisibilityStateDescriptor = Object.getOwnPropertyDescriptor(
    document,
    'visibilityState'
  );

  afterEach(() => {
    if (originalVisibilityStateDescriptor) {
      Object.defineProperty(
        document,
        'visibilityState',
        originalVisibilityStateDescriptor
      );
    } else {
      delete (document as { visibilityState?: DocumentVisibilityState })
        .visibilityState;
    }
    teardown(document);
    vi.restoreAllMocks();
  });

  it('tracks keyboard and pointer modality when :focus-visible is unsupported', () => {
    const { getByRole, unmount } = render(<FocusVisibleTarget />);
    const button = getByRole('button');
    const matchesSpy = vi.spyOn(button, 'matches').mockImplementation(() => {
      throw new SyntaxError(':focus-visible unsupported');
    });

    fireEvent.mouseDown(document);
    fireEvent.focus(button);
    expect(button).toHaveAttribute('data-focus-visible', 'false');

    fireEvent.blur(button);
    fireEvent.keyDown(document, { key: 'Tab' });
    fireEvent.focus(button);
    expect(button).toHaveAttribute('data-focus-visible', 'true');

    fireEvent.blur(button);
    expect(button).toHaveAttribute('data-focus-visible', 'false');

    fireEvent.pointerDown(document);
    fireEvent.keyDown(document, { key: 'a', ctrlKey: true });
    fireEvent.focus(button);
    expect(button).toHaveAttribute('data-focus-visible', 'false');

    expect(matchesSpy).toHaveBeenCalledWith(':focus-visible');
    expect(() => unmount()).not.toThrow();
  });

  it('uses native :focus-visible matching when supported', () => {
    const { getByRole } = render(<FocusVisibleTarget />);
    const button = getByRole('button');
    vi.spyOn(button, 'matches').mockImplementation(
      selector => selector === ':focus-visible'
    );

    fireEvent.mouseDown(document);
    fireEvent.focus(button);
    expect(button).toHaveAttribute('data-focus-visible', 'true');
  });

  it('restores keyboard modality after blur and tab visibility change', () => {
    const { getByRole } = render(<FocusVisibleTarget />);
    const button = getByRole('button');
    vi.spyOn(button, 'matches').mockImplementation(() => {
      throw new SyntaxError(':focus-visible unsupported');
    });

    fireEvent.keyDown(document, { key: 'Tab' });
    fireEvent.focus(button);
    expect(button).toHaveAttribute('data-focus-visible', 'true');

    fireEvent.mouseDown(document);
    fireEvent.blur(button);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden'
    });
    fireEvent(document, new Event('visibilitychange'));

    fireEvent.focus(button);
    expect(button).toHaveAttribute('data-focus-visible', 'true');
  });
});
