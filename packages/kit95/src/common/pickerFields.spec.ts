import { fireEvent, within } from '@testing-library/react';

import { mountColorInput } from '../ColorInput/dom';
import { mountDatePicker } from '../DatePicker/dom';
import { mountMenuList } from '../MenuList/dom';
import { mountSelect } from '../Select/dom';
import { mountSlider } from '../Slider/dom';
import { mountTooltip } from '../Tooltip/dom';

function setup<Options>(
  mount: (
    host: HTMLElement,
    options: Options
  ) => { destroy: () => void; update: (next: Options) => void },
  options: NoInfer<Options>
) {
  const form = document.createElement('form');
  const host = document.createElement('div');
  form.append(host);
  document.body.append(form);
  const control = mount(host, options);
  onTestFinished(() => {
    control.destroy();
    form.remove();
    vi.useRealTimers();
  });
  return { form, host, ...control, ui: within(host) };
}

describe('mountSelect', () => {
  const alpha = { label: 'Alpha', value: 1 };
  const beta = { label: 'Beta', value: 2 };
  const bravo = { label: 'Bravo', value: 3 };
  const options = {
    ariaLabel: 'Channel',
    name: 'channel',
    options: [alpha, beta, bravo]
  };
  it('keeps focus on the active value across reorder, then commits or dismisses', () => {
    const change = vi.fn();
    const { ui, update, form, destroy, host } = setup(
      mountSelect<number>,
      options
    );
    const trigger = ui.getByRole('button', { name: 'Channel' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger).toHaveAttribute(
      'aria-controls',
      ui.getByRole('listbox').id
    );
    const first = ui.getByRole('option', { selected: true });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    update({ ...options, options: [bravo, alpha, beta], onChange: change });
    const second = ui.getByRole('option', { name: 'Beta' });
    expect(second).toHaveFocus();
    fireEvent.keyDown(second, { key: 'Enter' });
    expect(change).toHaveBeenCalledWith(beta, expect.any(KeyboardEvent));
    expect(new FormData(form).get('channel')).toBe('2');
    expect(trigger).toHaveFocus();
    fireEvent.mouseDown(trigger);
    fireEvent.keyDown(ui.getByRole('option', { selected: true }), {
      key: 'Home'
    });
    fireEvent.keyDown(ui.getByRole('option', { name: 'Bravo' }), {
      key: 'Escape'
    });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent('Beta');
    expect(ui.queryByRole('listbox')).toBeNull();
    trigger.click();
    fireEvent.mouseDown(document.body);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    destroy();
    trigger.click();
    expect(host).toBeEmptyDOMElement();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
  it('cycles by letter, skips cancelled resets and submits the latest default immediately', () => {
    vi.useFakeTimers();
    const change = vi.fn();
    const { ui, update, form } = setup(mountSelect<number>, {
      ...options,
      onChange: change
    });
    const trigger = ui.getByRole('button');
    fireEvent.keyDown(trigger, { key: 'b' });
    fireEvent.keyDown(trigger, { key: 'b' });
    expect(trigger).toHaveTextContent('Bravo');
    update({ ...options, defaultValue: 2, onChange: change });
    form.addEventListener('reset', e => e.preventDefault(), { once: true });
    form.reset();
    vi.runAllTimers();
    expect(trigger).toHaveTextContent('Bravo');
    form.reset();
    expect(new FormData(form).get('channel')).toBe('2');
    vi.runAllTimers();
    expect(trigger).toHaveTextContent('Beta');
    expect(change).toHaveBeenCalledTimes(2);
  });
  it('supports controlled values, empty menus, and inherited disabled state', async () => {
    const change = vi.fn();
    const { host, ui, update, form } = setup(mountSelect<number>, {
      ...options,
      value: 1,
      onChange: change
    });
    const trigger = ui.getByRole('button');
    trigger.click();
    ui.getByRole('option', { name: 'Beta' }).click();
    expect(change).toHaveBeenCalledOnce();
    expect(trigger).toHaveTextContent('Alpha');
    update({ ...options, options: [] });
    trigger.click();
    expect(ui.getByRole('listbox')).toHaveFocus();
    update(options);
    expect(ui.getByRole('option', { name: 'Alpha' })).toHaveFocus();
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    form.append(fieldset);
    fieldset.append(host);
    update(options);
    await Promise.resolve();
    trigger.click();
    expect(ui.queryByRole('listbox')).toBeNull();
    expect(new FormData(form).has('channel')).toBe(false);
  });
});

describe('mountSlider', () => {
  it('keeps focus, edits and marks when the wrapper and its ref change', () => {
    const ref = { current: null as HTMLElement | null };
    const nextRef = { current: null as HTMLElement | null };
    const options = {
      ref,
      'aria-label': 'Volume',
      'aria-valuetext': 'Low',
      defaultValue: 20,
      name: 'volume',
      className: 'panel',
      marks: [{ value: 20, label: 'Low' }, { value: 75 }],
      size: 140,
      step: null,
      tabIndex: 2,
      style: { '--kit95-slider-size': '80%', marginLeft: 12 }
    };
    const { ui, update, form, destroy } = setup(mountSlider, options);
    const input = ui.getByRole<HTMLInputElement>('slider', { name: 'Volume' });
    expect(ref.current).toHaveClass('kit95-slider', 'panel');
    expect(ref.current?.style.getPropertyValue('--kit95-slider-size')).toBe(
      '80%'
    );
    expect(ref.current?.style.marginLeft).toBe('12px');
    expect(ref.current).not.toHaveAttribute('aria-label');
    expect(input).toHaveAttribute('aria-valuetext', 'Low');
    expect(input.tabIndex).toBe(2);
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(input.value).toBe('75');
    update({ ...options, as: 'section', ref: nextRef, style: {} });
    expect(ref.current).toBeNull();
    expect(nextRef.current?.localName).toBe('section');
    expect(nextRef.current).toContainElement(input);
    expect(nextRef.current).toHaveAttribute('data-marks');
    expect(nextRef.current?.style.getPropertyValue('--kit95-slider-size')).toBe(
      '140px'
    );
    expect(ui.getAllByTestId('tick')).toHaveLength(2);
    expect(ui.getByTestId('mark')).toHaveTextContent('Low');
    expect(input).toHaveFocus();
    expect(new FormData(form).get('volume')).toBe('75');
    update({ ...options, disabled: true });
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('aria-disabled', 'true');
    destroy();
    expect(ref.current).toBeNull();
    expect(nextRef.current).toBeNull();
  });

  it('honors canceled keyboard edits and stops a drag during synchronous focus teardown', () => {
    const onChange = vi.fn();
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
    const { ui, update, host, destroy } = setup(mountSlider, { onChange });
    const slider = ui.getByRole('slider');
    update({ onChange, onKeyDown, onFocus: destroy });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalledOnce();
    const root = host.firstElementChild;
    if (!root) throw new Error('Missing slider');
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 10)
    );
    fireEvent.mouseDown(root, { clientX: 50 });
    expect(root.isConnected).toBe(false);
    fireEvent.mouseUp(document, { clientX: 90 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('moves between explicit marks, preserves focus, and resets without committing', async () => {
    const commit = vi.fn();
    const options = {
      ariaLabel: 'Volume',
      name: 'volume',
      defaultValue: 10,
      step: null,
      marks: [
        { value: 10, label: 'Low' },
        { value: 70, label: 'High' }
      ],
      onChangeCommitted: commit
    };
    const { host, form, ui, update, destroy } = setup(mountSlider, options);
    const range = ui.getByRole('slider', { name: 'Volume' });
    range.focus();
    fireEvent.keyDown(range, { key: 'ArrowUp' });
    expect(commit).toHaveBeenCalledWith(70);
    update({ ...options, orientation: 'vertical', size: 200 });
    expect(range).toHaveFocus();
    expect(range).toHaveAttribute('aria-orientation', 'vertical');
    expect(new FormData(form).get('volume')).toBe('70');
    expect(host.querySelectorAll('.kit95-slider-tick')).toHaveLength(2);
    form.reset();
    await Promise.resolve();
    expect(range).toHaveAttribute('aria-valuenow', '10');
    expect(host.firstElementChild).toHaveStyle({
      '--kit95-slider-position': '10%'
    });
    destroy();
    fireEvent.keyDown(range, { key: 'ArrowUp' });
    expect(commit).toHaveBeenCalledOnce();
  });
  it('rebinds an external form and honors controlled and disabled values', async () => {
    const change = vi.fn();
    const options = {
      ariaLabel: 'Gain',
      value: 3,
      min: 1,
      max: 4,
      onChange: change
    };
    const { ui, update, form } = setup(mountSlider, options);
    const range = ui.getByRole('slider');
    fireEvent.keyDown(range, { key: 'End' });
    expect(change).toHaveBeenCalledWith(4);
    expect(range).toHaveValue('3');
    update({ ...options, disabled: true });
    fireEvent.keyDown(range, { key: 'Home' });
    expect(change).toHaveBeenCalledOnce();
    const other = document.createElement('form');
    other.id = 'external';
    form.after(other);
    onTestFinished(() => other.remove());
    update({ form: 'external', name: 'gain', defaultValue: 5 });
    fireEvent.keyDown(range, { key: 'Home' });
    other.reset();
    await Promise.resolve();
    expect(range).toHaveAttribute('aria-valuenow', '5');
  });
});

describe('mountColorInput', () => {
  it('applies native attributes and refs to the input and preserves host classes', () => {
    const ref = { current: null as HTMLInputElement | null };
    const onFocus = vi.fn();
    const options = {
      ref,
      onFocus,
      className: 'ink',
      style: { marginLeft: 2 },
      list: 'inks',
      'aria-label': 'Pen',
      'data-command': 'color'
    };
    const { ui, host, update, destroy } = setup(mountColorInput, options);
    host.className = 'palette';
    const input = ui.getByLabelText('Pen');
    const trigger = input.parentElement;
    expect(trigger).toHaveClass('kit95-button', 'kit95-color-input');
    expect(ref.current).toBe(input);
    expect(input).toHaveClass('kit95-color-input__input', 'ink');
    expect(input).toHaveStyle({ marginLeft: '2px' });
    expect(input).toHaveAttribute('list', 'inks');
    expect(input).toHaveAttribute('data-command', 'color');
    ref.current?.focus();
    expect(onFocus).toHaveBeenCalledOnce();
    update({ disabled: true });
    expect(input).not.toHaveAttribute('data-command');
    expect(input).not.toHaveAttribute('list');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('readonly');
    expect(trigger).toHaveAttribute('aria-disabled', 'true');
    expect(ref.current).toBeNull();
    destroy();
    expect(host).toHaveClass('palette');
    fireEvent.focus(input);
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it('prevents read-only changes before and after canceled and accepted resets', () => {
    vi.useFakeTimers();
    const onInput = vi.fn();
    const onChange = vi.fn();
    const options = { name: 'ink', defaultValue: '#110000', onInput, onChange };
    const { host, form, update } = setup(mountColorInput, options);
    const input = host.querySelector('input');
    if (!input) throw new Error('Missing ink input');
    fireEvent.change(input, { target: { value: '#220000' } });
    update({ ...options, readOnly: true });
    form.addEventListener('reset', e => e.preventDefault(), { once: true });
    form.reset();
    fireEvent.input(input, { target: { value: '#330000' } });
    expect(input).toHaveValue('#220000');
    form.reset();
    fireEvent.change(input, { target: { value: '#440000' } });
    expect(input).toHaveValue('#110000');
    expect(new FormData(form).get('ink')).toBe('#110000');
    expect(onChange).toHaveBeenCalledOnce();
    expect(onInput).not.toHaveBeenCalled();
  });

  it('paints live edits and the native reset, preserving focus during updates', () => {
    vi.useFakeTimers();
    const change = vi.fn();
    const options = {
      ariaLabel: 'Ink',
      name: 'ink',
      defaultValue: '#110000',
      onChange: change
    };
    const { host, ui, form, update, destroy } = setup(mountColorInput, options);
    const input = ui.getByLabelText('Ink');
    const preview = host.querySelector('.kit95-color-input__preview');
    input.focus();
    fireEvent.input(input, { target: { value: '#220000' } });
    expect(preview).toHaveStyle({ backgroundColor: 'rgb(34, 0, 0)' });
    fireEvent.change(input);
    expect(change).toHaveBeenCalledWith('#220000', expect.any(Event));
    update({ ...options, variant: 'flat', defaultValue: '#330000' });
    expect(input).toHaveFocus();
    expect(host.querySelector('.kit95-separator')).toBeNull();
    expect(new FormData(form).get('ink')).toBe('#220000');
    form.reset();
    vi.runAllTimers();
    expect(preview).toHaveStyle({ backgroundColor: 'rgb(51, 0, 0)' });
    update({ ...options, value: '#440000' });
    fireEvent.change(input, { target: { value: '#550000' } });
    expect(input).toHaveValue('#440000');
    destroy();
    fireEvent.change(input);
    expect(change).toHaveBeenCalledTimes(2);
  });
});

describe('mountMenuList', () => {
  it('skips disabled items and retains the focused command by ID', () => {
    const open = { id: 'open', label: 'Open' };
    const save = { id: 'save', label: 'Save', disabled: true };
    const print = { id: 'print', label: 'Print' };
    const options = { ariaLabel: 'File', items: [open, save, print] };
    const select = vi.fn();
    const { ui, update, destroy } = setup(mountMenuList, options);
    const first = ui.getByRole('menuitem', { name: 'Open' });
    const last = ui.getByRole('menuitem', { name: 'Print' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(last).toHaveFocus();
    update({
      ...options,
      items: [print, open, save],
      inline: true,
      onSelect: select
    });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith('print', expect.any(MouseEvent));
    ui.getByRole('menuitem', { name: 'Save' }).click();
    fireEvent.keyDown(last, { key: 'ArrowRight' });
    expect(first).toHaveFocus();
    update({ ...options, items: [save, print] });
    expect(last).toHaveFocus();
    destroy();
    last.click();
    expect(select).toHaveBeenCalledOnce();
  });
});

describe('mountTooltip', () => {
  it('preserves a trigger, its descriptions and pending focus timer on a text update', () => {
    vi.useFakeTimers();
    const trigger = document.createElement('button');
    const original = document.createElement('div');
    original.append(trigger);
    trigger.setAttribute('aria-describedby', 'shortcut');
    const options = { trigger, text: 'Print', enterDelay: 100 };
    const { ui, update, destroy } = setup(mountTooltip, options);
    trigger.focus();
    vi.advanceTimersByTime(75);
    const onOpen = vi.fn();
    update({ ...options, text: 'Print pages', onOpen });
    expect(trigger).toHaveFocus();
    vi.advanceTimersByTime(25);
    const tip = ui.getByRole('tooltip');
    expect(tip).toHaveTextContent('Print pages');
    expect(onOpen).toHaveBeenCalledOnce();
    expect(trigger).toHaveAttribute('aria-describedby', 'shortcut ' + tip.id);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(ui.queryByRole('tooltip')).toBeNull();
    destroy();
    expect(trigger.parentNode).toBe(original);
    expect(trigger).toHaveAttribute('aria-describedby', 'shortcut');
  });
  it('cancels a delayed hover on destroy and gives plain text a tab stop', () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    const { host, destroy } = setup(mountTooltip, {
      trigger: 'Help',
      text: 'Press F1',
      onOpen
    });
    const wrapper = host.firstElementChild;
    expect(wrapper).toHaveAttribute('tabindex', '0');
    if (wrapper) fireEvent.mouseEnter(wrapper);
    destroy();
    vi.runAllTimers();
    expect(onOpen).not.toHaveBeenCalled();
  });
});

describe('mountDatePicker', () => {
  it('keeps the window ref and focused day across an external date change', () => {
    const ref = { current: null as HTMLDivElement | null };
    const onAccept = vi.fn();
    const options = {
      date: '2024-02-29',
      ref,
      onAccept,
      className: 'calendar'
    };
    const { host, ui, update, destroy } = setup(mountDatePicker, options);
    const root = host.firstElementChild;
    expect(ref.current).toBe(root);
    expect(root).toHaveClass('kit95-date-picker', 'kit95-window', 'calendar');
    expect(ref.current?.style.margin).toBe('');
    ui.getByRole('button', { name: 'Thursday, February 29, 2024' }).focus();
    update({
      ...options,
      date: '2025-03-01',
      style: { margin: 0 },
      shadow: false
    });
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-shadow', 'false');
    expect(root).toHaveStyle({ margin: '0px' });
    expect(
      ui.getByRole('button', { name: 'Saturday, March 1, 2025' })
    ).toHaveFocus();
    ui.getByRole('button', { name: 'OK' }).click();
    expect(onAccept).toHaveBeenCalledWith('2025-03-01');
    destroy();
    expect(ref.current).toBeNull();
  });

  it('navigates by keyboard, retains the draft across updates and returns the visible date', () => {
    const options = { date: '2024-01-31' };
    const { ui, update, host } = setup(mountDatePicker, options);
    const first = ui.getByRole('button', {
      name: 'Wednesday, January 31, 2024'
    });
    first.focus();
    fireEvent.keyDown(first, { key: 'PageDown' });
    const leap = ui.getByRole('button', {
      name: 'Thursday, February 29, 2024'
    });
    const onAccept = vi.fn();
    update({ ...options, onAccept });
    expect(leap).toHaveFocus();
    fireEvent.keyDown(leap, { key: 'PageDown', shiftKey: true });
    expect(
      ui.getByRole('button', { name: 'Friday, February 28, 2025' })
    ).toHaveFocus();
    expect(host.querySelectorAll('[role=grid] [tabindex="0"]')).toHaveLength(1);
    expect(ui.getByRole('spinbutton', { name: 'Year' })).toHaveValue(2025);
    ui.getByRole('button', { name: 'OK' }).click();
    expect(onAccept).toHaveBeenCalledWith('2025-02-28');
    expect(ui.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('keeps the calendar grid and clears unused cells when the month changes', () => {
    const { host, ui, update } = setup(mountDatePicker, { date: '2024-01-31' });
    const grid = ui.getByRole('grid');
    const cells = Array.from(grid.querySelectorAll('[role=gridcell]'));
    const year = ui.getByRole('spinbutton', { name: 'Year' });
    expect(cells).toHaveLength(42);
    const day = ui.getByRole('button', {
      name: 'Wednesday, January 31, 2024'
    });
    day.focus();
    update({ date: '2024-02-28' });
    expect(day).toHaveFocus();
    expect(day).toHaveAccessibleName('Wednesday, February 28, 2024');
    expect(day).toHaveTextContent('28');
    for (const [date, offset, length] of [
      ['2024-02-29', 4, 29],
      ['2025-02-28', 6, 28],
      ['2025-06-30', 0, 30],
      ['2025-03-31', 6, 31]
    ] as const) {
      update({ date });
      const current = grid.querySelectorAll('[role=gridcell]');
      expect(current).toHaveLength(cells.length);
      expect(cells.every((cell, index) => cell === current[index])).toBe(true);
      expect(grid.querySelectorAll('[data-day]')).toHaveLength(length);
      expect(cells.map(cell => cell.textContent)).toEqual(
        Array.from({ length: 42 }, (_, index) =>
          index >= offset && index < offset + length
            ? String(index - offset + 1)
            : ''
        )
      );
      const selected = ui.getByRole('gridcell', { selected: true });
      expect(selected.textContent).toBe(String(length));
      expect(selected.firstElementChild).toHaveFocus();
      expect(host.querySelectorAll('[role=grid] [tabindex="0"]')).toHaveLength(
        1
      );
      expect(ui.getByRole('spinbutton', { name: 'Year' })).toBe(year);
    }
  });

  it('commits typed years and keeps the accepted year through form reset', () => {
    const onAccept = vi.fn();
    const { ui, form } = setup(mountDatePicker, {
      date: '2024-02-29',
      onAccept
    });
    const year = ui.getByRole('spinbutton', { name: 'Year' });
    year.focus();
    fireEvent.input(year, { target: { value: '2025' } });
    year.blur();
    expect(ui.getByRole('grid')).toHaveAccessibleName('February 2025');
    expect(ui.getByRole('gridcell', { selected: true })).toHaveTextContent(
      '28'
    );
    year.focus();
    fireEvent.input(year, { target: { value: '0' } });
    year.blur();
    expect(year).toHaveValue(2025);
    fireEvent.input(year, { target: { value: '2030' } });
    form.reset();
    expect(year).toHaveValue(2025);
    ui.getByRole('button', { name: 'OK' }).click();
    expect(onAccept).toHaveBeenCalledExactlyOnceWith('2025-02-28');
  });

  it('uses the month menu and year spinner without submitting an enclosing form', () => {
    const onCancel = vi.fn();
    const { ui, form, destroy, host } = setup(mountDatePicker, {
      date: '2024-01-31',
      onCancel
    });
    const submit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', submit);
    fireEvent.mouseDown(ui.getByRole('combobox', { name: 'Month' }));
    ui.getByRole('option', { name: 'February' }).click();
    expect(ui.getByRole('gridcell', { selected: true })).toHaveTextContent(
      '29'
    );
    ui.getByRole('button', { name: 'Increment' }).click();
    expect(ui.getByRole('gridcell', { selected: true })).toHaveTextContent(
      '28'
    );
    ui.getByRole('button', { name: 'Cancel' }).click();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
    destroy();
    expect(host).toBeEmptyDOMElement();
  });
});
