import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { createRef } from 'react';

import { injectStyle } from '../../test/injectStyle';
import { ColorInput } from '../ColorInput/ColorInput';
import { Radio } from '../Radio/Radio';
import { TextInput } from '../TextInput/TextInput';

import colorCss from '../ColorInput/ColorInput.css?raw';
import radioCss from '../Radio/Radio.css?raw';
import textCss from '../TextInput/TextInput.css?raw';

beforeAll(() => injectStyle([colorCss, radioCss, textCss].join('\n')));

describe('standalone form controls', () => {
  it('submits native values, including boolean radio values, and resets the group', () => {
    const notes = createRef<HTMLTextAreaElement>();
    const color = createRef<HTMLInputElement>();
    const choice = createRef<HTMLInputElement>();
    const { getByLabelText, getByRole } = render(
      <form aria-label='Settings'>
        <TextInput name='title' defaultValue='Design' aria-label='Title' />
        <TextInput
          name='notes'
          aria-label='Notes'
          multiline
          rows={2}
          ref={notes}
          defaultValue='Draft'
        />
        <Radio name='enabled' value={true} label={0} defaultChecked />
        <Radio name='enabled' value={false} label='Off' ref={choice} />
        <ColorInput
          aria-label='Accent'
          name='accent'
          defaultValue='#123456'
          ref={color}
        />
      </form>
    );
    const form = getByRole('form') as HTMLFormElement;
    const values = () => Object.fromEntries(new FormData(form));
    expect(notes.current).toBeInstanceOf(HTMLTextAreaElement);
    expect(notes.current).toHaveAttribute('rows', '2');
    expect(notes.current).toHaveStyle({ resize: 'none' });
    expect(choice.current).toBe(getByLabelText('Off'));
    expect(choice.current?.parentElement).toHaveStyle({
      display: 'inline-flex'
    });
    expect(color.current).toHaveStyle({ position: 'absolute' });
    expect(getByLabelText('0')).toBeChecked();
    const before = values();
    fireEvent.change(getByLabelText('Title'), {
      target: { value: 'Finished' }
    });
    fireEvent.change(getByLabelText('Notes'), { target: { value: 'Clean' } });
    fireEvent.click(getByLabelText('Off'));
    fireEvent.change(getByLabelText('Accent'), {
      target: { value: '#aabbcc' }
    });
    expect(values()).toEqual({
      title: 'Finished',
      notes: 'Clean',
      enabled: 'false',
      accent: '#aabbcc'
    });
    expect(getByLabelText('0')).not.toBeChecked();
    form.reset();
    expect(before).toEqual({
      title: 'Design',
      notes: 'Draft',
      enabled: 'true',
      accent: '#123456'
    });
    expect(values()).toEqual(before);
    expect(getByLabelText('0')).toBeChecked();
  });

  it('updates the color preview only after an accepted reset on the current form', async () => {
    const onChange = vi.fn();
    const { getByRole, getByLabelText } = render(
      <>
        <form aria-label='First' id='first' />
        <form aria-label='Second' id='second' />
        <ColorInput
          form='first'
          name='accent'
          aria-label='Accent'
          defaultValue='#112233'
          onChange={onChange}
        />
      </>
    );
    const input = getByLabelText('Accent');
    const preview = getByRole('presentation');
    const form = getByRole('form', { name: 'Second' }) as HTMLFormElement;
    input.setAttribute('form', 'second');
    fireEvent.change(input, { target: { value: '#445566' } });
    expect(preview).toHaveStyle({ backgroundColor: '#445566' });
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    await act(async () => {
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(input).toHaveValue('#445566');
    expect(preview).toHaveStyle({ backgroundColor: '#445566' });
    form.reset();
    expect(new FormData(form).get('accent')).toBe('#112233');
    expect(input).toHaveValue('#112233');
    await waitFor(() =>
      expect(preview).toHaveStyle({ backgroundColor: '#112233' })
    );
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('keeps the controlled color on change and releases callback refs on unmount', () => {
    const onChange = vi.fn();
    const cleanup = vi.fn();
    const ref = vi.fn(() => cleanup);
    const { getByRole, getByLabelText, rerender, unmount } = render(
      <ColorInput
        aria-label='Accent'
        value='#ff1122'
        variant='flat'
        onChange={onChange}
        ref={ref}
      />
    );
    const field = getByLabelText('Accent');
    expect(ref).toHaveBeenCalledWith(field);
    fireEvent.change(field, { target: { value: '#000000' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field).toHaveValue('#ff1122');
    expect(getByRole('presentation')).toHaveStyle({
      backgroundColor: '#ff1122'
    });
    rerender(<ColorInput aria-label='Accent' value='#1122ff' ref={ref} />);
    expect(field).toHaveValue('#1122ff');
    expect(getByRole('presentation')).toHaveStyle({
      backgroundColor: '#1122ff'
    });
    expect(cleanup).not.toHaveBeenCalled();
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('omits disabled controls from submission and keeps styling props off the fields', () => {
    const onChange = vi.fn();
    const { getByRole, container } = render(
      <form aria-label='Example'>
        <TextInput
          multiline
          disabled
          fullWidth
          shadow={false}
          name='notes'
          onChange={onChange}
        />
        <ColorInput name='color' variant='flat' disabled onChange={onChange} />
        <Radio
          disabled
          defaultChecked
          name='choice'
          value='yes'
          onChange={onChange}
        />
      </form>
    );
    const form = getByRole('form') as HTMLFormElement;
    expect(Array.from(new FormData(form))).toEqual([]);
    expect(container.querySelectorAll(':disabled')).toHaveLength(3);
    expect(
      container.querySelector('[variant],[multiline],[shadow],[fullwidth]')
    ).toBeNull();
    expect(container.querySelector('.kit95-separator')).toBeNull();
    fireEvent.click(getByRole('radio'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
