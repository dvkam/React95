import { act, fireEvent, render, within } from '@testing-library/react';
import { useState } from 'react';

import { mountSelect } from './dom';
import { Select } from './SelectStandalone';

const options = [
  { label: 'Alpha', value: 'a' },
  { label: 'Beta', value: 'b' },
  { label: 'Gamma', value: 'c' }
];

function setup(
  renderer: 'React' | 'DOM',
  role: 'button' | 'combobox',
  controlled = true
) {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  const host = form.appendChild(document.createElement('div'));
  const outside = form.appendChild(document.createElement('input'));
  const close = vi.fn();
  const onChange = vi.fn();
  let accept = false;
  function props(open: boolean, update: (open: boolean) => void) {
    return {
      role,
      options,
      name: 'channel',
      onChange,
      ...(controlled && { open }),
      onOpen() {
        update(true);
      },
      onClose() {
        close();
        if (accept) update(false);
      }
    };
  }
  if (renderer === 'React') {
    function Picker() {
      const [open, setOpen] = useState(false);
      return <Select {...props(open, setOpen)} />;
    }
    render(<Picker />, { container: host });
  } else {
    function update(open: boolean) {
      control.update(props(open, update));
    }
    const control = mountSelect(host, props(false, update));
    onTestFinished(() => control.destroy());
  }
  const ui = within(host);
  const trigger = ui.getByRole(role);
  const key = (key: string) =>
    fireEvent.keyDown(document.activeElement ?? trigger, { key });
  trigger.focus();
  key(' ');
  key('ArrowDown');
  expect(ui.getByRole('option', { name: 'Beta' })).toHaveAttribute(
    'data-active'
  );
  return {
    form,
    trigger,
    outside,
    close,
    onChange,
    ui,
    key,
    allowClose: () => {
      accept = true;
    }
  };
}

describe.each(['React', 'DOM'] as const)('%s Select menu', renderer => {
  it.each(['button', 'combobox'] as const)(
    'keeps the active option and keyboard focus while the parent keeps the %s open',
    role => {
      const { ui, trigger, form, key, close, onChange, allowClose } = setup(
        renderer,
        role
      );
      const beta = ui.getByRole('option', { name: 'Beta' });
      key('Enter');
      expect(role === 'button' ? beta : trigger).toHaveFocus();
      expect(beta).toHaveAttribute('data-active');
      key('Enter');
      expect(close).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenCalledOnce();
      expect(new FormData(form).get('channel')).toBe('b');
      allowClose();
      key('Escape');
      expect(ui.queryByRole('listbox')).toBeNull();
      expect(trigger).toHaveFocus();
    }
  );

  it.each(['button', 'combobox'] as const)(
    'accepts a direct option click without a preceding pointer move in a %s',
    role => {
      const { ui, trigger, form, key, onChange } = setup(renderer, role);
      const gamma = ui.getByRole('option', { name: 'Gamma' });
      fireEvent.click(gamma);
      expect(gamma).toHaveAttribute('data-active');
      expect(role === 'button' ? gamma : trigger).toHaveFocus();
      key('Enter');
      expect(new FormData(form).get('channel')).toBe('c');
      expect(onChange).toHaveBeenCalledOnce();
    }
  );

  it.each(['Tab', 'outside click', 'focus move'])(
    'asks to close a controlled combobox only once on %s',
    action => {
      const { key, outside, trigger, close } = setup(renderer, 'combobox');
      if (action === 'Tab') key('Tab');
      if (action === 'outside click') fireEvent.mouseDown(outside);
      act(() => outside.focus());
      expect(close).toHaveBeenCalledOnce();
      expect(outside).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }
  );

  it('closes an uncontrolled menu when focus moves outside it', () => {
    const { outside, ui, close } = setup(renderer, 'button', false);
    act(() => outside.focus());
    expect(ui.queryByRole('listbox')).toBeNull();
    expect(outside).toHaveFocus();
    expect(close).toHaveBeenCalledOnce();
  });

  async function resetMenu(controlled: boolean) {
    const picker = setup(renderer, 'button', controlled);
    await act(async () => {
      picker.form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(picker.close).not.toHaveBeenCalled();
    expect(picker.onChange).not.toHaveBeenCalled();
    return picker;
  }

  it('moves focus to the restored choice if the parent keeps the list open', async () => {
    const { ui, form, key } = await resetMenu(true);
    const alpha = ui.getByRole('option', { name: 'Alpha' });
    expect(alpha).toHaveAttribute('data-active');
    expect(alpha).toHaveFocus();
    key('Enter');
    expect(new FormData(form).get('channel')).toBe('a');
  });

  it('closes the uncontrolled list silently on reset', async () => {
    const { trigger, ui } = await resetMenu(false);
    expect(trigger).toHaveFocus();
    expect(ui.queryByRole('listbox')).toBeNull();
  });
});
