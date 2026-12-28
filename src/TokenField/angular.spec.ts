import { ElementRef, signal } from '@angular/core';
import { fireEvent, within } from '@testing-library/react';

import { connectTokenField } from './angular';

// Keep Angular's real signals. Run the lifecycle hooks on demand so the tests
// can inspect both the event handler and the subsequent scheduled render.
const hooks = vi.hoisted(() => ({
  render: () => {},
  destroy: () => {}
}));
vi.mock('@angular/core', async importOriginal => ({
  ...(await importOriginal<typeof import('@angular/core')>()),
  afterRenderEffect: (render: () => void) => {
    hooks.render = render;
  },
  inject: () => ({
    onDestroy: (destroy: () => void) => {
      hooks.destroy = destroy;
    }
  })
}));

it('keeps the selected suggestion when ArrowDown follows input before Angular renders', () => {
  const element = document.createElement('div');
  document.body.append(element);
  const query = signal('Sa');
  const sam = {
    id: 'a',
    name: 'Sam Lee',
    team: 'Design',
    email: 'sam@example.org'
  };
  const onChange = vi.fn();
  connectTokenField(signal(new ElementRef(element)), () => ({
    value: [],
    query: query(),
    suggestions: query() ? [sam] : [],
    onQueryChange: text => query.set(text),
    onChange
  }));
  hooks.render();
  onTestFinished(() => {
    hooks.destroy();
    element.remove();
  });
  const view = within(element);
  const field = view.getByRole('combobox');
  field.focus();
  fireEvent.input(field, { target: { value: 'Sam' } });
  fireEvent.keyDown(field, { key: 'ArrowDown' });
  hooks.render();
  const option = view.getByRole('option', { selected: true });
  expect(field).toHaveAttribute('aria-activedescendant', option.id);
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onChange).toHaveBeenCalledWith([sam]);
  expect(field).toHaveValue('');
});
