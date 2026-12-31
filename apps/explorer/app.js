import { isComposing } from '../../internal/behavior/src/common/isComposing.ts';
import {
  applyDisplay,
  readPreferences,
  savePreferences,
  watchPreferences
} from '../../playground/src/preferences.ts';
import { comparisonCss } from './comparison.mjs';

const get = id => document.getElementById(id);
const filter = get('filter');
const list = get('controls');
list.prepend(list.querySelector('[data-slug=window]'));
const controls = Array.from(get('controls').querySelectorAll('a'));
const mobile = get('mobile');
const frameworks = new Map(
  [...get('adapters').children].map(a => [a.hash.slice(1), a])
);
const select = get('kit');
const contrast = get('contrast');
const source = get('source');
const docs = get('docs');
const file = get('file');
const grid = get('grid');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let preferences = readPreferences();

function apply(doc, kit) {
  applyDisplay(
    doc.documentElement,
    preferences.strongFocus,
    preferences.reduceMotion || motion.matches,
    kit
  );
}
function display(settings) {
  preferences = settings;
  get('strongFocus').checked = settings.strongFocus;
  get('startAtExample').checked = settings.startAtExample;
  get('reduceMotion').checked = settings.reduceMotion || motion.matches;
  get('reduceMotion').disabled = motion.matches;
  get('motionNote').hidden = !motion.matches;
  apply(document, 'kit95');
  for (const section of grid.querySelectorAll('section')) {
    const doc = section.querySelector('iframe').contentDocument;
    if (doc?.documentElement) apply(doc, section.dataset.kit);
  }
  updateExampleLink();
}
for (const key of ['strongFocus', 'reduceMotion', 'startAtExample']) {
  get(key).onchange = event => {
    const next = { ...preferences, [key]: event.currentTarget.checked };
    display(next);
    savePreferences(next);
  };
}
motion.onchange = () => display(preferences);
watchPreferences(display);
function updateExampleLink() {
  const link = get('open');
  if (!link.hasAttribute('href')) return;
  link.hash = current.contrast
    ? preferences.startAtExample
      ? 'example-contrast'
      : 'contrast'
    : preferences.startAtExample
      ? 'example'
      : '';
}

const titles = {
  kit95: ['Kit95', 'Windows 95'],
  kit2000: ['Kit2000', 'Windows 2000'],
  kitxp: ['KitXP', 'Windows XP'],
  kitvista: ['KitVista', 'Windows Vista Basic']
};
const notes = {
  anchor: 'Open the instructions without leaving the example.',
  'app-bar': 'Keep the current task visible at the edge of a window.',
  avatar: 'Use initials when a person has no profile picture.',
  button: 'Use Enter or Space to activate the focused button.',
  checkbox: 'Change the print setting with a click or the Space key.',
  'color-input': 'Choose an ink color in the browser’s native picker.',
  counter: 'Display a fixed value with a mechanical counter.',
  'date-picker':
    'Move by day with the arrow keys or by month with Page Up and Page Down.',
  'file-drop-field':
    'Choose a local file or drop it onto the field. Files stay in this tab.',
  'filter-bar': 'Change the active filters and review the selection.',
  frame: 'Give part of a window a raised or inset edge.',
  groupbox: 'Use a short legend to name a group of related controls.',
  handle: 'Mark a draggable edge. The application supplies the drag behavior.',
  hourglass: 'Indicate a wait. Reduced motion keeps the hourglass still.',
  'menu-list': 'Move between commands with the keyboard.',
  monitor: 'Place a short status message inside a desktop display.',
  'number-input':
    'Set the number of copies with the arrow keys or the stepper buttons.',
  'presence-group': 'Review the people who share a document.',
  'progress-bar': 'Compare how each kit shows the same amount of work.',
  radio: 'Choose a single value within a named group.',
  scrollview: 'Focus the panel and scroll through its contents.',
  select: 'Choose a paper size with the keyboard or pointer.',
  separator: 'Separate groups of commands without adding a label.',
  slider: 'Use the arrow keys for fine adjustments.',
  table: 'Read a list of documents arranged in columns.',
  tabs: 'Use the arrow keys to change the printer settings panel.',
  'text-input': 'Edit the field and compare the focus indicators.',
  'token-field':
    'Type Ada or Sam to find a person. Choose a suggestion to add a token.',
  toolbar: 'Group related commands on one row.',
  tooltip: 'Hover over the trigger or focus it with the keyboard.',
  'transfer-queue': 'Inspect the progress of a local file transfer.',
  'tree-view':
    'Expand a folder with the right arrow. Collapse it with the left arrow.',
  'version-compare': 'Move the divider to compare two versions of a ticket.',
  window: 'Choose paper and copies, then press Print for a local preview.'
};

for (const link of controls) {
  mobile.add(new Option(link.textContent, link.dataset.slug));
}
let matchTimer;
function search(announce = true) {
  clearTimeout(matchTimer);
  const query = filter.value.toLowerCase().replace(/[\s-]/g, '');
  let count = 0;
  for (const link of controls) {
    link.hidden = !link.textContent.toLowerCase().includes(query);
    if (!link.hidden) count++;
  }
  get('total').textContent = String(count);
  get('empty').hidden = count !== 0;
  if (!announce) return;
  const status = get('matches');
  const message = count
    ? count + (count === 1 ? ' match' : ' matches')
    : 'No matches';
  // Orca can drop queued counts while the user is typing.
  matchTimer = setTimeout(() => {
    if (status.textContent !== message) status.textContent = message;
  }, 300);
}
function clear() {
  filter.value = '';
  search();
  filter.focus();
}
get('reset').onclick = clear;
filter.oninput = event => search(!event.isComposing);
filter.onblur = () => clearTimeout(matchTimer);
filter.oncompositionend = () => search();
filter.onkeydown = event => {
  if (isComposing(event)) return;
  if (event.key === 'Escape') clear();
  if (event.key === 'Enter') {
    const first = controls.find(link => !link.hidden);
    if (first) {
      first.click();
      get('previews').focus();
    }
  }
};
document.addEventListener('keydown', event => {
  if (
    event.key === '/' &&
    !isComposing(event) &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !source.open &&
    !docs.open &&
    event.target !== filter &&
    filter.getClientRects().length
  ) {
    event.preventDefault();
    filter.focus();
    filter.select();
  }
});
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  get('previews').focus();
};
for (const button of document.querySelectorAll('.dismiss')) {
  button.onclick = () => button.closest('dialog').close();
}

let current;
function state() {
  const [component, adapter, kit, palette] = location.hash.slice(1).split('/');
  const item =
    controls.find(link => link.dataset.slug === component) ??
    controls.find(link => link.dataset.slug === 'window');
  return {
    component: item.dataset.slug,
    label: item.textContent,
    adapter: frameworks.has(adapter) ? adapter : 'html',
    kit: Object.hasOwn(titles, kit) ? kit : 'all',
    contrast: palette === 'contrast'
  };
}
function route(changes) {
  const next = { ...current, ...changes };
  return (
    '#' +
    [
      next.component,
      next.adapter,
      next.kit,
      ...(next.contrast ? ['contrast'] : [])
    ].join('/')
  );
}
// A browser can request srcdoc stylesheets before it sees the frame's
// base URL. Resolve the paths against the page that hosts the previews.
const directory = new URL('./', location.href).href;
function comparisonDocument({ markup, js, css }, id, high) {
  const theme = high ? 'highContrast' : 'original';
  const { start, content } = markup[id];
  return (
    start.replace('-theme="original"', '-theme="' + theme + '"') +
    '<base href="' +
    directory +
    current.adapter +
    '/">' +
    '<link rel="stylesheet" id="theme" href="' +
    directory +
    'styles/' +
    id +
    '-' +
    theme +
    '.css">' +
    '<style>' +
    comparisonCss(css, id) +
    '</style><link rel="stylesheet" href="' +
    directory +
    'preview.css">' +
    content +
    '<script type="module">' +
    js.map(row => row[id]).join('') +
    '</script></body></html>'
  );
}
// Keep the two most recent comparisons for Back and for side-by-side edits.
// A single-kit visit only requests the chosen document.
const recent = new Map();
function compare(path) {
  if (!recent.has(path)) {
    const request = read(path).then(text => JSON.parse(text));
    recent.set(path, request);
    request.catch(() => {
      if (recent.get(path) === request) recent.delete(path);
    });
    if (recent.size > 2) recent.delete(recent.keys().next().value);
  }
  return recent.get(path);
}

function setTheme(frame, id) {
  const doc = frame.contentDocument;
  const theme = current.contrast ? 'highContrast' : 'original';
  const link = doc?.getElementById('theme');
  const key = 'data-' + id + '-theme';
  if (!link || doc.documentElement.getAttribute(key) === theme) return;
  link.href = new URL(
    'styles/' + id + '-' + theme + '.css',
    location.href
  ).href;
  doc.documentElement.setAttribute(key, theme);
}
// Let tall controls expand the row. The page handles scrolling so keyboard
// users can reach every calendar day without scrolling inside a frame.
function fit() {
  let height = 0;
  for (const frame of grid.querySelectorAll('iframe')) {
    const root = frame.contentDocument?.querySelector('main');
    if (root) {
      const header = frame.closest('section').querySelector('header');
      height = Math.max(height, root.offsetHeight + header.offsetHeight + 22);
    }
  }
  grid.style.setProperty('--row', height + 'px');
}
function render() {
  clearTimeout(matchTimer);
  const previous = current;
  current = state();
  const { component, adapter, kit, label } = current;
  const framework = frameworks.get(adapter).textContent;
  mobile.value = component;
  contrast.checked = current.contrast;
  select.value = kit;
  document.title = label + ' · ' + framework + ' · Kit Explorer';
  document.querySelector('h1').textContent = label;
  get('description').textContent = notes[component];
  for (const [id, a] of frameworks) {
    a.href = route({ adapter: id });
    if (id === adapter) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  for (const a of controls) {
    const id = a.dataset.slug;
    a.href = route({ component: id });
    if (id === component) {
      a.setAttribute('aria-current', 'page');
      if (!filter.value && (!previous || previous.component !== id)) {
        const bounds = list.getBoundingClientRect();
        const rect = a.getBoundingClientRect();
        if (rect.top < bounds.top || rect.bottom > bounds.bottom)
          list.scrollTop += rect.top - bounds.top - 20;
      }
    } else a.removeAttribute('aria-current');
  }
  const kits = kit === 'all' ? Object.keys(titles) : [kit];
  grid.classList.toggle('single', kits.length === 1);
  grid.classList.toggle('dark', current.contrast);
  get('status').textContent =
    label +
    ' in ' +
    framework +
    ', ' +
    (kit === 'all' ? 'all four kits' : titles[kit][0]);
  const high = current.contrast;
  const same =
    previous?.adapter === adapter && previous.component === component;
  if (!same) grid.replaceChildren();
  for (const section of grid.querySelectorAll('section')) {
    if (!kits.includes(section.dataset.kit)) section.remove();
  }
  let group;
  for (const [index, id] of kits.entries()) {
    const [library, edition] = titles[id];
    let section = grid.querySelector('[data-kit="' + id + '"]');
    const path = adapter + '/' + id + '-' + component;
    const url = path + '.html' + (high ? '#contrast' : '');
    if (section) {
      setTheme(section.querySelector('iframe'), id);
    } else {
      section = get('card').content.firstElementChild.cloneNode(true);
      section.dataset.kit = id;
      section.querySelector('h2').textContent = library;
      section.querySelector('span').textContent = edition;
      const frame = document.createElement('iframe');
      frame.title = library + ' ' + label + ' in ' + framework;
      frame.onload = () => {
        setTheme(frame, id);
        const root = frame.contentDocument?.querySelector('main');
        if (root) apply(frame.contentDocument, id);
        if (root) new frame.contentWindow.ResizeObserver(fit).observe(root);
      };
      if (kit === 'all') group ??= compare(adapter + '/' + component + '.json');
      if (group)
        group
          .then(data => {
            if (frame.isConnected)
              frame.srcdoc = comparisonDocument(data, id, high);
          })
          .catch(() => {
            if (frame.isConnected) frame.src = url;
          });
      else frame.src = url;
      section.querySelector('.desktop').append(frame);
      grid.insertBefore(section, grid.children[index] ?? null);
    }
    const code = section.querySelector('.source');
    code.setAttribute('aria-label', 'View ' + library + ' code');
    code.onclick = () => showCode(id, path, url);
    const focus = section.querySelector('.focus');
    const action =
      kit === 'all' ? 'Expand ' + library : 'Compare all four kits';
    focus.setAttribute('aria-label', action);
    focus.title = action;
    focus
      .querySelector('use')
      .setAttribute('href', kit === 'all' ? '#expand' : '#window');
    focus.onclick = () => {
      location.hash = route({ kit: kit === 'all' ? id : 'all' });
    };
  }
  fit();
  if (source.open) source.close();
  if (docs.open) docs.close();
}
select.onchange = () => {
  location.hash = route({ kit: select.value });
};
mobile.onchange = () => {
  location.hash = route({ component: mobile.value });
};
contrast.onchange = () => {
  location.hash = route({ contrast: contrast.checked });
};
window.addEventListener('hashchange', render);

let files;
const snippet = source.querySelector('code');
function showFile() {
  get('copyStatus').textContent = '';
  snippet.textContent = files.get(file.value);
  snippet.parentElement.scrollTop = 0;
  snippet.parentElement.scrollLeft = 0;
}
file.onchange = showFile;
async function read(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Cannot open ' + url);
  return response.text();
}
let revision = 0;
async function showCode(id, path, url) {
  const request = ++revision;
  const { component, label, adapter } = current;
  get('heading').textContent = titles[id][0] + ' / ' + label;
  get('open').href = url;
  updateExampleLink();
  file.replaceChildren();
  snippet.textContent = 'Loading example…';
  get('copyStatus').textContent = '';
  get('copy').disabled = true;
  source.showModal();
  try {
    const [code, css] = await Promise.all([
      read(path + '.txt'),
      read('preview.css')
    ]);
    if (request !== revision) return;
    const theme = current.contrast ? 'highContrast' : 'original';
    const styles =
      component === 'window'
        ? ['window', 'button', 'number-input', 'select']
        : [component];
    const ext =
      adapter === 'svelte' ? 'svelte' : adapter === 'angular' ? 'ts' : 'js';
    const host = `<!doctype html>
<html lang="en" data-${id}-theme="${theme}" data-family="${component}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${label} | ${titles[id][0]}</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body style="--paper:var(--${id}-material);--ink:var(--${id}-material-text);--face:var(--${id}-font-family, Arial, sans-serif)">
<main>
  <h1>${label} example</h1>
  <app-root></app-root>${code.includes("querySelector('output')") && component !== 'window' ? '\n  <output></output>' : ''}
</main>
<script type="module" src="./${adapter === 'svelte' ? 'main.js' : (component === 'window' ? 'Print' : label) + '.' + ext}"></script>
</body></html>`;
    const name = component === 'window' ? 'Print' : label;
    files = new Map([
      [name + '.' + ext, code],
      ['index.html', host],
      [
        'styles.css',
        ['themes/' + theme, ...styles]
          .map(sheet => `@import '${id}/${sheet}.css';`)
          .join('\n') +
          '\n\n' +
          css
      ]
    ]);

    if (adapter === 'svelte')
      files.set(
        'main.js',
        `import { mount } from 'svelte';\nimport Demo from './${name}.svelte';\nmount(Demo, { target: document.querySelector('app-root') });`
      );
    for (const key of files.keys()) file.add(new Option(key, key));
    get('copy').disabled = false;
    showFile();
  } catch {
    if (request === revision)
      snippet.textContent =
        'Example files are unavailable. Serve this folder over HTTP and try again.';
  }
}
get('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(snippet.textContent);
    get('copyStatus').textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(snippet);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    get('copyStatus').textContent = 'Press Ctrl+C or Command+C to copy.';
  }
};
const versions = JSON.parse(get('versions').textContent);
get('guide').onclick = () => {
  const kit = current.kit === 'all' ? 'kit95' : current.kit;
  get('install').textContent = `pnpm run pack:kit ${kit} ../candidates
pnpm add /path/to/candidates/${kit}-${versions[kit]}.tgz`;
  docs.showModal();
};
display(preferences);
search(false);
render();
