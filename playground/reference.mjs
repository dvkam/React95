import {
  applyDisplay,
  defaults,
  readPreferences,
  savePreferences,
  watchPreferences
} from './src/preferences';

const $ = id => document.getElementById(id);
const picker = $('adapter-demo'),
  app = $('app'),
  prefer = $('prefer'),
  sizes = document.querySelector('.pg-adapter-sizes');
const media = matchMedia('(max-width:670px)');
function resize() {
  picker.size = media.matches ? 1 : 15;
}
resize();
media.addEventListener('change', resize);

let settings = readPreferences();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
function apply() {
  const { strongFocus, reduceMotion, startAtExample } = settings;
  const frame = $('screen').querySelector('iframe');
  const root = frame?.contentDocument?.documentElement;
  applyDisplay(
    document.documentElement,
    strongFocus,
    reduceMotion || motion.matches
  );
  if (root) applyDisplay(root, strongFocus, reduceMotion || motion.matches);
  if (frame?.hasAttribute('src') && picker.value !== 'artwork')
    $('open').href = frame.src + (startAtExample ? '#example' : '');
  $('system').hidden = !motion.matches;
  for (const key of Object.keys(defaults)) $(key).checked = settings[key];
}
function change(next) {
  settings = next;
  savePreferences(next);
  apply();
}
for (const key of Object.keys(defaults)) {
  $(key).onchange = () => change({ ...settings, [key]: $(key).checked });
}
watchPreferences(next => {
  settings = next;
  apply();
});
motion.addEventListener('change', apply);
$('access').onclick = () => {
  $('access').focus();
  $('settings').showModal();
};
$('done').onclick = () => $('settings').close();
$('reset').onclick = () => change(defaults);
$('skip').onclick = () => picker.focus();
apply();
function note(text, important = false) {
  const message = $('message');
  message.setAttribute(
    'aria-live',
    settings.quietStatus && !important ? 'off' : 'polite'
  );
  message.textContent = text;
}
const format = n => Number(n).toLocaleString('en-US');
function showSizes(data) {
  const nums = sizes.querySelectorAll('strong');
  nums[0].textContent = format(data.gzip);
  nums[1].textContent = format(data.br);
  sizes.hidden = false;
}
let revision = 0,
  paths = [],
  current = '';
async function show() {
  const stamp = ++revision;
  const slug = picker.value,
    title = picker.selectedOptions[0].textContent,
    adapter = app.value,
    base = adapter.toLowerCase(),
    data = picker.selectedOptions[0].dataset;
  const live = 'catalog/' + base + '/',
    eligible = !!data.gzip,
    offline = prefer.value === 'static' && eligible,
    deferred = prefer.value === 'source';
  const artwork = slug === 'artwork' ? __KIT95_ARTWORK__[base] : undefined;
  const mode = offline ? 'Static HTML' : adapter;
  const file = 'catalog/offline/' + slug + '.html';
  $('stage').hidden = !slug;
  $('home').hidden = !!slug;
  const screen = $('screen'),
    restart = $('restart');
  screen.replaceChildren();
  screen.hidden = deferred;
  restart.textContent = deferred ? 'Run example' : 'Reset example';
  restart.onclick = show;
  sizes.hidden = true;
  $('file').replaceChildren();
  $('file').hidden = offline;
  $('copy').disabled = true;
  $('source').value = '';
  if (!slug) {
    note('Ready');
    return;
  }
  if (location.protocol === 'file:') {
    note(
      'Open this folder through a local HTTP server. See the playground guide.'
    );
    return;
  }
  $('mode').textContent = mode + (deferred ? ' source' : ' preview');
  const url = artwork?.url ?? (offline ? file : live + slug + '.html');
  $('open').href = url;
  $('download').hidden = !eligible;
  $('download').href = file;
  $('download').download = slug + '.html';
  $('foot').textContent = offline
    ? 'The size includes the complete HTML file and its styles.'
    : 'Run the example or open it in a new tab to load the preview.';
  const ext = base === 'angular' ? 'ts' : base === 'svelte' ? 'svelte' : 'js';
  paths = artwork
    ? artwork.files.map(file => 'sources/' + file)
    : offline
      ? [file]
      : [
          live + 'source/' + title + '.' + ext,
          'catalog/styles/' + slug + '.css'
        ];
  for (const label of artwork?.files ?? ['Code', 'CSS'])
    $('file').add(new Option(label));
  current = title + ' | ' + mode;
  const iframe = document.createElement('iframe');
  iframe.title = mode + ' ' + title;
  note('Opening ' + title);
  iframe.addEventListener('load', () => {
    if (stamp === revision) apply();
  });
  if (!offline) {
    iframe.onload = () => {
      if (
        stamp === revision &&
        iframe.contentDocument?.documentElement.dataset.gzip
      )
        showSizes(iframe.contentDocument.documentElement.dataset);
    };
    const run = () => {
      screen.hidden = false;
      $('mode').textContent = mode + ' preview';
      if (artwork) showSizes(artwork);
      $('foot').textContent = artwork
        ? 'The size includes HTML, JavaScript and CSS before caching. The source viewer is separate.'
        : 'The size includes JavaScript and CSS before caching. The HTML and source viewer are separate.';
      restart.textContent = 'Reset example';
      // A reset can reload the frame without fetching the source again.
      restart.onclick = () => {
        iframe.src = url;
      };
      iframe.src = $('open').href;
      screen.append(iframe);
      apply();
    };
    if (deferred) restart.onclick = run;
    else run();
  }
  const html = await load(paths[0], offline, stamp);
  if (offline && stamp === revision && html) {
    iframe.sandbox = 'allow-same-origin';
    iframe.srcdoc = html.replace('<head>', '<head><base href="about:srcdoc">');
    screen.append(iframe);
    showSizes(data);
  }
}
async function load(path, html, stamp) {
  const source = $('source');
  source.setAttribute('aria-label', 'Source for ' + path);
  source.value = '';
  $('copy').disabled = true;
  try {
    const res = await fetch(path + (html ? '' : '.txt'));
    if (!res.ok) throw Error('Source unavailable');
    const code = await res.text();
    if (stamp !== revision || path !== paths[$('file').selectedIndex]) return;
    source.value = code;
    $('copy').disabled = false;
    note(current);
    return code;
  } catch {
    if (stamp === revision && path === paths[$('file').selectedIndex])
      note('Could not read the file. Reload the page to try again.', true);
  }
}
function navigate() {
  const path = '#' + app.value + '/' + prefer.value + '/' + picker.value;
  if (location.hash !== path) location.hash = path;
  else void show();
}
function restore() {
  const [name, mode, slug] = location.hash.slice(1).split('/');
  app.value = name || 'HTML';
  if (app.selectedIndex < 0) app.selectedIndex = 0;
  prefer.value = mode === 'live' || mode === 'source' ? mode : 'static';
  picker.value = slug || '';
  if (picker.selectedIndex < 0) picker.selectedIndex = 0;
  void show();
}
for (const el of [app, picker, prefer]) el.onchange = navigate;
$('file').onchange = () =>
  load(paths[$('file').selectedIndex], false, revision);
$('copy').onclick = async () => {
  const code = $('source'),
    stamp = revision,
    value = code.value;
  try {
    await navigator.clipboard.writeText(value);
    if (stamp === revision && code.value === value)
      note('Copied ' + current, true);
  } catch {
    if (stamp !== revision || code.value !== value) return;
    code.select();
    note('Press Control+C or Command+C to copy.', true);
  }
};
for (const button of document.querySelectorAll('[data-start]'))
  button.onclick = () => {
    picker.value = button.dataset.start;
    picker.focus();
    navigate();
  };
addEventListener('hashchange', restore);
$('shell').hidden = false;
restore();
