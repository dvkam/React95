// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  getSelectKeyAction,
  getSelectState,
  moveSelectIndex,
  searchSelectOptions
} from './core';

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
    expect(getSelectKeyAction({ key: 'Enter' }, false)).toBeUndefined();
    expect(
      getSelectKeyAction({ key: 'ArrowUp', ctrlKey: true }, true)
    ).toBeUndefined();
    expect(
      getSelectKeyAction({ key: 'Enter', isComposing: true }, true)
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
