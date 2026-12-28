import type { AdapterOptions, MountControl } from './common/adapters/control';

// Accept ordinary HTML content. Element names such as script and style
// change how the parser treats text, even when it came from textContent.
const tags = new Set(
  (
    'a abbr address article aside b bdi bdo blockquote br button caption cite code col colgroup ' +
    'data datalist dd del details dfn dialog div dl dt em fieldset figcaption figure footer ' +
    'h1 h2 h3 h4 h5 h6 header hgroup hr i img input ins kbd label legend li main mark menu ' +
    'meter nav ol optgroup option output p picture pre progress q rp rt ruby s samp section ' +
    'select small span strong sub summary sup table tbody td textarea tfoot th thead time tr ' +
    'u ul var wbr'
  ).split(' ')
);

function checkURL(name: string, value: string) {
  const { protocol } = new URL(value, 'https://kit95.invalid/');
  if (protocol === 'http:' || protocol === 'https:') return;
  if (name === 'href' && (protocol === 'mailto:' || protocol === 'tel:'))
    return;
  throw new TypeError('Unsupported URL protocol for ' + name);
}

function checkMarkup(host: HTMLElement) {
  const walker = host.ownerDocument.createTreeWalker(host);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === 3) continue;
    if (node.nodeType !== 1)
      throw new TypeError('Use HTML elements and text for server content.');
    const element = node as Element;
    if (
      element.namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
      !tags.has(element.localName)
    )
      throw new TypeError('Unsupported server element ' + element.localName);
    for (const attr of element.attributes) {
      const name = attr.name.toLowerCase();
      if (
        attr.namespaceURI ||
        !/^[a-z][\w.-]*$/.test(name) ||
        name.startsWith('on') ||
        ['is', 'srcdoc', 'srcset'].includes(name)
      )
        throw new TypeError('Unsupported server attribute ' + name);
      if (['href', 'src', 'formaction', 'cite', 'background'].includes(name))
        checkURL(name, attr.value);
      if (name === 'ping')
        for (const url of attr.value.split(/\s+/)) checkURL(name, url);
    }
  }
}

function prepareFields(host: HTMLElement) {
  // The parser consumes the first newline in these elements.
  for (const field of host.querySelectorAll('textarea, pre'))
    if (field.firstChild?.nodeValue?.startsWith('\n')) field.prepend('\n');

  for (const input of host.querySelectorAll('input')) {
    if (input.type === 'file') input.removeAttribute('value');
    if (input.type === 'range') input.defaultValue = input.value;
    if (
      input.matches(
        '.kit95-color-input__input, .kit95-slider[data-step] > .kit95-slider-input'
      )
    ) {
      input.setAttribute('data-kit95-native-preview', '');
      input.removeAttribute('aria-valuenow');
    }
  }
  for (const button of host.querySelectorAll(
    'button[data-number-input-action]'
  ))
    button.setAttribute('disabled', '');
}

/** Render a DOM adapter in an isolated HTML document supplied by the server. */
export function renderControl<Mount extends MountControl<never>>(
  document: Document,
  mount: Mount,
  options: AdapterOptions<Mount>
): string;
export function renderControl<Options>(
  document: Document,
  mount: MountControl<Options>,
  options: Options
): string {
  const host = document.createElement('div');
  const control = mount(host, options);
  try {
    checkMarkup(host);
    prepareFields(host);
    return host.innerHTML;
  } finally {
    control.destroy();
  }
}
