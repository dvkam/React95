import { ElementRef, signal } from '@angular/core';
import { createRoot, createSignal, flush } from 'solid-js';
import { flushSync, mount, unmount } from 'svelte';
import { fromStore, writable } from 'svelte/store';
import { createSSRApp, h, nextTick, shallowRef } from 'vue';
import { renderToString } from 'vue/server-renderer';

import { renderControl } from '../server';
import { mountTabs } from '../Tabs/dom';
import { mountTextInput } from '../TextInput/dom';
import { mountTokenField } from '../TokenField/dom';
import { mountVersionCompare } from '../VersionCompare/dom';
import { connectHydratedControl } from './angular';
import { createHydratedControl } from './solid';
import { attachHydratedControl } from './svelte';
import { useHydratedControl } from './vue';

const options = {
  name: 'notes',
  multiline: true,
  rows: 2,
  defaultValue: 'Saved'
};
const html = renderControl(document, mountTextInput, options);

function setup(markup = html) {
  const host = document.body.appendChild(document.createElement('div'));
  host.innerHTML = markup;
  onTestFinished(() => host.remove());
  const field = host.querySelector('textarea');
  if (!field) throw new Error('Missing server textarea.');
  field.value = 'Draft';
  field.focus();
  field.setSelectionRange(1, 3, 'backward');
  const check = () => {
    expect(host.querySelectorAll('textarea')).toHaveLength(1);
    expect(host.querySelector('textarea')).toBe(field);
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Draft');
    expect(field.selectionDirection).toBe('backward');
    expect(field.rows).toBe(5);
  };
  return { host, field, check };
}

it('attaches after Vue hydrates the host and releases the field when the host disappears', async () => {
  const rows = shallowRef(2);
  const visible = shallowRef(true);
  const app = () =>
    createSSRApp({
      setup: function Notes() {
        const node = shallowRef<HTMLElement>();
        useHydratedControl(node, mountTextInput, () => ({
          ...options,
          rows: rows.value
        }));
        return () =>
          visible.value ? h('div', { ref: node, innerHTML: html }) : null;
      }
    });
  const { host, check, field } = setup(await renderToString(app()));
  const client = app();
  client.mount(host);
  rows.value = 5;
  await nextTick();
  check();
  visible.value = false;
  await nextTick();
  expect(field.rows).toBe(2);
  client.unmount();
});

it('tracks the Solid accessor and releases the field with its owner', () => {
  const { host, check, field } = setup();
  const [rows, setRows] = createSignal(2);
  const dispose = createRoot(cleanup => {
    createHydratedControl(mountTextInput, () => ({ ...options, rows: rows() }))(
      host
    );
    return cleanup;
  });
  flush();
  setRows(5);
  flush();
  check();
  dispose();
  expect(field.rows).toBe(2);
});

it('updates a Svelte attachment and releases the field at unmount', async () => {
  const { host, check, field } = setup();
  const rows = writable(2);
  const current = fromStore(rows);
  const attach = attachHydratedControl(mountTextInput, () => ({
    ...options,
    rows: current.current
  }));
  const app = mount(
    () => {
      attach(host);
      return {};
    },
    { target: document.createElement('div') }
  );
  flushSync(() => rows.set(5));
  check();
  await unmount(app);
  expect(field.rows).toBe(2);
});

// Drive Angular's render and destroy hooks with real signals and host refs.
const hooks = vi.hoisted(() => ({ render: () => {}, destroy: () => {} }));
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

it('follows a replacement Angular host and releases each form separately', () => {
  const first = setup();
  const host = signal(new ElementRef(first.host));
  const rows = signal(2);
  connectHydratedControl(host, mountTextInput, () => ({
    ...options,
    rows: rows()
  }));
  hooks.render();
  rows.set(5);
  hooks.render();
  first.check();
  const second = setup();
  host.set(new ElementRef(second.host));
  hooks.render();
  expect(first.field.rows).toBe(2);
  second.check();
  hooks.destroy();
  expect(second.field.rows).toBe(2);
});

it('applies two accepted Angular tab changes before the next render', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const items = ['Paper', 'Color', 'Layout'].map(value => ({
    value,
    label: value,
    panel: value
  }));
  const value = signal('Paper');
  const current = vi.fn(() => ({
    items,
    ariaLabel: 'Print',
    value: value(),
    onChange: (tab: string) => value.set(tab)
  }));
  host.innerHTML = renderControl(document, mountTabs, current());
  connectHydratedControl(signal(new ElementRef(host)), mountTabs, current);
  hooks.render();
  onTestFinished(() => {
    hooks.destroy();
    host.remove();
  });
  const selected = () =>
    host.querySelector<HTMLButtonElement>('[role=tab][aria-selected=true]');
  const right = () =>
    selected()?.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' })
    );
  selected()?.focus();
  right();
  expect(selected()).toHaveTextContent('Color');
  right();
  expect(selected()).toHaveTextContent('Layout');
  expect(selected()).toHaveFocus();
  current.mockClear();
  hooks.render();
  expect(current).not.toHaveBeenCalled();
});

it('accepts a TokenField suggestion before Angular renders the updated query', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const sam = {
    name: 'Sam',
    email: 'sam@example.org',
    team: 'Design',
    id: 'sam'
  };
  const query = signal('');
  const onChange = vi.fn();
  const options = () => ({
    value: [],
    query: query(),
    suggestions: query() ? [sam] : [],
    onQueryChange: (next: string) => query.set(next),
    onChange
  });
  host.innerHTML = renderControl(document, mountTokenField, options());
  connectHydratedControl(
    signal(new ElementRef(host)),
    mountTokenField,
    options
  );
  hooks.render();
  onTestFinished(() => {
    hooks.destroy();
    host.remove();
  });
  const input = host.querySelector('input');
  if (!input) throw new Error('Missing TokenField.');
  input.focus();
  input.value = 'Sam';
  input.dispatchEvent(new Event('input'));
  for (const key of ['ArrowDown', 'Enter'])
    input.dispatchEvent(new KeyboardEvent('keydown', { key }));
  expect(onChange).toHaveBeenCalledWith([sam]);
  expect(input).toHaveValue('');
});

it('applies each Angular VersionCompare step before the next button click', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const reveal = signal(50);
  const side = { width: 100, height: 100, alt: 'Proof' };
  const options = () => ({
    before: { ...side, label: 'Before', src: 'first.png' },
    after: { ...side, label: 'After', src: 'second.png' },
    description: 'Updated proof',
    reveal: reveal(),
    onRevealChange: (next: number) => reveal.set(next)
  });
  host.innerHTML = renderControl(document, mountVersionCompare, options());
  connectHydratedControl(
    signal(new ElementRef(host)),
    mountVersionCompare,
    options
  );
  hooks.render();
  onTestFinished(() => {
    hooks.destroy();
    host.remove();
  });
  const increase = [...host.querySelectorAll('button')].find(
    button => button.textContent === '+'
  );
  increase?.click();
  increase?.click();
  expect(reveal()).toBe(60);
  expect(host.querySelector('input')?.valueAsNumber).toBe(60);
});
