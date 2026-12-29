import { act, fireEvent, render, within } from '@testing-library/react';

import { mountSelect, type SelectOption } from './dom';
import { Select } from './SelectStandalone';

const rates = [
  { value: 0, label: 'Off', disabled: true },
  { value: 1, label: 'Slow' },
  { value: 2, label: 'Fast', disabled: true },
  { value: 3, label: 'Full' },
  { value: 4 },
  { value: 5, label: 'Turbo', disabled: true }
] as const;
type Rate = SelectOption<number>;
type Props = {
  defaultValue?: number;
  options?: readonly Rate[];
  value?: number;
  disabled?: boolean;
  format?: boolean;
  block?: boolean;
};

function setup(
  renderer: 'React' | 'DOM',
  props: Props = {},
  role = 'combobox',
  parent: ParentNode = document.body
) {
  const form = parent.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  const ui = within(form);
  const changes = vi.fn<(option: Rate) => void>();
  const onChange = (option: Rate) => changes(option);
  const common = {
    role,
    'aria-label': 'Speed',
    name: 'speed',
    options: rates,
    onChange
  };
  const cancel = (event: { preventDefault(): void }) => event.preventDefault();
  function view({ block, format = true, ...next }: Props) {
    return (
      <Select
        {...common}
        {...next}
        {...(block && { onMouseDown: cancel, onKeyDown: cancel })}
        {...(format && {
          formatOption: (option: Rate) => (
            <strong data-index='0'>
              <span aria-hidden='true'>Rate {option.value}</span>
              {option.label ?? option.value}
            </strong>
          ),
          formatDisplay: (option: Rate) => (
            <code>{option.label ?? option.value}</code>
          )
        })}
      />
    );
  }
  function options({ block, format = true, ...next }: Props) {
    return {
      ...common,
      ...next,
      ...(block && { onMouseDown: cancel, onKeyDown: cancel }),
      ...(format && {
        formatOption(option: Rate) {
          const label = document.createElement('strong');
          label.dataset['index'] = '0';
          const icon = document.createElement('span');
          icon.setAttribute('aria-hidden', 'true');
          icon.textContent = 'Rate ' + option.value;
          label.append(icon, option.label ?? String(option.value));
          return label;
        },
        formatDisplay(option: Rate) {
          const display = document.createElement('code');
          display.textContent = option.label ?? String(option.value);
          return display;
        }
      })
    };
  }
  let update: (next: Props) => void;
  if (renderer === 'React') {
    const root = render(view(props), { container: form });
    update = next => root.rerender(view(next));
  } else {
    const control = mountSelect(form, options(props));
    update = next => control.update(options(next));
    onTestFinished(() => control.destroy());
  }
  const field = ui.getByRole(role);
  field.focus();
  return {
    form,
    read: () => new FormData(form).get('speed'),
    field,
    changes,
    key: (key: string) => fireEvent.keyDown(field, { key }),
    active: (name: string) =>
      expect(field).toHaveAttribute(
        'aria-activedescendant',
        ui.getByRole('option', { name }).id
      ),
    ui,
    update
  };
}

describe.each(['React', 'DOM'] as const)('%s custom options', renderer => {
  it('opens the button menu on Enter unless the trigger cancels the key', () => {
    const { field, key, read, update, changes, ui } = setup(
      renderer,
      { block: true },
      'button'
    );
    expect(key('Enter')).toBe(false);
    update({});
    expect(fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })).toBe(
      true
    );
    expect(fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 })).toBe(true);
    expect(ui.queryByRole('listbox')).toBeNull();
    expect(key('Enter')).toBe(false);
    expect(ui.getByRole('option', { name: 'Slow' })).toHaveFocus();
    expect(changes).not.toHaveBeenCalled();
    expect(read()).toBe('1');
  });

  it('moves focus into the first available row inside a shadow tree', () => {
    const host = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => host.remove());
    const tree = host.attachShadow({ mode: 'open' });
    const { key, update, ui } = setup(
      renderer,
      { options: [] },
      'button',
      tree
    );
    key(' ');
    expect(tree.activeElement).toBe(ui.getByRole('listbox'));
    update({ options: rates });
    expect(tree.activeElement).toBe(ui.getByRole('option', { name: 'Slow' }));
  });

  it.each(['button', 'combobox'])(
    'keeps late options unselected until the user accepts one in a %s',
    role => {
      const { field, read, key, update, changes, ui } = setup(
        renderer,
        { options: [] },
        role
      );
      key(' ');
      const list = ui.getByRole('listbox');
      expect(role === 'button' ? list : field).toHaveFocus();
      update({ options: rates });
      const first = ui.getByRole('option', { name: 'Slow' });
      const focus = role === 'button' ? first : field;
      expect(focus).toHaveFocus();
      expect(first).toHaveAttribute('data-active');
      expect(ui.queryByRole('option', { selected: true })).toBeNull();
      expect(read()).toBeNull();
      expect(changes).not.toHaveBeenCalled();
      fireEvent.keyDown(focus, { key: 'Enter' });
      expect(read()).toBe('1');
      expect(changes).toHaveBeenCalledExactlyOnceWith(rates[1]);
    }
  );

  it('uses the latest reset default when an unavailable list becomes usable', async () => {
    const { read, update, form, changes } = setup(renderer, {
      options: [rates[0]]
    });
    update({ options: rates, defaultValue: 3 });
    expect(read()).toBeNull();
    await act(async () => {
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(read()).toBe('3');
    expect(changes).not.toHaveBeenCalled();
  });

  it('uses the label for search and accessibility and the value for forms', async () => {
    const { field, key, active, read, form, ui, changes } = setup(renderer);
    expect(field.querySelector('code')).toHaveTextContent('Slow');
    expect(read()).toBe('1');
    key('Enter');
    active('Slow');
    key('ArrowDown');
    active('Full');
    key('ArrowUp');
    active('Slow');
    key('End');
    active('4');
    key('Home');
    active('Slow');
    key('f');
    active('Full');
    key('4');
    active('4');
    key('Enter');
    expect(field.querySelector('code')).toHaveTextContent('4');
    expect(changes).toHaveBeenLastCalledWith(rates[4]);
    expect(read()).toBe('4');
    await act(async () => {
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(field.querySelector('code')).toHaveTextContent('Slow');
    expect(read()).toBe('1');
    expect(ui.queryByRole('listbox')).toBeNull();
    expect(changes).toHaveBeenCalledOnce();
  });

  it('ignores a disabled nested target and commits the enclosing option of an enabled target', () => {
    const { field, key, active, read, ui, changes, update } = setup(renderer);
    key('Enter');
    const disabled = ui.getByText('Rate 2');
    expect(ui.getByRole('option', { name: 'Fast' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    fireEvent.mouseEnter(disabled);
    fireEvent.click(disabled);
    active('Slow');
    expect(read()).toBe('1');
    expect(changes).not.toHaveBeenCalled();
    const full = ui.getByText('Rate 3');
    fireEvent.mouseEnter(full);
    active('Full');
    fireEvent.click(full);
    expect(read()).toBe('3');
    expect(changes).toHaveBeenLastCalledWith(rates[3]);
    expect(field).toHaveFocus();
    update({ format: false });
    expect(field.querySelector('code')).toBeNull();
    expect(field).toHaveTextContent('Full');
    key('Enter');
    expect(ui.queryByText('Rate 3')).toBeNull();
  });

  it('keeps a controlled choice until accepted and recovers when the active option becomes disabled', () => {
    const { field, key, active, read, changes, update } = setup(renderer, {
      value: 3
    });
    key('Enter');
    active('Full');
    key('ArrowDown');
    active('4');
    update({
      value: 3,
      options: rates.map(option =>
        option.value === 4 ? { ...option, disabled: true } : option
      )
    });
    active('Full');
    key('Home');
    key('Enter');
    expect(changes).toHaveBeenLastCalledWith(rates[1]);
    expect(field).toHaveTextContent('Full');
    expect(read()).toBe('3');
    update({ value: 1 });
    expect(read()).toBe('1');
  });

  it.each(['button', 'combobox'])(
    'keeps focus on the fallback when a disabled %s option returns',
    role => {
      const { field, ui, key, update, read, changes } = setup(
        renderer,
        {},
        role
      );
      const slow = () => ui.getByRole('option', { name: 'Slow' });
      const press = (key: string) =>
        fireEvent.keyDown(document.activeElement ?? document.body, { key });
      key(' ');
      press('ArrowDown');
      expect(ui.getByRole('option', { name: 'Full' })).toHaveAttribute(
        'data-active'
      );
      update({
        options: rates.map(option =>
          option.value === 3 ? { ...option, disabled: true } : option
        )
      });
      expect(slow()).toHaveAttribute('data-active');
      update({ options: [...rates] });
      expect(slow()).toHaveAttribute('data-active');
      expect(role === 'button' ? slow() : field).toHaveFocus();
      press('Enter');
      expect(read()).toBe('1');
      expect(changes).not.toHaveBeenCalled();
    }
  );

  it('does not activate or submit an option in an entirely disabled list', () => {
    const { field, key, read, changes } = setup(renderer, {
      options: rates.map(option => ({ ...option, disabled: true }))
    });
    expect(read()).toBeNull();
    key('Enter');
    key('End');
    key('f');
    expect(field).not.toHaveAttribute('aria-activedescendant');
    key('Enter');
    expect(changes).not.toHaveBeenCalled();
    expect(read()).toBeNull();
  });

  it('reads label and disabled edits from an option reused in a new list', () => {
    const draft = { value: 2, label: 'Ready', disabled: false };
    const next = () => ({ format: false, options: [rates[1], draft] });
    const { ui, key, update, changes } = setup(renderer, next());
    key('Enter');
    const row = ui.getByRole('option', { name: 'Ready' });
    draft.label = 'Blocked';
    draft.disabled = true;
    update(next());
    expect(ui.getByRole('option', { name: 'Blocked' })).toBe(row);
    expect(row).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(row);
    expect(changes).not.toHaveBeenCalled();
    draft.disabled = false;
    update(next());
    expect(row).not.toHaveAttribute('aria-disabled');
    fireEvent.click(row);
    expect(changes).toHaveBeenLastCalledWith(draft);
  });

  it('keeps units and availability in a formatted option name', () => {
    const options = [
      { value: 150, label: 'Draft (150 dpi)' },
      { value: 600, label: 'Fine (600 dpi) unavailable', disabled: true }
    ];
    const { ui, key } = setup(renderer, { options });
    key('Enter');
    for (const { label } of options) {
      const row = ui.getByRole('option', { name: label });
      expect(row).toHaveTextContent(label);
      expect(row.querySelector('[aria-hidden]')).toBeInTheDocument();
    }
  });

  it('allows the consumer to cancel keyboard and pointer opening', () => {
    const { field, key, ui, update } = setup(renderer, { block: true });
    key('Enter');
    expect(ui.queryByRole('listbox')).toBeNull();
    fireEvent.mouseDown(field);
    expect(ui.queryByRole('listbox')).toBeNull();
    update({});
    fireEvent.mouseDown(field);
    expect(ui.getByRole('listbox')).toBeInTheDocument();
  });
});

it.each(['React', 'DOM'] as const)(
  'uses a non-submit button and checks the disabled fieldset during %s events',
  renderer => {
    const form = document.body.appendChild(document.createElement('form'));
    onTestFinished(() => form.remove());
    const group = form.appendChild(document.createElement('fieldset'));
    const props = {
      as: 'button',
      'aria-label': 'Speed',
      options: rates,
      name: 'speed'
    } as const;
    if (renderer === 'React')
      render(<Select {...props} />, { container: group });
    else {
      const control = mountSelect(group, props);
      onTestFinished(() => control.destroy());
    }
    const ui = within(form);
    const field = ui.getByRole('button');
    expect(field).toHaveAttribute('type', 'button');
    const submit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', submit);
    group.disabled = true;
    fireEvent.keyDown(field, { key: 'f' });
    fireEvent.mouseDown(field);
    expect(ui.queryByRole('listbox')).toBeNull();
    expect(new FormData(form).get('speed')).toBeNull();
    group.disabled = false;
    expect(new FormData(form).get('speed')).toBe('1');
    fireEvent.click(field);
    expect(ui.getByRole('listbox')).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  }
);

it('updates an open DOM list when the caller edits the same option object', () => {
  const host = document.body.appendChild(document.createElement('div'));
  onTestFinished(() => host.remove());
  const draft = { value: 1, label: 'Draft', disabled: false };
  const props = {
    options: [draft, { value: 2, label: 'Final' }],
    open: true,
    role: 'combobox'
  };
  const control = mountSelect(host, props);
  const ui = within(host);
  const row = ui.getByRole('option', { name: 'Draft' });
  draft.label = 'Review';
  draft.disabled = true;
  control.update(props);
  expect(ui.getByRole('option', { name: 'Review' })).toBe(row);
  expect(row).toHaveAttribute('aria-disabled', 'true');
  expect(row).not.toHaveAttribute('data-active');
  draft.disabled = false;
  control.update(props);
  expect(row).not.toHaveAttribute('aria-disabled');
  control.destroy();
});
