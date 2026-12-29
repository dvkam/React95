import { fireEvent, render, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import { injectStyle } from '../../test/injectStyle';
import { Select, SelectNative, type SelectRef } from './SelectStandalone';

import css from './Select.css?raw';

beforeAll(() => injectStyle(css));

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Charlie' }
];

describe('standalone Select', () => {
  it('renders stable server IDs and accessible option names on the server', () => {
    const app = (
      <>
        <Select
          name='choice'
          aria-label='Choice'
          open
          onOpen={vi.fn()}
          options={options}
        />
        <SelectNative name='native' options={options} />
      </>
    );
    const first = renderToString(app);
    expect(renderToString(app)).toBe(first);
    expect(first).toContain('kit95-select__menu');
    expect(first).not.toContain('<style');
  });

  it('sets the trigger target while leaving classes and styles on its wrapper', () => {
    const { getByRole } = render(
      <Select as='section' className='month' style={{ height: 42 }} />
    );
    const trigger = getByRole('button');
    expect(trigger.tagName).toBe('SECTION');
    expect(trigger.parentElement).toHaveClass('kit95-select', 'month');
    expect(trigger.parentElement).toHaveStyle({ height: '42px' });
  });

  it('opens from a ref, skips composing keys and submits the committed value', () => {
    const ref = createRef<SelectRef>();
    const onChange = vi.fn();
    const { getByRole } = render(
      <form aria-label='Test'>
        <Select
          name='choice'
          aria-label='Choice'
          options={options}
          ref={ref}
          onChange={onChange}
        />
      </form>
    );
    const trigger = getByRole('button');
    const form = getByRole('form') as HTMLFormElement;
    ref.current?.focus();
    expect(trigger).toHaveFocus();
    expect(trigger.parentElement).toHaveStyle({ height: '28px' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const menu = getByRole('listbox', { name: 'Choice' });
    expect(trigger).toHaveAttribute('aria-controls', menu.id);
    expect(menu).toHaveStyle({ position: 'absolute' });
    fireEvent.keyDown(menu, { key: 'End' });
    expect(getByRole('option', { name: 'Charlie' })).toHaveFocus();
    expect(fireEvent.keyDown(menu, { key: 'Enter', keyCode: 229 })).toBe(true);
    fireEvent.keyDown(menu, { key: 'Enter', isComposing: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(new FormData(form).get('choice')).toBe('a');
    fireEvent.keyDown(menu, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(new FormData(form).get('choice')).toBe('c');
    expect(ref.current?.node?.value).toBe('c');
    expect(trigger).toHaveFocus();
  });

  it('keeps disabled and read-only triggers closed when their parent sends key events', () => {
    const onChange = vi.fn();
    const { getByRole, getAllByRole, queryByRole } = render(
      <form aria-label='Test'>
        <Select
          disabled
          options={options}
          name='disabled'
          onChange={onChange}
        />
        <Select readOnly options={options} name='fixed' onChange={onChange} />
        <SelectNative
          disabled
          options={options}
          name='disabledNative'
          onChange={onChange}
        />
      </form>
    );
    for (const trigger of getAllByRole('button')) {
      fireEvent.mouseDown(trigger);
      fireEvent.keyDown(trigger, { key: 'b' });
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    }
    expect(queryByRole('listbox')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect([...new FormData(getByRole('form') as HTMLFormElement)]).toEqual([
      ['fixed', 'a']
    ]);
  });

  it('tracks fieldset changes and allows the first legend to stay interactive', async () => {
    const { getByRole, queryByRole } = render(
      <fieldset disabled>
        <legend>
          <Select aria-label='Legend' options={options} />
        </legend>
        <Select aria-label='Group' options={options} />
      </fieldset>
    );
    expect(getByRole('button', { name: 'Legend' })).toHaveAttribute(
      'aria-disabled',
      'false'
    );
    const trigger = getByRole('button', { name: 'Group' });
    expect(trigger).toHaveAttribute('aria-disabled', 'true');
    fireEvent.mouseDown(trigger);
    expect(queryByRole('listbox')).toBeNull();
    getByRole('group').removeAttribute('disabled');
    await waitFor(() =>
      expect(trigger).toHaveAttribute('aria-disabled', 'false')
    );
    fireEvent.mouseDown(trigger);
    expect(getByRole('listbox')).toBeInTheDocument();
  });

  it('submits named values to an external form and omits missing selections', () => {
    const { getByRole } = render(
      <>
        <form aria-label='Test' id='test' />
        <Select name='empty' form='test' />
        <Select
          name='value'
          form='test'
          defaultValue={0}
          options={[{ value: 0, label: 'Zero' }]}
        />
        <SelectNative name='value' form='test' options={options} />
      </>
    );
    const form = getByRole('form') as HTMLFormElement;
    expect([...new FormData(form)]).toEqual([
      ['value', '0'],
      ['value', 'a']
    ]);
  });

  it('keeps native edits through inserts, moves and a change to the reset default', () => {
    const onChange = vi.fn();
    const tree = (values: string, defaultValue = 'b') => (
      <form aria-label='Test'>
        <SelectNative
          name='letter'
          defaultValue={defaultValue}
          options={Array.from(values, value => ({ value }))}
          onChange={onChange}
        />
      </form>
    );
    const { getByRole, rerender } = render(tree('abc'));
    const form = getByRole('form') as HTMLFormElement;
    const field = getByRole('combobox');
    const read = () => new FormData(form).get('letter');
    fireEvent.change(field, { target: { value: 'c' } });
    rerender(tree('dabc'));
    expect(read()).toBe('c');
    rerender(tree('acdb'));
    expect(read()).toBe('c');
    form.reset();
    expect(read()).toBe('b');
    rerender(tree('bcad'));
    expect(read()).toBe('b');
    fireEvent.change(field, { target: { value: 'd' } });
    rerender(tree('dbca', 'a'));
    expect(read()).toBe('d');
    form.reset();
    expect(read()).toBe('a');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('preserves the selected duplicate across inserts and resets to the first match', () => {
    const onChange = vi.fn();
    const duplicate = { value: 'b', label: 'Second Beta' };
    const tree = (rows: typeof options) => (
      <form aria-label='Test'>
        <SelectNative options={rows} defaultValue='b' onChange={onChange} />
      </form>
    );
    const { getByRole, rerender } = render(tree([...options, duplicate]));
    const field = getByRole('combobox') as HTMLSelectElement;
    const form = getByRole('form') as HTMLFormElement;
    fireEvent.change(field, { target: { selectedIndex: 3 } });
    expect(onChange).toHaveBeenCalledWith(duplicate, expect.anything());
    rerender(tree([{ value: 'd', label: 'Delta' }, ...options, duplicate]));
    expect(field.selectedIndex).toBe(4);
    form.reset();
    expect(field.selectedIndex).toBe(2);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('restores a native default and preserves a controlled selection on reset', () => {
    const ref = createRef<HTMLSelectElement>();
    const tree = (value: string) => (
      <form aria-label='Test'>
        <SelectNative
          aria-label='Default'
          ref={ref}
          name='month'
          options={options}
          defaultValue='b'
        />
        <SelectNative
          aria-label='Controlled'
          name='month'
          options={options}
          value={value}
          onChange={vi.fn()}
        />
      </form>
    );
    const { getByRole, rerender } = render(tree('a'));
    const form = getByRole('form') as HTMLFormElement;
    const field = getByRole('combobox', { name: 'Default' });
    expect(ref.current).toBe(field);
    fireEvent.change(field, { target: { value: 'a' } });
    rerender(tree('c'));
    expect(new FormData(form).getAll('month')).toEqual(['a', 'c']);
    form.reset();
    expect(new FormData(form).getAll('month')).toEqual(['b', 'c']);
  });
});
