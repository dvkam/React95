import { act, fireEvent, render, within } from '@testing-library/react';

import { Checkbox } from '../Checkbox/Checkbox';
import { mountCheckbox } from '../Checkbox/dom';
import { ColorInput } from '../ColorInput/ColorInput';
import { mountColorInput } from '../ColorInput/dom';
import { mountSelect } from '../Select/dom';
import { Select } from '../Select/SelectStandalone';
import { mountSlider } from '../Slider/dom';
import { Slider } from '../Slider/Slider';

function mountFields(host: HTMLElement, renderer: 'React' | 'DOM') {
  const change = vi.fn();
  const channel = {
    name: 'channel',
    options: [
      { label: 'Alpha', value: 'a' },
      { label: 'Beta', value: 'b' }
    ],
    onChange: change
  };
  const publish = { name: 'publish', defaultChecked: true, onChange: change };
  const ink = { name: 'ink', defaultValue: '#abcdef', onChange: change };
  const level = { name: 'level', defaultValue: 15, onChange: change };
  if (renderer === 'React') {
    render(
      <>
        <Select {...channel} aria-label='Channel' />
        <Checkbox {...publish} />
        <ColorInput {...ink} />
        <Slider {...level} />
      </>,
      { container: host }
    );
  } else {
    const field = () => host.appendChild(document.createElement('div'));
    const controls = [
      mountSelect(field(), { ...channel, ariaLabel: 'Channel' }),
      mountCheckbox(field(), publish),
      mountColorInput(field(), ink),
      mountSlider(field(), level)
    ];
    onTestFinished(() => controls.forEach(control => control.destroy()));
  }
  return change;
}

describe.each(['React', 'DOM'] as const)('%s form reset', renderer => {
  it.each(['detached host', 'fragment with a form', 'shadow tree'])(
    'keeps values and previews together after inserting a %s',
    async location => {
      const parent = document.createElement('div');
      onTestFinished(() => parent.remove());
      const form = document.createElement('form');
      const host = document.createElement('div');
      const fragment = document.createDocumentFragment();
      if (location === 'shadow tree') {
        parent.attachShadow({ mode: 'open' }).append(form);
        form.append(host);
      } else if (location === 'fragment with a form') {
        fragment.append(form);
        form.append(host);
      } else parent.append(form);
      const change = mountFields(host, renderer);
      document.body.append(parent);
      if (location === 'fragment with a form') parent.append(fragment);
      if (location === 'detached host') form.append(host);
      const fields = within(host);
      const channel = fields.getByRole('button', { name: 'Channel' });
      const range = fields.getByRole('slider');
      const color = host.querySelector('input[type=color]');
      if (!color) throw new Error('Missing color field');
      const preview = host.querySelector('.kit95-color-input__preview');
      const checkmark = () => host.querySelector('.kit95-checkbox__checkmark');
      fireEvent.keyDown(channel, { key: 'b' });
      fireEvent.click(fields.getByRole('checkbox'));
      fireEvent.input(color, { target: { value: '#123456' } });
      fireEvent.change(color);
      fireEvent.keyDown(range, { key: 'End' });
      change.mockClear();
      const reset = () =>
        act(async () => {
          form.reset();
          await new Promise(resolve => setTimeout(resolve, 0));
        });
      form.addEventListener('reset', e => e.preventDefault(), { once: true });
      await reset();
      expect(channel).toHaveTextContent('Beta');
      expect(checkmark()).toBeNull();
      expect(preview).toHaveStyle({ background: '#123456' });
      expect(range).toHaveAttribute('aria-valuenow', '100');
      expect([...new FormData(form).values()]).toEqual(['b', '#123456', '100']);
      await reset();
      expect(channel).toHaveTextContent('Alpha');
      expect(checkmark()).not.toBeNull();
      expect(preview).toHaveStyle({ background: '#abcdef' });
      expect(range).toHaveAttribute('aria-valuenow', '15');
      expect([...new FormData(form).values()]).toEqual([
        'a',
        'on',
        '#abcdef',
        '15'
      ]);
      expect(change).not.toHaveBeenCalled();
    }
  );
});
