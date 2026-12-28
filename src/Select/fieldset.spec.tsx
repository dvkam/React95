import { fireEvent, render, waitFor, within } from '@testing-library/react';

import { mountSelect } from './dom';
import { Select } from './SelectStandalone';

function setup(renderer: 'React' | 'DOM', mode?: 'detached' | 'readOnly') {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  const group = form.appendChild(document.createElement('fieldset'));
  group.disabled = true;
  const legend = group.appendChild(document.createElement('legend'));
  const host = document.createElement('span');
  if (mode !== 'detached') legend.append(host);
  const props = {
    name: 'paper',
    readOnly: mode === 'readOnly',
    role: 'combobox',
    tabIndex: 0,
    onChange: vi.fn(),
    onMouseDown: vi.fn(),
    onClick: vi.fn(),
    options: [
      { label: 'Letter', value: 'letter' },
      { label: 'Legal', value: 'legal' }
    ]
  };
  if (renderer === 'React') render(<Select {...props} />, { container: host });
  else {
    const control = mountSelect(host, props);
    onTestFinished(() => control.destroy());
  }
  if (mode === 'detached') group.append(host);
  const ui = within(form);
  const trigger = ui.getByRole('combobox');
  const key = (key: string) => fireEvent.keyDown(trigger, { key });
  const read = () => new FormData(form).get('paper');
  return { trigger, group, read, key, change: props.onChange, ui, props };
}

describe.each(['React', 'DOM'] as const)(
  '%s Select in a fieldset',
  renderer => {
    it('dismisses the menu when another legend becomes first and allows selection when it leaves', async () => {
      const { trigger, group, key, read, change, ui } = setup(renderer);
      expect(trigger.tabIndex).toBe(0);
      key('Enter');
      key('ArrowDown');
      expect(ui.getByRole('listbox')).toBeInTheDocument();
      const earlier = document.createElement('legend');
      group.prepend(earlier);
      await waitFor(() =>
        expect(trigger).toHaveAttribute('aria-disabled', 'true')
      );
      expect(trigger.tabIndex).toBe(-1);
      trigger.focus();
      expect(trigger).not.toHaveFocus();
      expect(ui.queryByRole('listbox')).toBeNull();
      expect(read()).toBeNull();
      expect(change).not.toHaveBeenCalled();
      earlier.remove();
      await waitFor(() =>
        expect(trigger).toHaveAttribute('aria-disabled', 'false')
      );
      expect(trigger.tabIndex).toBe(0);
      expect(read()).toBe('letter');
      key('Enter');
      key('ArrowDown');
      key('Enter');
      expect(read()).toBe('legal');
      expect(change).toHaveBeenCalledOnce();
    });

    it('honors an explicit tabIndex on a read-only trigger until its fieldset disables it', async () => {
      const { trigger, group, key, read, props, ui } = setup(
        renderer,
        'readOnly'
      );
      expect(trigger.tabIndex).toBe(0);
      trigger.focus();
      expect(trigger).toHaveFocus();
      key('Enter');
      fireEvent.mouseDown(trigger);
      fireEvent.click(trigger, { detail: 1 });
      expect(props.onClick).toHaveBeenCalledOnce();
      expect(ui.queryByRole('listbox')).toBeNull();
      expect(read()).toBe('letter');
      group.prepend(document.createElement('legend'));
      await waitFor(() => expect(trigger.tabIndex).toBe(-1));
      expect(read()).toBeNull();
    });

    it('follows a disabled fieldset when the host joins it during mount', async () => {
      const { trigger, group, key, read, props } = setup(renderer, 'detached');
      await waitFor(() =>
        expect(trigger).toHaveAttribute('aria-disabled', 'true')
      );
      expect(trigger.tabIndex).toBe(-1);
      expect(read()).toBeNull();
      fireEvent.mouseDown(trigger);
      fireEvent.click(trigger, { detail: 1 });
      expect(props.onMouseDown).not.toHaveBeenCalled();
      expect(props.onClick).not.toHaveBeenCalled();
      group.disabled = false;
      await waitFor(() => expect(trigger.tabIndex).toBe(0));
      fireEvent.mouseDown(trigger);
      fireEvent.click(trigger, { detail: 1 });
      expect(props.onMouseDown).toHaveBeenCalledOnce();
      expect(props.onClick).toHaveBeenCalledOnce();
      key('ArrowDown');
      key('Enter');
      expect(read()).toBe('legal');
    });
  }
);
