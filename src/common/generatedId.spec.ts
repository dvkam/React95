import { fireEvent, within } from '@testing-library/react';

import { mountSelect } from '../Select/dom';
import { mountTabs } from '../Tabs/dom';
import { mountTokenField } from '../TokenField/dom';

// A separate bundle loads fresh copies of the DOM modules.
vi.resetModules();
const select = await import('../Select/dom');
const tabs = await import('../Tabs/dom');
const tokens = await import('../TokenField/dom');

it('links labels after a host moves from a template into the page', () => {
  const page = document.body.appendChild(document.createElement('main'));
  onTestFinished(() => page.remove());
  const direct = document.createElement('section');
  const template = document.createElement('template');
  const child = template.content.appendChild(document.createElement('section'));
  const opts = {
    query: '',
    value: [],
    suggestions: [],
    onChange: vi.fn(),
    onQueryChange: vi.fn()
  };
  const first = mountTokenField(direct, opts);
  const second = tokens.mountTokenField(child, opts);
  onTestFinished(() => {
    first.destroy();
    second.destroy();
  });
  page.append(direct, template.content);
  expect(child.querySelector('label')?.control).toBe(
    child.querySelector('input')
  );
});

it('links labels, tabs and late menus within each app when two bundles mount offscreen', () => {
  expect(tokens.mountTokenField).not.toBe(mountTokenField);
  const page = document.body.appendChild(document.createElement('main'));
  onTestFinished(() => page.remove());
  const hosts = [
    { mountSelect, mountTabs, mountTokenField },
    { ...select, ...tabs, ...tokens }
  ].map(kit => {
    const host = document.createElement('section');
    const people = kit.mountTokenField(host, {
      query: '',
      value: [],
      suggestions: [],
      onChange: vi.fn(),
      onQueryChange: vi.fn()
    });
    const settings = kit.mountTabs(host, {
      ariaLabel: 'Settings',
      items: [{ value: 'files', label: 'Files', panel: 'Folders' }]
    });
    const paper = kit.mountSelect(host, {
      ariaLabel: 'Paper',
      role: 'combobox',
      options: [{ value: 'a4', label: 'A4' }]
    });
    onTestFinished(() => {
      people.destroy();
      settings.destroy();
      paper.destroy();
    });
    return host;
  });
  page.append(...hosts);
  const target = (control: Element, attribute: string) =>
    document.getElementById(control.getAttribute(attribute) ?? '');
  for (const host of hosts) {
    const ui = within(host);
    const label = host.querySelector('label');
    const people = host.querySelector('input[type=text]');
    expect(label?.control).toBe(people);
    const tab = ui.getByRole('tab');
    expect(target(tab, 'aria-controls')).toBe(ui.getByRole('tabpanel'));
    const trigger = ui.getByRole('combobox', { name: 'Paper' });
    fireEvent.keyDown(trigger, { key: ' ' });
    expect(target(trigger, 'aria-controls')).toBe(
      ui.getByRole('listbox', { name: 'Paper' })
    );
    expect(target(trigger, 'aria-activedescendant')).toBe(
      ui.getByRole('option', { name: 'A4' })
    );
  }
});

it('keeps new IDs separate from older releases and respects an explicit tab prefix', () => {
  const host = document.createElement('div');
  const opts = {
    ariaLabel: 'Settings',
    items: [{ value: 'a', label: 'A', panel: 'First' }]
  };
  const tab = mountTabs(host, opts);
  onTestFinished(() => tab.destroy());
  const trigger = within(host).getByRole('tab');
  expect(trigger.id).not.toMatch(/^kit95-tabs-\d+-tab-0$/);
  tab.update({ ...opts, idPrefix: 'print' });
  expect(trigger.id).toBe('print-tab-0');
  expect(trigger).toHaveAttribute('aria-controls', 'print-panel-0');
});

it('keeps panels linked when moving live controls between frame documents', () => {
  function frame() {
    const iframe = document.body.appendChild(document.createElement('iframe'));
    onTestFinished(() => iframe.remove());
    const page = iframe.contentDocument;
    if (!page) throw new Error('Expected an iframe document');
    const host = page.body.appendChild(page.createElement('section'));
    const control = mountTabs(host, {
      ariaLabel: 'Print',
      items: [{ value: 'files', label: 'Files', panel: 'Folders' }]
    });
    onTestFinished(() => control.destroy());
    return host;
  }
  const first = frame();
  const second = frame();
  const page = first.ownerDocument;
  page.body.append(second);
  const tab = second.querySelector('[role=tab]');
  expect(page.getElementById(tab?.getAttribute('aria-controls') ?? '')).toBe(
    second.querySelector('[role=tabpanel]')
  );
});
