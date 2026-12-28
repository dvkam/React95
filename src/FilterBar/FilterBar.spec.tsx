import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { mountFilterBar, type FilterBarOptions } from './dom';
import { FilterBar } from './FilterBar';

const choices = (values: string[]) =>
  values.map(value => ({ value, label: value }));

function setup() {
  const config = {
    fields: choices(['Name', 'Type']),
    operators: choices(['is']),
    getValueOptions: (field: string) =>
      choices(field === 'Name' ? ['Jo', 'Sam'] : ['PDF', 'PNG']),
    onApply: vi.fn()
  };
  return {
    filters: ['A', 'B', 'C'].map(id => ({ id, label: id })),
    onRemove: vi.fn(),
    onClear: vi.fn(),
    resultCount: 2,
    totalCount: 5,
    addFilterConfig: config
  } satisfies FilterBarOptions;
}

function mount(mode: string, initial: FilterBarOptions) {
  if (mode === 'dom') {
    const { container } = render(
      <form>
        <span>Host</span>
      </form>
    );
    return mountFilterBar(container.firstElementChild as HTMLElement, initial);
  }
  const view = (options: FilterBarOptions) => (
    <form>
      <FilterBar {...options} addTriggerSlot={undefined} />
    </form>
  );
  const { rerender, unmount } = render(view(initial));
  return {
    update: (options: FilterBarOptions) => rerender(view(options)),
    destroy: unmount
  };
}

describe.each(['react', 'dom'])('FilterBar %s', mode => {
  it('styles the bar and releases the previous root ref on updates', () => {
    const data = setup();
    const ref = { current: null as HTMLDivElement | null };
    const bar = mount(mode, {
      ...data,
      className: 'query',
      style: { maxWidth: 450 },
      ref
    });
    const root = ref.current;
    expect(root).toHaveClass('kit95-filter-bar', 'query');
    expect(root).toHaveStyle({ maxWidth: '450px' });
    const next = vi.fn();
    bar.update({ ...data, ref: next });
    expect(ref.current).toBeNull();
    expect(next).toHaveBeenCalledExactlyOnceWith(root);
    expect(root).not.toHaveClass('query');
    expect(root?.style.maxWidth).toBe('');
    bar.destroy();
    expect(next.mock.calls.at(-1)?.[0]).toBeNull();
  });

  it('refreshes dependent choices when a host form resets', async () => {
    const initial = setup();
    const bar = mount(mode, initial);
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    const field = screen.getByLabelText('Field');
    fireEvent.change(field, { target: { value: 'Type' } });
    expect(screen.getByLabelText('Value')).toHaveValue('PDF');
    field.closest('form')?.reset();
    await Promise.resolve();
    expect(field).toHaveValue('Name');
    expect(screen.getByLabelText('Value')).toHaveValue('Jo');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(initial.addFilterConfig.onApply).toHaveBeenCalledWith({
      field: 'Name',
      operator: 'is',
      value: 'Jo'
    });
    bar.destroy();
  });

  it('preserves a canceled reset and applies the default before the next task', async () => {
    const initial = setup();
    const bar = mount(mode, initial);
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    const field = screen.getByLabelText('Field');
    const value = screen.getByLabelText('Value');
    const form = field.closest('form') as HTMLFormElement;
    fireEvent.change(field, { target: { value: 'Type' } });
    fireEvent.change(value, { target: { value: 'PNG' } });
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    form.reset();
    await Promise.resolve();
    expect(field).toHaveValue('Type');
    expect(value).toHaveValue('PNG');
    form.reset();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(initial.addFilterConfig.onApply).toHaveBeenCalledExactlyOnceWith({
      field: 'Name',
      operator: 'is',
      value: 'Jo'
    });
    bar.destroy();
  });

  it('updates dependent values when an open editor joins a form', async () => {
    const initial = setup();
    const host = document.createElement('div');
    const form = document.body.appendChild(document.createElement('form'));
    const bar =
      mode === 'dom'
        ? mountFilterBar(host, initial)
        : render(<FilterBar {...initial} />, { container: host });
    onTestFinished(() => {
      if ('destroy' in bar) bar.destroy();
      form.remove();
    });
    const add = host.querySelector(
      'button[aria-expanded]'
    ) as HTMLButtonElement;
    fireEvent.click(add);
    form.append(host);
    const field = screen.getByLabelText('Field');
    fireEvent.change(field, { target: { value: 'Type' } });
    expect(screen.getByLabelText('Value')).toHaveValue('PDF');
    form.reset();
    await Promise.resolve();
    expect(field).toHaveValue('Name');
    expect(screen.getByLabelText('Value')).toHaveValue('Jo');
  });

  it('updates the count and callbacks without losing the open draft or submitting a host form', () => {
    const initial = setup();
    const bar = mount(mode, initial);
    const add = screen.getByRole('button', { name: 'Add filter…' });
    fireEvent.click(add);
    expect(document.querySelectorAll('form')).toHaveLength(1);
    const field = screen.getByLabelText('Field');
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: 'Type' } });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'PNG' }
    });
    const next = setup();
    bar.update({ ...next, busy: true, liveAnnouncement: 'Discard' });
    expect(screen.getByRole('status').textContent).toBe('');
    bar.update({ ...next, resultCount: 0 });
    expect(screen.getByRole('status')).toHaveTextContent('0 of 5 files shown.');
    expect(field).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(initial.addFilterConfig.onApply).not.toHaveBeenCalled();
    expect(next.addFilterConfig.onApply).toHaveBeenCalledExactlyOnceWith({
      field: 'Type',
      operator: 'is',
      value: 'PNG'
    });
    expect(add).toHaveFocus();
    fireEvent.click(add);
    expect(screen.getByLabelText('Value')).toHaveValue('Jo');
    const operator = screen.getByLabelText('Operator');
    const canceled = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true
    });
    canceled.preventDefault();
    fireEvent(operator, canceled);
    expect(add).toHaveAttribute('aria-expanded', 'true');
    expect(fireEvent.keyDown(operator, { key: 'Escape', keyCode: 229 })).toBe(
      true
    );
    expect(add).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(screen.getByLabelText('Operator'), { key: 'Escape' });
    expect(add).toHaveFocus();
    expect(add).toHaveAttribute('aria-expanded', 'false');
    bar.destroy();
  });

  it('keeps focus outside the bar when the host hides an open editor', () => {
    const data = setup();
    const bar = mount(mode, data);
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    render(<button>Outside</button>);
    const outside = screen.getByText('Outside');
    outside.focus();
    const next: FilterBarOptions = { ...data };
    delete next.addFilterConfig;
    bar.update(next);
    expect(outside).toHaveFocus();
    bar.destroy();
  });

  it('keeps a focused filter attached to its id after a reorder', () => {
    const data = setup();
    const bar = mount(mode, data);
    const chip = screen.getByRole('button', { name: 'C, remove filter' });
    chip.focus();
    bar.update({ ...data, filters: data.filters.toReversed() });
    expect(chip).toHaveFocus();
    fireEvent.click(chip);
    expect(data.onRemove).toHaveBeenCalledExactlyOnceWith('C');
    bar.destroy();
  });

  it('uses the latest position after successive host removals', () => {
    const data = setup();
    data.filters.push({ id: 'D', label: 'D' });
    const bar = mount(mode, data);
    const chip = (name: string) =>
      screen.getByRole('button', { name: name + ', remove filter' });
    chip('A').focus();
    fireEvent.click(chip('A'));
    bar.update({ ...data, filters: data.filters.slice(1) });
    expect(chip('B')).toHaveFocus();
    bar.update({ ...data, filters: data.filters.slice(2) });
    expect(chip('C')).toHaveFocus();
    bar.destroy();
  });

  it('restores focus in list order and rejects incomplete drafts', () => {
    const data = setup();
    const bar = mount(mode, data);
    const chip = (name: string) =>
      screen.getByRole('button', { name: name + ', remove filter' });
    for (const [id, target] of [
      ['B', 'C'],
      ['C', 'A'],
      ['A', '']
    ] as const) {
      chip(id).focus();
      fireEvent.click(chip(id));
      expect(data.onRemove).toHaveBeenLastCalledWith(id);
      data.filters = data.filters.filter(item => item.id !== id);
      bar.update(data);
      expect(
        target
          ? chip(target)
          : screen.getByRole('button', { name: 'Add filter…' })
      ).toHaveFocus();
    }
    bar.update({
      ...data,
      addFilterConfig: { ...data.addFilterConfig, getValueOptions: () => [] }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(data.addFilterConfig.onApply).not.toHaveBeenCalled();
    bar.destroy();
  });
});

it('renders meaningful server HTML without interpreting labels as markup', () => {
  const html = renderToString(
    <FilterBar {...setup()} filters={[{ id: 'html', label: '<img>' }]} />
  );
  expect(html).toContain('&lt;img&gt;');
  expect(html).toContain('2 of 5 files');
});

it('leaves the host intact and releases event handlers after destroy', () => {
  const data = setup();
  const bar = mount('dom', data);
  const clear = screen.getByRole('button', { name: 'Clear all' });
  bar.destroy();
  bar.update(data);
  fireEvent.click(clear);
  expect(data.onClear).not.toHaveBeenCalled();
  expect(screen.getByText('Host')).toBeInTheDocument();
  expect(screen.queryByRole('button')).toBeNull();
});

it('keeps a custom trigger focused and treats replacement text as plain text', () => {
  const { container } = render(null);
  const trigger = document.createElement('button');
  const data: FilterBarOptions = { ...setup(), addTriggerSlot: trigger };
  delete data.addFilterConfig;
  const bar = mountFilterBar(container, data);
  trigger.focus();
  bar.update({ ...data, busy: true });
  expect(trigger).toHaveFocus();
  bar.update({ ...data, addTriggerSlot: '<em>Add</em>' });
  expect(screen.getByText('<em>Add</em>')).toBeVisible();
  expect(container.querySelector('em')).toBeNull();
  bar.update({ ...data, addTriggerSlot: 0 });
  expect(screen.getByText('0')).toBeVisible();
  bar.destroy();
});

it.each(['A, remove filter', 'Clear all'])(
  'cancels %s when moving focus unmounts the bar',
  name => {
    const data = setup();
    const bar = mount('dom', data);
    const control = screen.getByRole('button', { name });
    control.focus();
    document.addEventListener('focusin', () => bar.destroy(), { once: true });
    fireEvent.click(control);
    expect(control).not.toBeInTheDocument();
    expect(data.onClear).not.toHaveBeenCalled();
    expect(data.onRemove).not.toHaveBeenCalled();
  }
);
