import {
  type EventType,
  fireEvent,
  render,
  screen
} from '@testing-library/react';
import React, { forwardRef } from 'react';

import {
  isReactFocusEvent,
  isReactKeyboardEvent,
  isReactMouseEvent
} from './events';

type FireEventMap = Record<string, EventType>;

const focusEventTypesMap: FireEventMap = { blur: 'blur', focus: 'focus' };

const keyboardEventTypesMap: FireEventMap = {
  keydown: 'keyDown',
  keypress: 'keyPress',
  keyup: 'keyUp'
};

const mouseEventTypesMap: FireEventMap = {
  click: 'click',
  contextmenu: 'contextMenu',
  dblclick: 'doubleClick',
  drag: 'drag',
  dragend: 'dragEnd',
  dragenter: 'dragEnter',
  dragexit: 'dragExit',
  dragleave: 'dragLeave',
  dragover: 'dragOver',
  dragstart: 'dragStart',
  drop: 'drop',
  mousedown: 'mouseDown',
  mouseenter: 'mouseEnter',
  mouseleave: 'mouseLeave',
  mousemove: 'mouseMove',
  mouseout: 'mouseOut',
  mouseover: 'mouseOver',
  mouseup: 'mouseUp'
};

const OnEverything = forwardRef<
  HTMLInputElement,
  {
    callback: (event: React.SyntheticEvent<HTMLInputElement>) => void;
  }
>(({ callback }, ref) => {
  return (
    <input
      onBlur={callback}
      onClick={callback}
      onContextMenu={callback}
      onDoubleClick={callback}
      onDrag={callback}
      onDragEnd={callback}
      onDragEnter={callback}
      onDragExit={callback}
      onDragLeave={callback}
      onDragOver={callback}
      onDragStart={callback}
      onDrop={callback}
      onFocus={callback}
      onKeyDown={callback}
      onKeyPress={callback}
      onKeyUp={callback}
      onMouseDown={callback}
      onMouseEnter={callback}
      onMouseLeave={callback}
      onMouseMove={callback}
      onMouseOut={callback}
      onMouseOver={callback}
      onMouseUp={callback}
      ref={ref}
    />
  );
});

const renderEventTester = async () => {
  const callback =
    vi.fn<(event: React.SyntheticEvent<HTMLInputElement>) => void>();
  render(<OnEverything callback={callback} />);
  const input = await screen.findByRole('textbox');

  return {
    callback,
    emit: (fireEventFunctionName: keyof typeof fireEvent, init?: EventInit) => {
      fireEvent[fireEventFunctionName](input, init);
      const callbackCall =
        callback.mock.calls[callback.mock.calls.length - 1]?.[0];
      if (!callbackCall) {
        throw new Error(
          `Expected callback to be called for ${fireEventFunctionName}`
        );
      }
      return callbackCall;
    }
  };
};

describe('isReactFocusEvent', () => {
  let emit: (
    fireEventFunctionName: keyof typeof fireEvent,
    init?: EventInit | KeyboardEventInit
  ) => React.SyntheticEvent<HTMLInputElement, Event>;
  beforeEach(async () => {
    ({ emit } = await renderEventTester());
  });

  it.each(Object.entries(focusEventTypesMap))(
    'returns correct results for %s',
    (focusEventType, fireEventName) => {
      expect(isReactFocusEvent(new Event(focusEventType))).toBeFalsy();
      const event = emit(fireEventName);
      expect(isReactFocusEvent(event)).toBeTruthy();
    }
  );
});

describe('isReactKeyboardEvent', () => {
  let emit: (
    fireEventFunctionName: keyof typeof fireEvent,
    init?: EventInit | KeyboardEventInit
  ) => React.SyntheticEvent<HTMLInputElement, Event>;
  beforeEach(async () => {
    ({ emit } = await renderEventTester());
  });

  it.each(Object.entries(keyboardEventTypesMap))(
    'returns correct results for %s',
    (keyboardEventType, fireEventName) => {
      expect(isReactKeyboardEvent(new Event(keyboardEventType))).toBeFalsy();
      const event = emit(
        fireEventName,
        keyboardEventType === 'keypress'
          ? { key: 'a', charCode: 97 }
          : undefined
      );
      expect(isReactKeyboardEvent(event)).toBeTruthy();
    }
  );
});

describe('isReactMouseEvent', () => {
  let emit: (
    fireEventFunctionName: keyof typeof fireEvent,
    init?: EventInit | KeyboardEventInit
  ) => React.SyntheticEvent<HTMLInputElement, Event>;
  beforeEach(async () => {
    ({ emit } = await renderEventTester());
  });

  it.each(Object.entries(mouseEventTypesMap))(
    'returns correct results for %s',
    (mouseEventType, fireEventName) => {
      expect(isReactMouseEvent(new Event(mouseEventType))).toBeFalsy();
      const event = emit(fireEventName);
      expect(isReactMouseEvent(event)).toBeTruthy();
    }
  );
});
