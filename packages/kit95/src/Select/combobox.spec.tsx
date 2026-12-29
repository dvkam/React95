import { fireEvent, render, within } from '@testing-library/react';

import { mountSelect } from './dom';
import { Select } from './SelectStandalone';

const month = {
  role: 'combobox',
  'aria-label': 'Month',
  name: 'date',
  options: [
    { value: '3', label: 'March' },
    { value: '4', label: 'April' },
    { value: '5', label: 'May' }
  ]
};

function fixture(mode: 'React' | 'DOM') {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  if (mode === 'React') render(<Select {...month} />, { container: form });
  else {
    const view = mountSelect(form, month);
    onTestFinished(() => view.destroy());
  }
  const ui = within(form);
  const trigger = ui.getByRole('combobox', { name: 'Month' });
  trigger.focus();
  function key(key: string, shiftKey = false) {
    return fireEvent.keyDown(trigger, { key, shiftKey });
  }
  function active(name: string) {
    const menu = ui.getByRole('listbox', { name: 'Month' });
    const option = ui.getByRole('option', { name });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(menu.id).toBeTruthy();
    expect(trigger).toHaveAttribute('aria-controls', menu.id);
    expect(option.id).toBeTruthy();
    expect(trigger).toHaveAttribute('aria-activedescendant', option.id);
    expect(option).toHaveAttribute('data-active');
    expect(menu.tabIndex).toBeLessThan(0);
    expect(option.tabIndex).toBeLessThan(0);
  }
  function closed(name: string) {
    expect(trigger).toHaveAccessibleName('Month');
    expect(trigger).toHaveTextContent(name);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).not.toHaveAttribute('aria-activedescendant');
    expect(trigger).not.toHaveAttribute('aria-controls');
    expect(ui.queryByRole('listbox')).toBeNull();
  }
  return { active, closed, form, key, trigger, ui };
}
describe.each(['React', 'DOM'] as const)('%s combobox', mode => {
  it('keeps focus on the trigger and exposes the active option until commit or dismissal', () => {
    const { active, closed, form, key } = fixture(mode);
    closed('March');
    key('Enter');
    active('March');
    key('ArrowDown');
    active('April');
    key('Escape');
    closed('March');
    key(' ');
    key('End');
    active('May');
    key('Home');
    active('March');
    key('a');
    active('April');
    key('Enter');
    closed('April');
    expect(new FormData(form).get('date')).toBe('4');
  });
  it('previews typed matches before accepting Tab and leaves focus movement to the browser', () => {
    const { active, closed, form, key } = fixture(mode);
    key('a');
    active('April');
    expect(new FormData(form).get('date')).toBe('3');
    expect(key('Tab')).toBe(true);
    closed('April');
    key('End');
    active('May');
    expect(key('Tab', true)).toBe(true);
    closed('May');
  });
  it('opens on an assistive click and accepts a pointer selection', () => {
    const { active, closed, trigger, ui } = fixture(mode);
    fireEvent.click(trigger);
    active('March');
    const option = ui.getByRole('option', { name: 'May' });
    fireEvent.mouseEnter(option);
    active('May');
    fireEvent.click(option);
    expect(trigger).toHaveFocus();
    closed('May');
  });
});

it('scopes option references to each list and removes the active reference when emptied', () => {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  const props = { ...month, open: true, onOpen: vi.fn() };
  const dom = mountSelect(form, props);
  onTestFinished(() => dom.destroy());
  const host = form.appendChild(document.createElement('div'));
  const react = render(<Select {...props} />, { container: host });
  const fields = within(form).getAllByRole('combobox');
  const ids = fields.map(node => node.getAttribute('aria-activedescendant'));
  expect(new Set(ids).size).toBe(2);
  for (const field of fields) {
    const list = document.getElementById(
      field.getAttribute('aria-controls') ?? ''
    );
    expect(list).toContainElement(
      document.getElementById(field.getAttribute('aria-activedescendant') ?? '')
    );
  }
  dom.update({ ...props, options: [] });
  react.rerender(<Select {...props} options={[]} />);
  for (const field of fields)
    expect(field).not.toHaveAttribute('aria-activedescendant');
});

it.each([
  ['click', 'onClick'],
  ['click', 'onFocus'],
  ['mouseDown', 'onFocus']
] as const)(
  'stops handling %s if %s unmounts the trigger',
  (action, callback) => {
    const onOpen = vi.fn();
    const props = { ...month, onOpen, [callback]: () => view.unmount() };
    const view = render(<Select {...props} />);
    const trigger = view.getByRole('combobox');
    fireEvent[action](trigger);
    expect(trigger.isConnected).toBe(false);
    expect(onOpen).not.toHaveBeenCalled();
  }
);
