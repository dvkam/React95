import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue';
import { renderToString } from 'vue/server-renderer';

import { renderSelectNative } from '../fields/server';
import type { SelectNativeOptions } from './domNative';
import { SelectNative as Client } from './vue';
import { SelectNative as Server } from './vueServer';

const sheets = {
  hydrate: true,
  name: 'sheets',
  ariaLabel: 'Sheets',
  multiple: true,
  required: true,
  defaultValue: ['map', 'ticket', 'old'],
  options: [
    { value: 'cover', label: 'Cover' },
    { label: 'Pages', options: [{ value: 'map' }, { value: 'ticket' }] },
    { label: 'Archive', disabled: true, options: [{ value: 'old' }] }
  ]
} as const;

function host() {
  const root = document.body.appendChild(document.createElement('main'));
  onTestFinished(() => root.remove());
  return root;
}

describe('Vue native select on Node', () => {
  it('only supplies a server field for an opted-in host without a slot', async () => {
    const field = h(Server, { options: { ...sheets, hydrate: false } });
    expect(await renderToString(field)).toBe('<div></div>');
    expect(await renderToString(h(Server, { options: {} }))).toBe(
      '<div></div>'
    );
    const authored = h(Server, { options: sheets }, () =>
      h('select', { name: 'authored' }, [h('option', null, 'Existing')])
    );
    expect(await renderToString(authored)).toBe(
      '<div><select name="authored"><option>Existing</option></select></div>'
    );
  });

  it('matches server groups, multiple defaults and disabled groups', async () => {
    const root = host();
    root.innerHTML = await renderToString(
      h('form', null, [h(Server, { options: sheets })])
    );
    const other = document.createElement('div');
    other.innerHTML = renderSelectNative(sheets);
    const form = root.querySelector('form');
    if (!form) throw new Error('Missing Vue form.');
    expect(form.firstElementChild).toEqual(other);
    expect(form.querySelector('optgroup[disabled] option')?.textContent).toBe(
      'old'
    );
    expect(
      Array.from(
        form.querySelectorAll('option:checked'),
        option => option.textContent
      )
    ).toEqual(['map', 'ticket', 'old']);
  });

  it('escapes labels and selects only the first matching duplicate', async () => {
    const unsafe = '<em>One & two</em>';
    const root = host();
    root.innerHTML = await renderToString(
      h(Server, {
        options: {
          hydrate: true,
          width: 180,
          style: { maxWidth: '260px' },
          id: 'format',
          'aria-invalid': true,
          'data-order': 2,
          'data-x onfocus': unsafe,
          name: 'format',
          form: 'print',
          defaultValue: 'a',
          options: [
            {
              label: unsafe,
              options: [
                { value: 'a', label: unsafe },
                { value: 'a', label: 'Alternate' }
              ]
            }
          ]
        }
      })
    );
    expect(root.querySelector('em')).toBeNull();
    expect(root.querySelector('optgroup')?.label).toBe(unsafe);
    expect(root.querySelector('option')?.textContent).toBe(unsafe);
    expect(root.querySelectorAll('option[selected]')).toHaveLength(1);
    expect(root.querySelector('select')?.selectedIndex).toBe(0);
    const field = root.querySelector('select');
    expect(field).toHaveAttribute('form', 'print');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAttribute('data-order', '2');
    expect(field).not.toHaveAttribute('onfocus');
    const frame = root.querySelector<HTMLElement>('.kit95-select');
    expect(frame?.style.width).toBe('180px');
    expect(frame?.style.maxWidth).toBe('260px');
  });

  it.each([
    ['browser', Client],
    ['Node', Server]
  ] as const)(
    'keeps the original select and early edits with the %s client',
    async (_, component) => {
      const root = host();
      const options = shallowRef<SelectNativeOptions>(sheets);
      root.innerHTML = await renderToString(h(Server, { options: sheets }));
      const field = root.querySelector('select');
      const cover = field?.options[0];
      if (!field || !cover) throw new Error('Missing server field.');
      field.value = 'cover';
      field.focus();
      const app = createSSRApp({
        render: () => h(component, { options: options.value })
      });
      app.mount(root);
      expect(root.querySelectorAll('select')).toHaveLength(1);
      expect(field).toHaveFocus();
      options.value = { ...sheets, options: sheets.options.toReversed() };
      await nextTick();
      expect(field.options[3]).toBe(cover);
      expect(field.selectedOptions).toHaveLength(1);
      expect(field.selectedOptions[0]).toBe(cover);
      app.unmount();
      expect(field.isConnected).toBe(false);
    }
  );

  it('still mounts on an empty host in a Node client test', () => {
    const root = host();
    const app = createApp({ render: () => h(Server, { options: sheets }) });
    app.mount(root);
    expect(root.querySelectorAll('select')).toHaveLength(1);
    app.unmount();
    expect(root).toBeEmptyDOMElement();
  });
});
