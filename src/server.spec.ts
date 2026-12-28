import { mountAnchor } from './Anchor/dom';
import { mountButton } from './Button/dom';
import { mountColorInput } from './ColorInput/dom';
import { mountFrame } from './Frame/dom';
import { hydrateControl } from './hydrate';
import { mountNumberInput } from './NumberInput/dom';
import { mountSelectNative } from './Select/dom';
import { renderControl } from './server';
import { mountSlider } from './Slider/dom';
import { mountTabs } from './Tabs/dom';
import { mountTextInput } from './TextInput/dom';

function setup() {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  return form;
}

it('escapes labels and attributes and leaves handlers out of HTML', () => {
  const text = '<b>" & </b>';
  const host = setup();
  const onClick = vi.fn();
  const options = {
    href: '#print?a=1&b=2',
    title: text,
    children: text,
    onClick
  };
  host.innerHTML = renderControl(document, mountAnchor, options);
  const link = host.querySelector('a');
  expect(link).toHaveTextContent(text);
  expect(link).toHaveAttribute('title', text);
  expect(link).toHaveAttribute('href', options.href);
  expect(link).not.toHaveAttribute('onclick');
  expect(host.querySelector('b')).toBeNull();
  const control = hydrateControl(host, mountAnchor, options);
  link?.dispatchEvent(new MouseEvent('click'));
  expect(onClick).toHaveBeenCalledOnce();
  control.destroy();
  link?.dispatchEvent(new MouseEvent('click'));
  expect(onClick).toHaveBeenCalledOnce();
});

it('checks URLs and rejects executable content, even inside supplied children', () => {
  const link = '   java\nscript:alert(1)';
  expect(() =>
    renderControl(document, mountButton, { formAction: link })
  ).toThrow(/URL/);
  expect(() => renderControl(document, mountAnchor, { href: link })).toThrow(
    /URL/
  );
  expect(() =>
    renderControl(document, mountFrame, { as: 'script', children: 'alert(1)' })
  ).toThrow(/element/);
  const image = document.createElement('img');
  image.setAttribute('onerror', 'alert(1)');
  const ref = vi.fn();
  expect(() =>
    renderControl(document, mountFrame, { children: image, ref })
  ).toThrow(/attribute/);
  expect(ref).toHaveBeenLastCalledWith(null);
  expect(() =>
    renderControl(document, mountFrame, {
      children: document.createComment('--><script>')
    })
  ).toThrow(/text/);
});

it('preserves a leading newline, a backward selection and the native reset default', () => {
  const host = setup();
  const options = {
    name: 'notes',
    multiline: true,
    defaultValue: '\n</textarea><img src="bad">'
  };
  host.innerHTML = renderControl(document, mountTextInput, options);
  expect(host.querySelector('img')).toBeNull();
  expect(new FormData(host).get('notes')).toBe(options.defaultValue);
  const input = host.querySelector('textarea');
  if (!input) throw new Error('Missing textarea.');
  input.value = 'Draft';
  input.focus();
  input.setSelectionRange(1, 4, 'backward');
  const control = hydrateControl(host, mountTextInput, options);
  control.update({ ...options, rows: 4 });
  expect(host.querySelector('textarea')).toBe(input);
  expect(input).toHaveFocus();
  expect(input.selectionStart).toBe(1);
  expect(input.selectionEnd).toBe(4);
  expect(input.selectionDirection).toBe('backward');
  expect(new FormData(host).get('notes')).toBe('Draft');
  control.destroy();
  expect(input).toHaveValue('Draft');
  const again = hydrateControl(host, mountTextInput, {
    ...options,
    value: 'App'
  });
  expect(input).toHaveValue('App');
  again.destroy();
  host.reset();
  expect(input).toHaveValue(options.defaultValue);
});

it('keeps the submitted native picker values until the form resets', () => {
  const form = setup();
  const number = { name: 'copies', defaultValue: 3 };
  const color = { name: 'ink', defaultValue: '#112233' };
  const range = { name: 'size', defaultValue: 25 };
  const paper = {
    name: 'paper',
    defaultValue: 'a',
    options: [{ value: 'a' }, { value: 'b' }]
  };
  function add(html: string) {
    const host = form.appendChild(document.createElement('div'));
    host.innerHTML = html;
    return host;
  }
  const copies = add(renderControl(document, mountNumberInput, number));
  const ink = add(renderControl(document, mountColorInput, color));
  const size = add(renderControl(document, mountSlider, range));
  const sheets = add(renderControl(document, mountSelectNative, paper));
  const fields = [
    ...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      'input,select'
    )
  ];
  expect(form.querySelectorAll('[data-kit95-native-preview]')).toHaveLength(2);
  expect(copies.querySelectorAll('button:disabled')).toHaveLength(2);
  const values = () => [...new FormData(form).values()];
  const initial = ['3', '#112233', '25', 'a'];
  expect(values()).toEqual(initial);
  const edits = ['7', '#ff0022', '45', 'b'];
  for (const [index, field] of fields.entries())
    field.value = edits[index] ?? '';
  const controls = [
    hydrateControl(copies, mountNumberInput, number),
    hydrateControl(ink, mountColorInput, color),
    hydrateControl(size, mountSlider, range),
    hydrateControl(sheets, mountSelectNative, paper)
  ];
  expect(values()).toEqual(edits);
  expect(fields.every(field => field.isConnected)).toBe(true);
  expect(form.querySelector('[data-kit95-native-preview]')).toBeNull();
  expect(copies.querySelectorAll('button:disabled')).toHaveLength(0);
  form.reset();
  expect(values()).toEqual(initial);
  controls.forEach(binding => binding.destroy());
  expect(form.querySelectorAll('[data-kit95-native-preview]')).toHaveLength(2);
  expect(copies.querySelectorAll('button:disabled')).toHaveLength(2);
});

it('attaches once, transfers tab focus and returns the original markup on destroy', () => {
  const host = setup();
  const options = {
    ariaLabel: 'Printer',
    items: [
      { value: 'a', label: 'Paper', panel: 'Letter' },
      { value: 'b', label: 'Quality', panel: 'Fine' }
    ]
  };
  host.innerHTML = renderControl(document, mountTabs, options);
  const root = host.firstElementChild;
  host.querySelector('button')?.focus();
  const control = hydrateControl(host, mountTabs, options);
  expect(host.querySelector('button')).toHaveFocus();
  expect(host.querySelectorAll('[role=tab]')).toHaveLength(2);
  expect(() => hydrateControl(host, mountTabs, options)).toThrow(/dedicated/);
  host.querySelectorAll('button')[1]?.click();
  expect(host.querySelector('[role=tabpanel]:not([hidden])')).toHaveTextContent(
    'Fine'
  );
  control.destroy();
  control.destroy();
  expect(host.firstElementChild).toBe(root);
  expect(host.querySelector('[role=tabpanel]:not([hidden])')).toHaveTextContent(
    'Letter'
  );
});

it('does not send focus to a different tab when the client reorders the items', () => {
  const host = setup();
  const options = {
    ariaLabel: 'Printer',
    items: [
      { value: 'a', label: 'Paper', panel: 'Letter' },
      { value: 'b', label: 'Quality', panel: 'Fine' }
    ]
  };
  host.innerHTML = renderControl(document, mountTabs, options);
  host.querySelector('button')?.focus();
  const control = hydrateControl(host, mountTabs, {
    ...options,
    items: options.items.toReversed()
  });
  expect(host.querySelector('button')).not.toHaveFocus();
  control.destroy();
});

it('can try again after a failing mount and preserves framework boundary comments', () => {
  const host = setup();
  const start = document.createComment('start');
  const end = document.createComment('end');
  host.innerHTML = renderControl(document, mountFrame, {
    children: 'Original'
  });
  host.prepend(start);
  host.append(end);
  const root = host.firstElementChild;
  expect(() =>
    hydrateControl(
      host,
      (element: HTMLElement, _: object) => {
        element.append(document.createElement('span'));
        throw new Error('Stopped');
      },
      {}
    )
  ).toThrow('Stopped');
  expect(host.childElementCount).toBe(1);
  const control = hydrateControl(host, mountFrame, { children: 'Current' });
  expect(host.firstChild).toBe(start);
  expect(host.lastChild).toBe(end);
  expect(host).toHaveTextContent('Current');
  control.destroy();
  expect(host.firstChild).toBe(start);
  expect(host.lastChild).toBe(end);
  expect(host.firstElementChild).toBe(root);
});
