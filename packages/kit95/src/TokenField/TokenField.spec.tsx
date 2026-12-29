import { act, fireEvent, render, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { mountTokenField, type TokenFieldOptions } from './dom';
import { TokenField } from './TokenField';

const ada = {
  id: 'a',
  name: 'Ada Perez',
  email: 'ada@example.org',
  team: 'Art'
};
const sam = {
  id: 's',
  name: 'Sam Lee',
  email: 'sam@example.org',
  team: 'Design'
};
const second = { ...sam, id: 's 2', email: 'lee@example.org' };
const suggestions = [ada, sam, second];

function setup(
  renderer: 'React' | 'DOM',
  props: Partial<TokenFieldOptions> = {},
  host?: HTMLElement
) {
  const onChange = vi.fn();
  const onQueryChange = vi.fn();
  let options: TokenFieldOptions = {
    value: [],
    query: '',
    suggestions,
    onChange,
    onQueryChange,
    ...props
  };
  const { container, rerender, unmount } = render(
    renderer === 'React' ? <TokenField {...options} /> : null,
    host ? { container: host } : {}
  );
  const control =
    renderer === 'DOM' ? mountTokenField(container, options) : null;
  const update = (patch: Partial<TokenFieldOptions>) => {
    options = { ...options, ...patch };
    if (control) control.update(options);
    else rerender(<TokenField {...options} />);
  };
  const view = within(container);
  const input = view.getByRole('combobox', { name: 'Find a person' });
  const press = (key: string, repeat = false) =>
    fireEvent.keyDown(input, { key, repeat });
  act(() => input.focus());
  const destroy = () => (control ? control.destroy() : unmount());
  return {
    input,
    view,
    press,
    update,
    onChange,
    onQueryChange,
    container,
    destroy
  };
}

describe.each(['React', 'DOM'] as const)('TokenField in %s', renderer => {
  it('restores a declined query without disturbing an accepted edit', async () => {
    const { input, onQueryChange, update, destroy } = setup(renderer, {
      query: 'Sam'
    });
    fireEvent.input(input, { target: { value: 'Bad' } });
    await Promise.resolve();
    expect(onQueryChange).toHaveBeenCalledExactlyOnceWith('Bad');
    expect(input).toHaveValue('Sam');
    update({ onQueryChange: query => update({ query }) });
    fireEvent.input(input, { target: { value: 'Ada' } });
    await Promise.resolve();
    expect(input).toHaveValue('Ada');
    destroy();
  });

  it('submits the chosen IDs in order and leaves the search draft out', () => {
    const form = document.body.appendChild(document.createElement('form'));
    const group = form.appendChild(document.createElement('fieldset'));
    onTestFinished(() => form.remove());
    const { update, view, input, destroy } = setup(
      renderer,
      { value: [sam, second], query: 'Ad' },
      group
    );
    const entries = () => [...new FormData(form)];
    expect(entries()).toEqual([]);
    update({ name: 'reviewer' });
    expect(entries()).toEqual([
      ['reviewer', sam.id],
      ['reviewer', second.id]
    ]);
    group.disabled = true;
    expect(entries()).toEqual([]);
    group.disabled = false;
    update({ name: 'guest', value: [second, sam] });
    form.reset();
    expect(entries()).toEqual([
      ['guest', second.id],
      ['guest', sam.id]
    ]);
    update({ value: [second] });
    expect(entries()).toEqual([['guest', second.id]]);
    const remove = view.getByRole('button', { name: 'Remove Sam Lee' });
    act(() => remove.focus());
    fireEvent.click(remove);
    expect(input).toHaveFocus();
    update({ name: '' });
    expect(entries()).toEqual([]);
    update({ name: 'reviewer', value: [] });
    expect(entries()).toEqual([]);
    update({ value: [ada] });
    expect(entries()).toEqual([['reviewer', ada.id]]);
    destroy();
    expect(entries()).toEqual([]);
  });

  it('exposes the search input without replacing it when styles change', () => {
    const inputRef = { current: null as HTMLInputElement | null };
    const { input, container, update } = setup(renderer, {
      inputRef,
      className: 'people',
      style: { width: 360 }
    });
    const root = container.firstElementChild;
    expect(root).toHaveClass('kit95-token-field', 'people');
    expect(root).toHaveStyle({ width: '360px' });
    expect(inputRef.current).toBe(input);
    const next = vi.fn();
    update({ inputRef: next, className: '', style: {} });
    expect(inputRef.current).toBeNull();
    expect(next).toHaveBeenCalledExactlyOnceWith(input);
    expect(input).toHaveFocus();
    expect(root).not.toHaveClass('people');
    expect(root).not.toHaveStyle({ width: '360px' });
  });

  it.each(['Enter', ' '])(
    'commits a suggestion on a direct %j key event',
    key => {
      const { view, input, onChange } = setup(renderer);
      const option = view.getByRole('option', { name: /Ada Perez/ });
      expect(option).toHaveAttribute('tabindex', '-1');
      expect(fireEvent.keyDown(option, { key, keyCode: 229 })).toBe(true);
      expect(fireEvent.keyDown(option, { key, isComposing: true })).toBe(true);
      fireEvent.compositionStart(input);
      fireEvent.keyDown(option, { key });
      fireEvent.compositionEnd(input);
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true
      });
      event.preventDefault();
      fireEvent(option, event);
      expect(onChange).not.toHaveBeenCalled();
      expect(fireEvent.keyDown(option, { key })).toBe(false);
      expect(onChange).toHaveBeenCalledExactlyOnceWith([ada]);
      expect(input).toHaveFocus();
    }
  );

  it('keeps focus when the host removes a token or clears an error', () => {
    const { view, input, update } = setup(renderer, { value: [ada, sam] });
    const button = (name: string) => view.getByRole('button', { name });
    act(() => button('Remove Ada Perez').focus());
    update({ value: [sam] });
    expect(button('Remove Sam Lee')).toHaveFocus();
    update({ error: 'Offline', onRetry: vi.fn() });
    act(() => button('Retry').focus());
    update({ error: null });
    expect(input).toHaveFocus();
  });

  it.each(['Retry', 'Remove Ada Perez'])(
    'stops %s when returning focus unmounts the field',
    action => {
      const onRetry = vi.fn();
      const { input, view, destroy, onChange } = setup(renderer, {
        value: [ada],
        error: 'Unavailable',
        onRetry
      });
      const trigger = view.getByRole('button', { name: action });
      act(() => trigger.focus());
      input.addEventListener('focus', destroy, { once: true });
      fireEvent.click(trigger);
      expect(input).not.toBeInTheDocument();
      expect(onRetry).not.toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('does not clear the query if accepting a person unmounts the field', () => {
    const { input, press, destroy, onChange, onQueryChange } = setup(renderer, {
      query: 'Ad'
    });
    onChange.mockImplementation(destroy);
    press('ArrowDown');
    press('Enter');
    expect(input).not.toBeInTheDocument();
    expect(onQueryChange).not.toHaveBeenCalled();
  });

  it('only commits an active result, once, and leaves focus on the input', () => {
    const { view, input, press, onChange, onQueryChange } = setup(renderer);
    press('Enter');
    expect(onChange).not.toHaveBeenCalled();
    press('ArrowUp');
    const active = view.getByRole('option', { selected: true });
    expect(active).toHaveTextContent(second.email);
    expect(input).toHaveAttribute('aria-activedescendant', active.id);
    expect(input).toHaveAttribute(
      'aria-controls',
      view.getByRole('listbox').id
    );
    const canceled = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true
    });
    canceled.preventDefault();
    fireEvent(input, canceled);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.compositionStart(input);
    press('Enter');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.compositionEnd(input);
    press('Enter');
    press('Enter', true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith([second]);
    expect(onQueryChange).toHaveBeenCalledExactlyOnceWith('');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(input).not.toHaveAttribute('aria-controls');
    expect(view.getByRole('status')).toHaveTextContent('1 person to add');
  });

  it('clears stale options on request changes and separates retry from the listbox', () => {
    const onRetry = vi.fn();
    const { input, view, press, update, onChange } = setup(renderer, {
      onRetry,
      query: 'sa'
    });
    press('ArrowDown');
    update({ query: 'sam', busy: true });
    expect(input).not.toHaveAttribute('aria-activedescendant');
    expect(view.queryByRole('listbox')).toBeNull();
    update({ busy: false });
    press('Enter');
    expect(onChange).not.toHaveBeenCalled();
    press('ArrowDown');
    update({ suggestions: [second] });
    expect(input).not.toHaveAttribute('aria-activedescendant');
    update({ suggestions: [] });
    expect(view.getByRole('status')).toHaveTextContent('No matches');
    update({ error: 'Try later.' });
    expect(view.getByRole('status')).toHaveTextContent('Directory unavailable');
    expect(view.queryByRole('listbox')).toBeNull();
    const retry = view.getByRole('button', { name: 'Retry' });
    act(() => retry.focus());
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledOnce();
    expect(input).toHaveFocus();
    update({ error: null, suggestions: [second] });
    expect(view.getByRole('option')).toHaveTextContent(second.email);
  });

  it('preserves the draft, caret and input node when callbacks change', () => {
    const { input, view, press, update, onQueryChange, container } =
      setup(renderer);
    const change = vi.fn();
    update({ onQueryChange: change });
    fireEvent.input(input, { target: { value: 'sam' } });
    expect(change).toHaveBeenCalledExactlyOnceWith('sam');
    expect(onQueryChange).not.toHaveBeenCalled();
    update({ query: 'sam' });
    if (!(input instanceof HTMLInputElement)) throw new Error('Missing input');
    input.setSelectionRange(1, 2);
    update({ value: [ada] });
    expect(view.getByRole('combobox')).toBe(input);
    expect(input).toHaveFocus();
    expect(input.selectionStart).toBe(1);
    expect(input.selectionEnd).toBe(2);
    const parentKeyDown = vi.fn();
    container.ownerDocument.addEventListener('keydown', parentKeyDown, {
      once: true
    });
    press('Escape');
    expect(parentKeyDown).not.toHaveBeenCalled();
    expect(input).toHaveValue('sam');
    press('Escape');
    expect(parentKeyDown).toHaveBeenCalledOnce();
  });

  it('keeps duplicates out and disambiguates names in the same team', () => {
    const { input, view, press, update, onChange } = setup(renderer, {
      value: [sam, second],
      existingIds: new Set([ada.id])
    });
    const duplicate = view.getByRole('option', { name: /Ada Perez/ });
    expect(duplicate).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(duplicate);
    expect(view.getByRole('status')).toHaveTextContent('Already added');
    expect(onChange).not.toHaveBeenCalled();
    press('Backspace');
    const remove = view.getByRole('button', { name: /Remove Sam Lee \(lee@/ });
    expect(remove).toHaveFocus();
    update({ errorById: { [second.id]: 'Address invalid.' } });
    expect(view.getByRole('note')).toHaveTextContent('Address invalid.');
    expect(remove).toHaveFocus();
    fireEvent.click(remove);
    expect(onChange).toHaveBeenCalledExactlyOnceWith([sam]);
    update({ value: [sam] });
    const last = view.getByRole('button', { name: 'Remove Sam Lee' });
    expect(last).toHaveFocus();
    fireEvent.click(last);
    update({ value: [] });
    expect(input).toHaveFocus();
  });
});

it('renders labels and names before hydration without inserting HTML', () => {
  const html = renderToString(
    <TokenField
      value={[{ ...ada, name: '<img>' }]}
      query=''
      suggestions={[]}
      onChange={vi.fn()}
      onQueryChange={vi.fn()}
    />
  );
  expect(html).toContain('Find a person');
  expect(html).toContain('Remove &lt;img&gt;');
});

it('leaves other suggestions untouched on arrow keys and updates rows after a reorder', () => {
  const people = suggestions.map(person => ({ ...person }));
  const { input, press, view, update } = setup('DOM', { suggestions: people });
  const [first, next, last] = view.getAllByRole('option');
  const person = people[2];
  if (!first || !next || !last || !person)
    throw new Error('Missing suggestions');
  press('ArrowDown');
  expect(input).toHaveAttribute('aria-activedescendant', first.id);
  const observer = new MutationObserver(() => {});
  observer.observe(last, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true
  });
  press('ArrowDown');
  expect(observer.takeRecords()).toHaveLength(0);
  observer.disconnect();
  expect(input).toHaveAttribute('aria-activedescendant', next.id);
  expect(next).toHaveAttribute('aria-selected', 'true');
  person.name = 'Colleague';
  people.reverse();
  update({ suggestions: people, existingIds: new Set([person.id]) });
  expect(view.getAllByRole('option')[0]).toBe(last);
  expect(last).toHaveAttribute('data-index', '0');
  expect(last).toHaveAttribute('aria-disabled', 'true');
  expect(last).toHaveTextContent(person.name);
  expect(within(last).getByText('Already added')).toBeVisible();
  expect(input).toHaveFocus();
  expect(input).toHaveAttribute('aria-activedescendant', next.id);
});

it('does not clear the query when a selection closes an enclosing React form', () => {
  const onQueryChange = vi.fn();
  const view = render(
    <form>
      <TokenField
        query='Ad'
        value={[]}
        suggestions={suggestions}
        onChange={() => view.unmount()}
        onQueryChange={onQueryChange}
      />
    </form>
  );
  const input = view.getByRole('combobox');
  act(() => input.focus());
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(input).not.toBeInTheDocument();
  expect(onQueryChange).not.toHaveBeenCalled();
});

it('includes escaped ID values in a React form before hydration', () => {
  const name = 'reviewer & guest';
  const id = 'a"><em> & +é';
  const form = document.createElement('form');
  form.innerHTML = renderToString(
    <TokenField
      name={name}
      value={[{ ...ada, id }, sam]}
      query='Sam'
      suggestions={suggestions}
      onChange={vi.fn()}
      onQueryChange={vi.fn()}
    />
  );
  expect(form.querySelector('em')).toBeNull();
  expect([...new FormData(form)]).toEqual([
    [name, id],
    [name, sam.id]
  ]);
});

it('preserves the current directory query on a host form reset', () => {
  const host = document.createElement('form');
  const options = {
    value: [],
    query: 'Ad',
    suggestions,
    onChange: vi.fn(),
    onQueryChange: vi.fn()
  };
  const field = mountTokenField(host, options);
  field.update({ ...options, query: 'Sam' });
  host.reset();
  expect(within(host).getByRole('combobox')).toHaveValue('Sam');
  field.destroy();
});

it('mounts independent fields, escapes names and detaches event handlers', () => {
  const host = document.createElement('div');
  host.append('Keep me');
  const onQueryChange = vi.fn();
  const options = {
    value: [{ ...ada, name: '<img>' }],
    query: '',
    suggestions,
    onChange: vi.fn(),
    onQueryChange
  };
  const first = mountTokenField(host, options);
  const other = mountTokenField(host, options);
  const [a, b] = within(host).getAllByRole('combobox');
  if (!a || !b) throw new Error('Missing input');
  expect(a.id).not.toBe(b.id);
  expect(host.querySelector('img')).toBeNull();
  first.destroy();
  first.update(options);
  fireEvent.input(a, { target: { value: 'abc' } });
  expect(onQueryChange).not.toHaveBeenCalled();
  expect(within(host).getByRole('combobox')).toBe(b);
  other.destroy();
  expect(host.innerHTML).toBe('Keep me');
});

it('does not rebind the input after the previous ref destroys the field', () => {
  const { container } = render(null);
  const props = {
    value: [],
    query: '',
    suggestions,
    onChange: vi.fn(),
    onQueryChange: vi.fn()
  };
  const field = mountTokenField(container, {
    ...props,
    inputRef(input) {
      if (!input) field.destroy();
    }
  });
  const next = vi.fn();
  field.update({ ...props, inputRef: next });
  expect(next).not.toHaveBeenCalled();
  expect(container).toBeEmptyDOMElement();
});

it('leaves a declined composition alone until the editor finishes', async () => {
  const { input, destroy } = setup('DOM', { query: 'Sam' });
  fireEvent.compositionStart(input);
  fireEvent.input(input, { target: { value: 'さ' } });
  await Promise.resolve();
  expect(input).toHaveValue('さ');
  fireEvent.compositionEnd(input);
  await Promise.resolve();
  expect(input).toHaveValue('さ');
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(input).toHaveValue('Sam');
  fireEvent.input(input, { target: { value: 'After' } });
  destroy();
  await Promise.resolve();
  expect(input).toHaveValue('After');
});
