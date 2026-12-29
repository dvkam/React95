import { act, fireEvent, render, within } from '@testing-library/react';

import { Checkbox } from '../Checkbox/Checkbox';
import { mountCheckbox } from '../Checkbox/dom';
import { renderCheckbox, renderRadio } from '../fields/server';
import { mountRadio } from '../Radio/dom';
import { Radio } from '../Radio/Radio';

type Mode = 'React' | 'DOM';
type Kind = 'checkbox' | 'radio';
type Settings = {
  checked?: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  readOnly?: boolean;
  legend?: boolean;
};

function setup(renderer: Mode, kind: Kind, settings: Settings = {}) {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  const group = form.appendChild(document.createElement('fieldset'));
  const host = group.appendChild(
    document.createElement(settings.legend ? 'legend' : 'div')
  );
  const target = host.appendChild(document.createElement('div'));
  const seen: string[] = [];
  let veto = false;
  function click(event: { preventDefault: () => void }) {
    seen.push('click');
    if (veto) event.preventDefault();
  }
  function listen(type: string, checked: boolean) {
    seen.push(type + ' ' + String(checked));
  }
  const { legend: _legend, ...options } = settings;
  const props = {
    name: 'print',
    value: 'color',
    label: 'Color',
    onClick: click,
    ...options
  };
  if (renderer === 'React') {
    const Choice = kind === 'radio' ? Radio : Checkbox;
    render(
      <Choice
        {...props}
        onInput={event => listen('input', event.currentTarget.checked)}
        onChange={event => listen('change', event.currentTarget.checked)}
      />,
      { container: target }
    );
  } else {
    const mount = kind === 'checkbox' ? mountCheckbox : mountRadio;
    const control = mount(target, {
      ...props,
      onInput(checked, event) {
        listen(event.type, checked);
      },
      onChange(checked, event) {
        listen(event.type, checked);
      }
    });
    onTestFinished(() => control.destroy());
  }
  const field = within(target).getByRole<HTMLInputElement>(kind, {
    name: 'Color'
  });
  return {
    field,
    form,
    group,
    seen,
    cancel: (next: boolean) => {
      veto = next;
    },
    read: () => new FormData(form).get('print')
  };
}

describe.each([
  ['React', 'checkbox'],
  ['React', 'radio'],
  ['DOM', 'checkbox'],
  ['DOM', 'radio']
] as const)('%s %s events', (renderer, kind) => {
  const accepted =
    renderer === 'React'
      ? ['click', 'change true', 'input true']
      : ['click', 'input true', 'change true'];

  it('ignores a canceled click and accepts the next activation once', async () => {
    const { field, form, cancel, read, seen } = setup(renderer, kind);
    cancel(true);
    fireEvent.click(field);
    expect(seen).toEqual(['click']);
    expect(read()).toBeNull();
    expect(field).not.toBeChecked();
    cancel(false);
    fireEvent.click(field);
    expect(seen).toEqual(['click', ...accepted]);
    expect(read()).toBe('color');
    await act(async () => {
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    expect(read()).toBeNull();
    expect(seen).toEqual(['click', ...accepted]);
    fireEvent.click(field);
    expect(read()).toBe('color');
    expect(seen).toEqual(['click', ...accepted, ...accepted]);
  });

  it('ignores clicks and input events inside a disabled fieldset, except in its first legend', () => {
    const blocked = setup(renderer, kind);
    const allowed = setup(renderer, kind, { legend: true });
    blocked.group.disabled = allowed.group.disabled = true;
    fireEvent.click(blocked.field);
    fireEvent.input(blocked.field);
    expect(blocked.seen).toEqual([]);
    expect(blocked.field).not.toBeChecked();
    fireEvent.click(allowed.field);
    expect(allowed.seen).toEqual(accepted);
    expect(allowed.read()).toBe('color');
    blocked.group.disabled = false;
    fireEvent.click(blocked.field);
    expect(blocked.seen).toEqual(accepted);
    expect(blocked.read()).toBe('color');
  });

  it('leaves disabled and read-only choices unchanged', () => {
    const blocked = setup(renderer, kind, { disabled: true });
    const locked = setup(renderer, kind, { readOnly: true });
    for (const { field } of [blocked, locked]) {
      fireEvent.click(field);
      fireEvent.input(field);
      expect(field).not.toBeChecked();
    }
    expect(blocked.seen).toEqual([]);
    expect(locked.seen).toEqual(['click']);
  });

  it('reports an edit immediately after a scripted reset', () => {
    const { field, form, read, seen } = setup(renderer, kind);
    fireEvent.click(field);
    form.reset();
    fireEvent.click(field);
    expect(read()).toBe('color');
    expect(seen).toEqual([...accepted, ...accepted]);
  });

  it('reports the requested choice before restoring a controlled value', () => {
    const { field, read, seen } = setup(renderer, kind, { checked: false });
    fireEvent.click(field);
    expect(seen).toContain('change true');
    expect(field).not.toBeChecked();
    expect(read()).toBeNull();
  });
});

it.each(['checkbox', 'radio'] as const)(
  'restores a server %s input handler on teardown',
  kind => {
    const host = document.createElement('form');
    const props = { name: 'print', value: 'color', label: 'Color' };
    host.innerHTML =
      kind === 'radio' ? renderRadio(props) : renderCheckbox(props);
    const input = within(host).getByRole<HTMLInputElement>(kind);
    const old = vi.fn();
    const onInput = vi.fn();
    input.oninput = old;
    const mount = kind === 'checkbox' ? mountCheckbox : mountRadio;
    const control = mount(host, { hydrate: true, onInput });
    fireEvent.input(input);
    expect(onInput).toHaveBeenCalledOnce();
    expect(old).not.toHaveBeenCalled();
    control.update({ hydrate: true });
    fireEvent.input(input);
    expect(onInput).toHaveBeenCalledOnce();
    control.destroy();
    fireEvent.input(input);
    expect(old).toHaveBeenCalledOnce();
  }
);

it('keeps the mixed indicator through input and change', () => {
  const host = document.body.appendChild(document.createElement('div'));
  onTestFinished(() => host.remove());
  const mixed: boolean[] = [];
  function observe(_checked: boolean, event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    mixed.push(input.indeterminate);
  }
  const control = mountCheckbox(host, {
    indeterminate: true,
    onInput: observe,
    onChange: observe
  });
  const field = within(host).getByRole<HTMLInputElement>('checkbox');
  fireEvent.click(field);
  expect(mixed).toEqual([true, true]);
  control.destroy();
});

it('accepts a checkbox edit immediately after the disabled state ends', () => {
  const change = vi.fn();
  const ui = render(<Checkbox disabled onChange={change} />);
  const input = ui.getByRole('checkbox');
  fireEvent.click(input);
  expect(input).not.toBeChecked();
  expect(change).not.toHaveBeenCalled();
  ui.rerender(<Checkbox onChange={change} />);
  fireEvent.click(input);
  expect(input).toBeChecked();
  expect(change).toHaveBeenCalledOnce();
});
