import { fireEvent } from '@testing-library/react';

import { createSliderController, createSliderScale } from './core';

describe('slider scale', () => {
  it('keeps the precision of the origin when the interval is less precise', () => {
    const scale = createSliderScale({
      min: 0.05,
      max: 0.36,
      step: 0.1,
      marks: true
    });
    expect(scale.marks.map(m => m.value)).toEqual([0.05, 0.15, 0.25, 0.35]);
    expect(scale.keyValue(0.05, 'ArrowRight')).toBe(0.15);
    expect(scale.keyValue(0.35, 'ArrowRight')).toBe(0.36);
    expect(scale.keyValue(0.15, 'End')).toBe(0.36);
    expect(scale.keyValue(0.35, 'PageDown')).toBe(0.25);
    expect(createSliderScale({ step: 0.1 }).snap(0.15)).toBe(0.2);
  });

  it('sorts a copy of supplied marks for mark-only navigation and ties', () => {
    const marks = [{ value: 70 }, { value: 30 }, { value: 20 }, { value: 105 }];
    const scale = createSliderScale({ marks, step: null });
    expect(scale.marks.map(m => m.value)).toEqual([20, 30, 70]);
    expect(marks.map(m => m.value)).toEqual([70, 30, 20, 105]);
    expect(scale.snap(25)).toBe(30);
    expect(scale.keyValue(20, 'PageUp')).toBe(30);
    expect(scale.keyValue(30, 'PageDown')).toBe(20);
    expect(scale.keyValue(30, 'Home')).toBe(20);
    expect(scale.keyValue(30, 'End')).toBe(70);
    expect(scale.keyValue(33, 'ArrowRight')).toBe(70);
    expect(scale.keyValue(33, 'ArrowLeft')).toBe(30);
    expect(scale.keyValue(33, 'Tab')).toBeUndefined();
  });

  it('reverses horizontal pointing and arrow keys together in RTL', () => {
    const horizontal = createSliderScale({ step: 5 });
    const vertical = createSliderScale({ step: 5, orientation: 'vertical' });
    const rect = { bottom: 120, height: 100, left: 30, width: 200 };
    const point = { clientX: 80, clientY: 100 };
    expect(horizontal.pointerValue(point, rect)).toBe(25);
    expect(horizontal.pointerValue(point, rect, true)).toBe(75);
    expect(horizontal.keyValue(25, 'ArrowLeft', true)).toBe(30);
    expect(horizontal.keyValue(25, 'ArrowRight', true)).toBe(20);
    expect(vertical.pointerValue(point, rect, true)).toBe(20);
    expect(vertical.keyValue(20, 'ArrowUp', true)).toBe(25);
    expect(vertical.keyValue(20, 'ArrowRight', true)).toBe(25);
  });

  it('keeps zero-sized tracks and degenerate ranges finite', () => {
    const scale = createSliderScale({ min: 2, max: 2, marks: true });
    expect(scale.percent(2)).toBe(0);
    expect(scale.snap(85)).toBe(2);
    expect(
      scale.pointerValue(
        { clientX: 20, clientY: 20 },
        { width: 0, height: 0, bottom: 0, left: 0 }
      )
    ).toBeUndefined();
    expect(createSliderScale({ step: 0, marks: true }).marks).toEqual([]);
    expect(createSliderScale({ step: 1e-8, marks: true }).marks).toEqual([]);
  });
});

describe('slider DOM controller', () => {
  function setup() {
    const form = document.createElement('form');
    form.innerHTML =
      '<input name="v" value="a"><div><input type="range" name="v" value="15" step="any"></div><input name="sku" value="b"><input name="v" disabled value="c">';
    const root = form.querySelector('div');
    const input = root?.querySelector('input');
    if (!root || !input) throw new Error('Missing slider fixture');
    const onChange = vi.fn(() => Array.from(new FormData(form)));
    const onChangeCommitted = vi.fn();
    const controller = createSliderController(root, {
      onChange,
      onChangeCommitted
    });
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 20)
    );
    return { root, input, form, controller, onChange, onChangeCommitted };
  }

  it('submits the new value inside the callback, keeps entry order and resets silently', async () => {
    const { input, form, controller, onChange, onChangeCommitted } = setup();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(onChange.mock.results[0]?.value).toEqual([
      ['v', 'a'],
      ['v', '16'],
      ['sku', 'b']
    ]);
    form.addEventListener('reset', e => e.preventDefault(), { once: true });
    form.reset();
    await Promise.resolve();
    expect(input.value).toBe('16');
    form.reset();
    expect(new FormData(form).getAll('v')).toEqual(['a', '15']);
    await Promise.resolve();
    expect(input).toHaveAttribute('aria-valuenow', '15');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChangeCommitted).toHaveBeenCalledTimes(1);
    controller.destroy();
  });

  it('tracks only the initiating pointer and discards a canceled drag', () => {
    const { root, input, controller, onChange, onChangeCommitted } = setup();
    const first = { pointerId: 1, isPrimary: true, clientX: 25, button: 0 };
    fireEvent.pointerDown(root, first);
    fireEvent.pointerMove(document, { ...first, pointerId: 2, clientX: 50 });
    fireEvent.pointerUp(document, { ...first, pointerId: 2 });
    expect(input.value).toBe('25');
    fireEvent.pointerCancel(document, first);
    fireEvent.pointerUp(document, first);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChangeCommitted).not.toHaveBeenCalled();

    fireEvent.pointerDown(root, first);
    fireEvent.pointerUp(document, { ...first, clientX: 85 });
    expect(input.value).toBe('85');
    expect(onChangeCommitted).toHaveBeenLastCalledWith(85);
    controller.destroy();
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    expect(input.value).toBe('85');
  });

  it('respects disabled fieldsets and cancels pending gestures on teardown', () => {
    const { root, input, controller, onChange, onChangeCommitted } = setup();
    const fieldset = document.createElement('fieldset');
    fieldset.disabled = true;
    fieldset.append(root);
    fireEvent.mouseDown(root, { clientX: 25 });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
    fieldset.disabled = false;
    fireEvent.mouseDown(root, { clientX: 25 });
    controller.destroy();
    fireEvent.mouseMove(document, { clientX: 30 });
    fireEvent.mouseUp(document, { clientX: 40 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChangeCommitted).not.toHaveBeenCalled();
  });

  it('keeps a controlled value on veto and adopts updates without re-emitting them', () => {
    const { root, input, controller, onChange, onChangeCommitted } = setup();
    controller.sync({ value: 22, onChange, onChangeCommitted });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenCalledWith(21);
    expect(onChangeCommitted).toHaveBeenCalledWith(21);
    expect(input.value).toBe('22');
    controller.sync({ value: 40 });
    expect(input.value).toBe('40');
    expect(root.style.getPropertyValue('--kit95-slider-position')).toBe('40%');
    expect(onChange).toHaveBeenCalledTimes(1);
    controller.destroy();
  });
});

it('commits the same proposed step for native edits and keys on a controlled range', () => {
  const root = document.createElement('div');
  const input = root.appendChild(document.createElement('input'));
  input.type = 'range';
  const edits: number[] = [];
  const commits: number[] = [];
  const control = createSliderController(root, {
    scale: createSliderScale({ step: 10 }),
    value: 20,
    onChange: value => edits.push(value),
    onChangeCommitted: value => commits.push(value)
  });
  for (const composition of [{ isComposing: true }, { keyCode: 229 }]) {
    expect(fireEvent.keyDown(input, { key: 'End', ...composition })).toBe(true);
    expect(input.value).toBe('20');
  }
  fireEvent.input(input, { target: { value: '34' } });
  expect(input.value).toBe('20');
  fireEvent.change(input);
  fireEvent.keyDown(input, { key: 'ArrowRight' });
  expect(input.value).toBe('20');
  expect(edits).toEqual([30, 30]);
  expect(commits).toEqual(edits);
  control.destroy();
});

it('follows a detached range when its host joins the document', async () => {
  const root = document.createElement('div');
  const input = root.appendChild(document.createElement('input'));
  input.type = 'range';
  input.defaultValue = '15';
  const control = createSliderController(root);
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => {
    control.destroy();
    form.remove();
  });
  form.append(root);
  control.sync({});
  fireEvent.keyDown(input, { key: 'End' });
  form.reset();
  await Promise.resolve();
  expect(input.value).toBe('15');
  expect(input).toHaveAttribute('aria-valuenow', '15');
});
