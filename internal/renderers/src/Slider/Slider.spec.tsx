// Pretty much straight out copied from https://github.com/mui-org/material-ui 😂
import { fireEvent } from '@testing-library/react';
import { createRef, useState } from 'react';

import { injectStyle } from '../../test/injectStyle';
import { renderWithTheme, Touch } from '../../test/utils';
import { Slider } from './Slider';

import css from './Slider.css?inline';

beforeAll(() => injectStyle(css));

function createTouches(
  touches: { identifier: number; clientX?: number; clientY?: number }[]
) {
  return {
    changedTouches: touches.map(touch => new Touch(touch))
  };
}

describe('<Slider />', () => {
  beforeAll(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          width: 100,
          height: 20,
          bottom: 20,
          left: 0
        }) as DOMRect
    );
  });

  it('should call handlers', () => {
    const handleChange = vi.fn();
    const handleChangeCommitted = vi.fn();

    const { container, getByRole } = renderWithTheme(
      <Slider
        onChange={handleChange}
        onChangeCommitted={handleChangeCommitted}
        value={0}
      />
    );

    const slider = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(slider);
    fireEvent.mouseUp(document.body);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(1);

    getByRole('slider').focus();
    const focusedSlider = document.activeElement as HTMLElement;
    fireEvent.keyDown(focusedSlider, {
      key: 'Home'
    });
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(2);
  });

  it('should only listen to changes from the same touchpoint', () => {
    const handleChange = vi.fn();
    const handleChangeCommitted = vi.fn();
    const { container } = renderWithTheme(
      <Slider
        onChange={handleChange}
        onChangeCommitted={handleChangeCommitted}
        value={0}
      />
    );

    const slider = container.firstElementChild as HTMLElement;
    fireEvent.touchStart(slider, createTouches([{ identifier: 1 }]));
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChangeCommitted).not.toHaveBeenCalled();

    fireEvent.touchEnd(document.body, createTouches([{ identifier: 2 }]));
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChangeCommitted).not.toHaveBeenCalled();

    fireEvent.touchMove(document.body, createTouches([{ identifier: 1 }]));
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(0);

    fireEvent.touchMove(document.body, createTouches([{ identifier: 2 }]));
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(0);

    fireEvent.touchEnd(document.body, createTouches([{ identifier: 1 }]));
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChangeCommitted).toHaveBeenCalledTimes(1);
  });

  it('defaults to horizontal orientation', () => {
    const { getByRole } = renderWithTheme(<Slider defaultValue={0} />);

    expect(getByRole('slider')).toHaveAttribute(
      'aria-orientation',
      'horizontal'
    );
  });
  it('should forward mouseDown', () => {
    const handleMouseDown = vi.fn();
    const { container } = renderWithTheme(
      <Slider onMouseDown={handleMouseDown} defaultValue={0} />
    );
    const slider = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(slider);
    expect(handleMouseDown).toHaveBeenCalledTimes(1);
  });
  describe('prop: step', () => {
    it('should handle a null step', () => {
      const { getByRole, container } = renderWithTheme(
        <Slider
          step={null}
          marks={[{ value: 0 }, { value: 20 }, { value: 30 }]}
          defaultValue={0}
        />
      );
      const slider = container.firstElementChild as HTMLElement;
      // mocking containers size
      const thumb = getByRole('slider');

      fireEvent.touchStart(
        slider,
        createTouches([{ identifier: 1, clientX: 22, clientY: 0 }])
      );
      expect(thumb).toHaveAttribute('aria-valuenow', '20');

      thumb.focus();
      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'ArrowUp'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '30');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'ArrowDown'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '20');
    });
  });

  describe('prop: disabled', () => {
    it('should render disabled slider', () => {
      const { getByRole, container } = renderWithTheme(
        <Slider
          step={null}
          marks={[{ value: 0 }, { value: 20 }, { value: 30 }]}
          defaultValue={0}
          disabled
        />
      );
      const slider = container.firstElementChild as HTMLElement;
      const thumb = getByRole('slider');
      expect(
        window.getComputedStyle(slider, null).getPropertyValue('pointer-events')
      ).toBe('none');
      expect(thumb).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('keyboard', () => {
    it('should handle all the keys', () => {
      const { getByRole } = renderWithTheme(<Slider defaultValue={50} />);
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'Home'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '0');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'End'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '100');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'PageDown'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '90');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'Escape'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '90');

      fireEvent.keyDown(document.activeElement as HTMLElement, {
        key: 'PageUp'
      });
      expect(thumb).toHaveAttribute('aria-valuenow', '100');
    });

    const moveLeftEvent = {
      key: 'ArrowLeft'
    };
    const moveRightEvent = {
      key: 'ArrowRight'
    };

    it('should use min as the step origin', () => {
      const { getByRole } = renderWithTheme(
        <Slider defaultValue={4} step={2} max={12} min={2} />
      );
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '6');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '4');

      expect(
        thumb.parentElement?.style.getPropertyValue('--kit95-slider-position')
      ).toBe('20%');
    });

    it('should reach right edge value', () => {
      const { getByRole } = renderWithTheme(
        <Slider defaultValue={90} min={6} max={108} step={10} />
      );
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '96');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '106');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '108');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '96');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '86');
    });

    it('should reach left edge value', () => {
      const { getByRole } = renderWithTheme(
        <Slider defaultValue={20} min={6} max={108} step={10} />
      );
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '6');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '16');

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '26');
    });

    it('should round value to step precision', () => {
      const { getByRole } = renderWithTheme(
        <Slider defaultValue={0.2} min={0} max={1} step={0.1} />
      );
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '0.3');
    });

    it('should not fail to round value to step precision when step is very small', () => {
      const { getByRole } = renderWithTheme(
        <Slider
          defaultValue={0.00000002}
          min={0}
          max={0.00000005}
          step={0.00000001}
        />
      );
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, moveRightEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '3e-8');
    });

    it('should not fail to round value to step precision when step is very small and negative', () => {
      const { getByRole } = renderWithTheme(
        <Slider
          defaultValue={-0.00000002}
          min={-0.00000005}
          max={0}
          step={0.00000001}
        />
      );
      const thumb = getByRole('slider');
      thumb.focus();

      fireEvent.keyDown(document.activeElement as HTMLElement, moveLeftEvent);
      expect(thumb).toHaveAttribute('aria-valuenow', '-3e-8');
    });
  });

  describe('prop: orientation', () => {
    it('when vertical, should render with aria-orientation attribute set to "vertical"', () => {
      const { getByRole } = renderWithTheme(
        <Slider orientation='vertical' defaultValue={0} />
      );

      expect(getByRole('slider')).toHaveAttribute(
        'aria-orientation',
        'vertical'
      );
    });

    it('should report the right position', () => {
      const handleChange = vi.fn();
      const { container } = renderWithTheme(
        <Slider
          orientation='vertical'
          defaultValue={20}
          onChange={handleChange}
        />
      );

      const slider = container.firstElementChild as HTMLElement;

      // mocking containers size
      vi.spyOn(
        HTMLElement.prototype,
        'getBoundingClientRect'
      ).mockImplementation(
        () =>
          ({
            width: 20,
            height: 100,
            bottom: 100,
            left: 0
          }) as DOMRect
      );

      fireEvent.touchStart(
        slider,
        createTouches([{ identifier: 1, clientX: 0, clientY: 20 }])
      );
      fireEvent.touchMove(
        document.body,
        createTouches([{ identifier: 1, clientX: 0, clientY: 22 }])
      );

      expect(handleChange).toHaveBeenCalledTimes(2);
      expect(handleChange.mock.calls[0]?.[0]).toBe(80);
      expect(handleChange.mock.calls[1]?.[0]).toBe(78);
    });
  });

  describe('prop: marks', () => {
    it('displays only ticks when marks is set to "true"', () => {
      const { queryAllByTestId } = renderWithTheme(
        <Slider marks defaultValue={0} min={0} max={6} />
      );
      const ticks = queryAllByTestId('tick');
      const marks = queryAllByTestId('mark');

      expect(ticks.length).toBe(7);
      expect(marks.length).toBe(0);
    });

    it('displays marks passed as prop', () => {
      const { queryAllByTestId } = renderWithTheme(
        <Slider
          defaultValue={0}
          marks={[
            { value: 0, label: 'zero' },
            { value: 20, label: 'twenty' },
            { value: 30, label: 'thirty' }
          ]}
        />
      );
      const marks = queryAllByTestId('mark');

      expect(marks[0]?.textContent).toBe('zero');
      expect(marks[1]?.textContent).toBe('twenty');
      expect(marks[2]?.textContent).toBe('thirty');
    });
  });

  it('uses the native range for focus and accessible naming', () => {
    const { getByRole } = renderWithTheme(
      <Slider defaultValue={50} aria-label='Volume' aria-valuetext='Half' />
    );
    const input = getByRole('slider', { name: 'Volume' });
    expect(input).toHaveAttribute('type', 'range');
    expect(input).toHaveAttribute('aria-valuetext', 'Half');
    input.focus();
    expect(input).toHaveFocus();
    expect(input.parentElement?.matches(':focus-within')).toBe(true);
    input.blur();
    expect(input.parentElement?.matches(':focus-within')).toBe(false);
  });

  it('keeps an active drag when a controlled parent supplies a fresh ref callback', () => {
    const commit = vi.fn();
    function Volume() {
      const [value, setValue] = useState(0);
      return (
        <Slider
          value={value}
          onChange={setValue}
          onChangeCommitted={commit}
          ref={() => {}}
        />
      );
    }
    const { getByRole } = renderWithTheme(<Volume />);
    const input = getByRole('slider');
    const root = input.parentElement;
    if (!root) throw new Error('Missing slider wrapper');
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 20)
    );
    fireEvent.mouseDown(root, { clientX: 20 });
    fireEvent.mouseMove(document, { clientX: 30 });
    fireEvent.mouseUp(document, { clientX: 30 });
    expect(input).toHaveAttribute('aria-valuenow', '30');
    expect(commit).toHaveBeenCalledWith(30);
  });

  describe('React 19 ref cleanup', () => {
    it('runs callback ref cleanups on replacement and unmount', () => {
      const cleanupFirst = vi.fn();
      const cleanupSecond = vi.fn();
      const firstCallback = vi.fn((_: HTMLDivElement | null) => {
        return cleanupFirst;
      });
      const secondCallback = vi.fn((_: HTMLDivElement | null) => {
        return cleanupSecond;
      });

      const { container, rerender, unmount } = renderWithTheme(
        <Slider defaultValue={0} ref={firstCallback} />
      );
      const sliderRoot = container.firstElementChild as HTMLDivElement;

      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledWith(sliderRoot);
      expect(cleanupFirst).not.toHaveBeenCalled();

      rerender(<Slider defaultValue={0} ref={secondCallback} />);

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledWith(sliderRoot);
      expect(cleanupSecond).not.toHaveBeenCalled();

      unmount();

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(cleanupSecond).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
    });

    it('clears object refs and calls legacy callback refs with null on replacement and unmount', () => {
      const objectRef = createRef<HTMLDivElement>();
      const legacyCallback = vi.fn((_: HTMLDivElement | null) => {
        return undefined;
      });

      const { container, rerender, unmount } = renderWithTheme(
        <Slider defaultValue={0} ref={objectRef} />
      );
      const sliderRoot = container.firstElementChild as HTMLDivElement;
      expect(objectRef.current).toBe(sliderRoot);

      rerender(<Slider defaultValue={0} ref={legacyCallback} />);
      expect(objectRef.current).toBeNull();
      expect(legacyCallback).toHaveBeenCalledTimes(1);
      expect(legacyCallback).toHaveBeenCalledWith(sliderRoot);

      unmount();
      expect(legacyCallback).toHaveBeenCalledTimes(2);
      expect(legacyCallback).toHaveBeenLastCalledWith(null);
    });
  });
});

describe('range keyboard and form events', () => {
  it('lets the React key handler reject edits before changing or committing the range', () => {
    const seen: string[] = [];
    let veto = true;
    const { getByRole, container } = renderWithTheme(
      <Slider
        defaultValue={20}
        step={10}
        onKeyDown={event => {
          seen.push(
            event.currentTarget.tagName + ' ' + String(event.defaultPrevented)
          );
          if (veto) event.preventDefault();
        }}
        onChange={value => seen.push('edit ' + value)}
        onChangeCommitted={value => seen.push('commit ' + value)}
      />
    );
    container.addEventListener('keydown', event =>
      seen.push('parent ' + String(event.defaultPrevented))
    );
    const input = getByRole('slider');
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input).toHaveValue('20');
    expect(seen.splice(0)).toEqual(['DIV false', 'parent true']);
    veto = false;
    for (const composition of [{ isComposing: true }, { keyCode: 229 }]) {
      fireEvent.keyDown(input, { key: 'ArrowRight', ...composition });
      expect(input).toHaveValue('20');
      expect(seen.splice(0)).toEqual(['DIV false', 'parent false']);
    }
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input).toHaveValue('30');
    expect(seen).toEqual(['DIV false', 'edit 30', 'commit 30', 'parent true']);
  });

  it('uses the current external form for submission and reset without replacing the input', async () => {
    const commit = vi.fn();
    const example = (owner: string) => (
      <>
        <form id='local'>
          <Slider
            id='level-frame'
            name='level'
            form={owner}
            defaultValue={20}
            step={10}
            onChangeCommitted={commit}
          />
        </form>
        <form id='print' />
        <form id='scan' />
      </>
    );
    const { container, getByRole, rerender } = renderWithTheme(
      example('print')
    );
    const [local, print, scan] = container.querySelectorAll('form');
    if (!local || !print || !scan) throw new Error('Missing forms');
    const input = getByRole('slider');
    expect(input.parentElement).toHaveAttribute('id', 'level-frame');
    expect(input.parentElement).not.toHaveAttribute('form');
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(new FormData(local).has('level')).toBe(false);
    expect(new FormData(print).get('level')).toBe('30');
    rerender(example('scan'));
    expect(getByRole('slider')).toBe(input);
    expect(input).toHaveFocus();
    expect(new FormData(print).has('level')).toBe(false);
    expect(new FormData(scan).get('level')).toBe('30');
    print.reset();
    await Promise.resolve();
    expect(input).toHaveAttribute('aria-valuenow', '30');
    scan.reset();
    expect(new FormData(scan).get('level')).toBe('20');
    await Promise.resolve();
    expect(input).toHaveAttribute('aria-valuenow', '20');
    expect(input.parentElement).toHaveStyle({
      '--kit95-slider-position': '20%'
    });
    expect(commit).toHaveBeenCalledExactlyOnceWith(30);
  });
});
