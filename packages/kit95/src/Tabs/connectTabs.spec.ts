import { ElementRef, signal } from '@angular/core';
import { fireEvent, within } from '@testing-library/react';

import { connectTabs } from './angular';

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

const items = ['Paper', 'Color', 'Layout'].map(value => ({
  value,
  label: value,
  panel: value + ' settings'
}));

function setup() {
  const element = document.createElement('div');
  document.body.append(element);
  const host = signal<ElementRef<HTMLElement> | undefined>(
    new ElementRef(element)
  );
  const value = signal('Paper');
  const onChange = vi.fn((next: string) => value.set(next));
  const options = vi.fn(() => ({
    ariaLabel: 'Print',
    items,
    value: value(),
    onChange
  }));
  connectTabs(host, options);
  hooks.render();
  onTestFinished(() => {
    hooks.destroy();
    element.remove();
  });
  const view = within(element);
  const selected = () => view.getByRole('tab', { selected: true });
  function right() {
    selected().focus();
    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
  }
  return { element, host, value, onChange, options, view, selected, right };
}

describe('connectTabs', () => {
  it('applies each accepted selection before the next key and skips the scheduled duplicate', () => {
    const { right, selected, options, view } = setup();
    right();
    expect(selected()).toHaveFocus();
    expect(selected()).toHaveTextContent('Color');
    right();
    expect(selected()).toHaveTextContent('Layout');
    expect(view.getByRole('tabpanel')).toHaveAccessibleName('Layout');
    const tab = selected();
    const attributes = vi.spyOn(tab, 'getAttributeNames');
    hooks.render();
    expect(attributes).not.toHaveBeenCalled();
    attributes.mockRestore();
    expect(options).toHaveBeenCalledTimes(3);
  });

  it('follows the parent through rejection, deferred acceptance and redirection', () => {
    const { right, selected, value, onChange, view } = setup();
    onChange.mockImplementationOnce(() => {});
    right();
    expect(selected()).toHaveTextContent('Paper');
    expect(selected()).toHaveFocus();
    value.set('Color');
    hooks.render();
    expect(selected()).toHaveTextContent('Color');
    expect(selected()).toHaveFocus();
    onChange.mockImplementationOnce(() => value.set('Paper'));
    view.getByRole('tab', { name: 'Layout' }).click();
    expect(selected()).toHaveTextContent('Paper');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('rereads options after a conditional view detaches and remounts', () => {
    const { host, element, options, selected } = setup();
    host.set(undefined);
    hooks.render();
    expect(element).toBeEmptyDOMElement();
    expect(options).toHaveBeenCalledOnce();
    host.set(new ElementRef(element));
    hooks.render();
    expect(options).toHaveBeenCalledTimes(2);
    expect(selected()).toHaveTextContent('Paper');
  });

  it('does not refresh a host that the callback replaces or destroys', () => {
    const { right, selected, value, onChange, element, host, options } =
      setup();
    const next = document.createElement('div');
    onChange.mockImplementationOnce(tab => {
      value.set(tab);
      host.set(new ElementRef(next));
    });
    right();
    expect(selected()).toHaveTextContent('Paper');
    expect(options).toHaveBeenCalledOnce();
    hooks.render();
    expect(element).toBeEmptyDOMElement();
    expect(within(next).getByRole('tab', { selected: true })).toHaveTextContent(
      'Color'
    );
    onChange.mockImplementationOnce(tab => {
      value.set(tab);
      hooks.destroy();
    });
    within(next).getByRole('tab', { name: 'Layout' }).click();
    expect(next).toBeEmptyDOMElement();
    expect(options).toHaveBeenCalledTimes(2);
  });
});
