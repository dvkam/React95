import { fireEvent, render, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { mountPresenceGroup, type PresenceGroupOptions } from './dom';
import { PresenceGroup } from './PresenceGroup';

const options: PresenceGroupOptions = {
  people: [
    { id: 'a', name: 'Alice Adams', state: 'Editing', imageUrl: 'a.jpg' },
    { id: 'b', name: 'Andy Adams', state: 'Viewing' },
    { id: 'c', name: 'Julie Smith', state: 'Commenting' }
  ],
  connection: 'connected',
  lastUpdated: '2:30 PM'
};

function setup(renderer: 'React' | 'DOM') {
  const { container, rerender } = render(
    renderer === 'React' ? <PresenceGroup {...options} /> : null
  );
  const control =
    renderer === 'DOM' ? mountPresenceGroup(container, options) : null;
  const update = (next: PresenceGroupOptions) => {
    if (control) control.update(next);
    else rerender(<PresenceGroup {...next} />);
  };
  return { view: within(container), container, update };
}

describe.each(['React', 'DOM'] as const)('PresenceGroup in %s', renderer => {
  it('updates roster styling without replacing a loaded portrait', () => {
    const { container, view, update } = setup(renderer);
    const image = container.querySelector('img');
    const root = view.getByRole('region');
    update({ ...options, className: 'team', style: { paddingInline: 9 } });
    expect(root).toHaveClass('kit95-presence-group', 'team');
    expect(root).toHaveStyle({ paddingInline: '9px' });
    update(options);
    expect(root).not.toHaveClass('team');
    expect(root.style.paddingInline).toBe('');
    expect(container.querySelector('img')).toBe(image);
  });

  it('keeps focus on the disclosure until it disappears', () => {
    const { view, update } = setup(renderer);
    const button = view.getByRole('button', { name: '1 more' });
    button.focus();
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(view.getAllByRole('listitem')).toHaveLength(3);
    update({ ...options, label: 'Live' });
    expect(button).toHaveFocus();
    update({ ...options, people: options.people.slice(0, 1) });
    expect(view.getByRole('region', { name: 'Working here' })).toHaveFocus();
    update({ ...options, maxVisible: 0 });
    expect(view.getByRole('button', { name: '3 people here' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('uses initials after an error and loads a replacement portrait', () => {
    const { container, view, update } = setup(renderer);
    const img = container.querySelector('img');
    if (!img) throw new Error('Missing portrait');
    fireEvent.error(img);
    expect(view.getAllByText('AA')).toHaveLength(2);
    update({
      ...options,
      people: options.people.map(person => ({
        ...person,
        imageUrl: 'changed.png'
      }))
    });
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'changed.png'
    );
  });

  it('withholds stale and unconfirmed states and announces only requested refreshes', () => {
    const { view, update } = setup(renderer);
    update({ ...options, connection: 'reconnecting' });
    expect(view.queryByText('Alice Adams')).toBeNull();
    expect(view.getByRole('region')).toHaveTextContent(
      'Last confirmed 2:30 PM'
    );
    const onRefresh = vi.fn(() => ({
      connection: 'connected' as const,
      count: 0
    }));
    const empty = { ...options, people: [], onRefresh };
    update(empty);
    expect(view.getByRole('status')).toBeEmptyDOMElement();
    expect(view.queryByText('Only you are here')).toBeNull();
    fireEvent.click(view.getByRole('button', { name: 'Refresh presence' }));
    expect(onRefresh).toHaveBeenCalledOnce();
    expect(view.getByRole('status')).toHaveTextContent('Only you are here');
    update({ ...empty, hasRefreshed: true });
    expect(view.queryByText('Only you are here')).toBeVisible();
  });
});

it('renders a named roster before hydration', () => {
  expect(renderToString(<PresenceGroup {...options} />)).toContain(
    'Working here roster'
  );
});

it('removes its own DOM and handlers only', () => {
  const host = document.createElement('div');
  host.append('Keep me');
  const onRefresh = vi.fn();
  const control = mountPresenceGroup(host, { ...options, onRefresh });
  const refresh = within(host).getByRole('button', {
    name: 'Refresh presence'
  });
  control.destroy();
  control.update(options);
  refresh.click();
  expect(onRefresh).not.toHaveBeenCalled();
  expect(host.innerHTML).toBe('Keep me');
});

it('reuses portraits by id and releases handlers when a person leaves', () => {
  const { container } = render(null);
  const roster = mountPresenceGroup(container, options);
  const image = container.querySelector('img');
  if (!image) throw new Error('Missing portrait');
  roster.update({ ...options, people: options.people.slice(0, 2).reverse() });
  expect(container.querySelector('img')).toBe(image);
  roster.update({ ...options, people: [] });
  expect(image.onerror).toBeNull();
  roster.destroy();
});

it('keeps the latest disclosure when returning focus triggers another update', () => {
  const { view, update } = setup('DOM');
  const more = view.getByRole('button', { name: '1 more' });
  more.focus();
  view
    .getByRole('region')
    .addEventListener('focus', () => update(options), { once: true });
  update({ ...options, maxVisible: 3 });
  expect(more).toBeVisible();
  expect(more).toHaveTextContent('1 more');
});

it('disconnects the observer when measuring the roster moves focus and unmounts it', () => {
  const observers = new Set<object>();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {
        observers.add(this);
      }
      disconnect() {
        observers.delete(this);
      }
    }
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const { container } = render(null);
  const props = {
    ...options,
    people: options.people.slice(0, 1),
    style: {
      columnGap: 8,
      paddingInlineStart: 0,
      paddingInlineEnd: 0,
      fontSize: 14
    }
  };
  const roster = mountPresenceGroup(container, props);
  const view = within(container);
  const root = view.getByRole('region');
  let width = 1;
  Object.defineProperty(root, 'clientWidth', { get: () => width });
  roster.update(props);
  view.getByRole('button', { name: '1 person here' }).focus();
  root.addEventListener('focus', () => roster.destroy(), { once: true });
  width = 320;
  roster.update(props);
  expect(root).not.toBeInTheDocument();
  expect(observers.size).toBe(0);
});
