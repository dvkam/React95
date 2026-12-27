import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { createRef } from 'react';

import { NumberInput } from '../NumberInput/NumberInput';
import { Select, type SelectRef } from './SelectStandalone';

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Charlie' }
];

// jsdom does not dispatch the browser's formdata event.
function readForm(form: HTMLFormElement) {
  const formData = new FormData(form);
  form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
  return [...formData];
}

describe('Select form resets', () => {
  it('updates immediate FormData entries in place alongside NumberInput and other fields', () => {
    const ref = createRef<SelectRef>();
    const onChange = vi.fn();
    const { getByRole } = render(
      <form aria-label='Test'>
        <input name='same' defaultValue='before' />
        <Select
          name='same'
          aria-label='One'
          options={options}
          defaultValue='b'
          onChange={onChange}
          ref={ref}
        />
        <input name='sku' defaultValue='middle' />
        <NumberInput name='same' defaultValue={4} />
        <Select
          name='same'
          aria-label='Two'
          options={options}
          defaultValue='c'
          onChange={onChange}
        />
        <Select name='same' aria-label='Disabled' options={options} disabled />
        <input name='same' defaultValue='after' />
      </form>
    );
    const form = getByRole('form') as HTMLFormElement;
    const before = readForm(form);
    fireEvent.keyDown(getByRole('button', { name: 'One' }), { key: 'a' });
    fireEvent.keyDown(getByRole('button', { name: 'Two' }), { key: 'b' });
    expect(new FormData(form).getAll('same')).toEqual([
      'before',
      'a',
      '4',
      'b',
      'after'
    ]);
    act(() => {
      form.reset();
      expect(readForm(form)).toEqual(before);
      expect(ref.current?.value).toBe('b');
    });
    expect(getByRole('button', { name: 'One' })).toHaveTextContent('Beta');
    expect(getByRole('button', { name: 'Two' })).toHaveTextContent('Charlie');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('leaves values alone during reset dispatch and after cancellation', async () => {
    const { getByRole } = render(
      <form aria-label='Test'>
        <Select name='pick' options={options} defaultValue='b' />
      </form>
    );
    const form = getByRole('form') as HTMLFormElement;
    const trigger = getByRole('button');
    fireEvent.keyDown(trigger, { key: 'c' });
    const edited = readForm(form);
    form.addEventListener(
      'reset',
      event => {
        expect(readForm(form)).toEqual(edited);
        event.preventDefault();
      },
      { once: true }
    );
    await act(async () => {
      form.reset();
      expect(readForm(form)).toEqual(edited);
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(trigger).toHaveTextContent('Charlie');
  });

  it('keeps an accepted reset when the next reset is canceled before the timer', () => {
    const { getByRole } = render(
      <form aria-label='Test'>
        <Select name='pick' options={options} defaultValue='b' />
      </form>
    );
    const form = getByRole('form') as HTMLFormElement;
    const trigger = getByRole('button');
    fireEvent.keyDown(trigger, { key: 'a' });
    act(() => {
      form.reset();
      form.addEventListener('reset', event => event.preventDefault(), {
        once: true
      });
      form.reset();
      expect(readForm(form)).toEqual([['pick', 'b']]);
    });
    expect(trigger).toHaveTextContent('Beta');
  });

  it('uses the current external form and latest default before submit', () => {
    const tree = (form: string, defaultValue: string) => (
      <>
        <form id='first' aria-label='First' />
        <form id='next' aria-label='Next' />
        <Select
          form={form}
          name='choice'
          defaultValue={defaultValue}
          options={options}
        />
        <Select form={form} name='fixed' value='c' options={options} readOnly />
      </>
    );
    const { getByRole, rerender } = render(tree('first', 'a'));
    const form = getByRole('form', { name: 'Next' }) as HTMLFormElement;
    fireEvent.keyDown(getByRole('button', { name: 'Alpha' }), { key: 'c' });
    rerender(tree('next', 'b'));
    act(() => {
      form.reset();
      fireEvent.submit(form);
      expect([...new FormData(form)]).toEqual([
        ['choice', 'b'],
        ['fixed', 'c']
      ]);
    });
  });

  it('restores the displayed value without an explicit form read', async () => {
    const { getByRole } = render(
      <form aria-label='Test'>
        <Select name='pick' options={options} defaultValue='b' />
      </form>
    );
    const trigger = getByRole('button');
    fireEvent.keyDown(trigger, { key: 'a' });
    expect(trigger).toHaveTextContent('Alpha');
    (getByRole('form') as HTMLFormElement).reset();
    await waitFor(() => expect(trigger).toHaveTextContent('Beta'));
  });

  it('preserves a selection made before the reset timer runs', async () => {
    const onChange = vi.fn();
    const { getByRole } = render(
      <form aria-label='Test'>
        <Select
          name='pick'
          options={options}
          defaultValue='b'
          onChange={onChange}
        />
      </form>
    );
    const trigger = getByRole('button');
    fireEvent.keyDown(trigger, { key: 'a' });
    const form = getByRole('form') as HTMLFormElement;
    form.reset();
    fireEvent.keyDown(trigger, { key: 'a' });
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(new FormData(form).get('pick')).toBe('a');
    expect(trigger).toHaveTextContent('Alpha');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
