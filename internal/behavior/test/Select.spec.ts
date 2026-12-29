// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  getSelectKeyAction,
  getSelectState,
  moveSelectIndex,
  searchSelectOptions
} from '../src/Select/core';

const options = [
  { value: 0, label: 'Alpha' },
  { value: 1, label: 'Beta' },
  { value: 2, label: 'Blue' },
  { value: 3, label: 'Über' }
];

describe('Select state without a framework or DOM', () => {
  it('distinguishes a missing selection from an active row', () => {
    expect(getSelectState([], 1)).toMatchObject({
      selectedIndex: -1,
      activeIndex: -1
    });
    expect(getSelectState(options, 100)).toMatchObject({
      selectedIndex: -1,
      activeIndex: 0
    });
    expect(getSelectState(options, 0)).toMatchObject({
      selectedIndex: 0,
      activeIndex: 0
    });
  });

  it('follows option values across a reorder and falls back when an option disappears', () => {
    const active = { value: 2, label: 'Old blue' };
    const reordered = [...options].reverse();
    expect(getSelectState(reordered, 0, active)).toMatchObject({
      selectedIndex: 3,
      activeIndex: 1
    });
    expect(getSelectState(options.slice(0, 2), 1, active)).toMatchObject({
      selectedIndex: 1,
      activeIndex: 1
    });
  });

  it('keeps focus within the available options', () => {
    expect(moveSelectIndex('next', 0, -1, -1)).toBe(-1);
    expect(moveSelectIndex('previous', 4, 0, 2)).toBe(0);
    expect(moveSelectIndex('next', 4, 3, 2)).toBe(3);
    expect(moveSelectIndex('selected', 4, 3, -1)).toBe(0);
    expect(moveSelectIndex('selected', 4, 3, 2)).toBe(2);
  });

  it('keeps disabled rows out of navigation, hover, and typeahead', () => {
    const choices = [
      { value: 0, disabled: true },
      { value: 1 },
      { value: 2, label: 'Blue', disabled: true },
      { value: 3, label: 'Black' },
      { value: 4, disabled: true }
    ];
    expect(getSelectState(choices, 0, choices[2])).toMatchObject({
      selectedIndex: 0,
      activeIndex: 1
    });
    expect(moveSelectIndex('first', choices, 3, 0)).toBe(1);
    expect(moveSelectIndex('last', choices, 1, 0)).toBe(3);
    expect(moveSelectIndex('next', choices, 1, 0)).toBe(3);
    expect(moveSelectIndex('next', choices, 3, 0)).toBe(3);
    expect(moveSelectIndex('previous', choices, 3, 0)).toBe(1);
    expect(moveSelectIndex('previous', choices, 1, 0)).toBe(1);
    expect(moveSelectIndex(2, choices, 1, 0)).toBe(1);
    expect(searchSelectOptions(choices, '', 'b', 0).index).toBe(3);
    expect(searchSelectOptions(choices, '', '1', 0).index).toBe(1);
    expect(getSelectKeyAction({ key: '1' }, true)).toEqual({
      type: 'search',
      letter: '1'
    });
    const disabled = choices.map(option => ({ ...option, disabled: true }));
    expect(getSelectState(disabled, 1).activeIndex).toBe(-1);
    expect(moveSelectIndex('last', disabled, 1, 0)).toBe(-1);
  });

  it('interprets navigation, composition and modified keys', () => {
    expect(getSelectKeyAction({ key: 'ArrowDown' }, false)).toEqual({
      type: 'open'
    });
    expect(getSelectKeyAction({ key: 'ArrowDown' }, true)).toEqual({
      type: 'move',
      move: 'next'
    });
    expect(getSelectKeyAction({ code: 'Space' }, true)).toEqual({
      type: 'commit',
      focusTrigger: true
    });
    expect(getSelectKeyAction({ key: 'Tab', shiftKey: true }, true)).toEqual({
      type: 'commit',
      focusTrigger: false
    });
    expect(getSelectKeyAction({ key: 'Enter' }, false)).toEqual({
      type: 'open'
    });
    expect(
      getSelectKeyAction({ key: 'Enter', shiftKey: true }, false)
    ).toBeUndefined();
    expect(
      getSelectKeyAction({ key: 'ArrowUp', ctrlKey: true }, true)
    ).toBeUndefined();
    expect(
      getSelectKeyAction({ key: 'Enter', isComposing: true }, true)
    ).toBeUndefined();
    expect(
      getSelectKeyAction({ code: 'KeyA', keyCode: 229 }, true)
    ).toBeUndefined();
    expect(
      getSelectKeyAction({ key: 'Enter', keyCode: 229 }, false, true)
    ).toBeUndefined();
    expect(
      getSelectKeyAction({ key: 'ü', code: 'BracketLeft' }, false)
    ).toEqual({ type: 'search', letter: 'ü' });
  });

  it('cycles on a repeated letter and starts a new prefix after a miss', () => {
    const { index, prefix } = searchSelectOptions(options, '', 'b', 0);
    expect(index).toBe(1);
    expect(searchSelectOptions(options, prefix, 'B', index).index).toBe(2);
    expect(searchSelectOptions(options, prefix, 'b', 2).index).toBe(1);
    expect(searchSelectOptions(options, prefix, 'l', index)).toEqual({
      index: 2,
      prefix: 'BL'
    });
    expect(searchSelectOptions(options, 'BL', 'ü', 2)).toEqual({
      index: 3,
      prefix: 'Ü'
    });
  });
});
