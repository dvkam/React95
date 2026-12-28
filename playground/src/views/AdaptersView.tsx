import {
  Button,
  Checkbox,
  Frame,
  GroupBox,
  SelectNative,
  Tab,
  TabBody,
  Tabs,
  themeToCssVariables
} from 'kit95';
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { PreviewPreferences } from '../components/Accessibility';
import { getThemeByKey, type ThemeKey } from '../themes';

import focusCss from '../focus.css?inline';

const apps = [
  { id: 'html', name: 'HTML', files: ['controls/main.ts'] },
  { id: 'react', name: 'React', files: ['controls/main.tsx'] },
  { id: 'vue', name: 'Vue', files: ['src/Artwork.vue', 'src/controls.ts'] },
  {
    id: 'angular',
    name: 'Angular',
    files: ['src/controls.ts', 'src/controls.css']
  },
  { id: 'solid', name: 'Solid', files: ['src/controls.tsx'] },
  {
    id: 'svelte',
    name: 'Svelte',
    files: ['src/Artwork.svelte', 'src/controls.ts']
  }
] as const;
const ticket = { id: 'ticket', name: 'Print ticket' } as const;
const standalone = { id: 'offline', name: 'Static HTML', files: [] } as const;
type App = (typeof apps)[number] | typeof ticket | typeof standalone;
type Preview = { url: string; gzip: number; br: number };
type Demo = { slug: string; name: string; offline?: Preview };
declare const __KIT95_CATALOG__: Demo[];
const catalog =
  typeof __KIT95_CATALOG__ === 'undefined' ? [] : __KIT95_CATALOG__;
declare const __KIT95_ADAPTERS__: Record<App['id'], Preview>;
const previews =
  typeof __KIT95_ADAPTERS__ === 'undefined' ? undefined : __KIT95_ADAPTERS__;
const sources = import.meta.glob<string>(
  [
    '../../../examples/html/ticket.{mjs,css}',
    '../../../examples/*/controls/index.html',
    '../../../examples/*/controls/main.{ts,tsx}',
    '../../../examples/*/src/Artwork.{vue,svelte}',
    '../../../examples/*/src/controls.{ts,tsx,css}',
    '../../../examples/shared/{artwork.css,artwork.ts,print.ts,people.ts}'
  ],
  { query: '?raw', import: 'default' }
);

function Source({
  file,
  files,
  setFile,
  onRead
}: {
  file: string;
  files: string[];
  setFile: (path: string) => void;
  onRead: ((text: string) => void) | undefined;
}) {
  const [loaded, setLoaded] = useState<{
    file: string;
    code?: string;
    message?: string;
  }>();
  const { code, message } = loaded?.file === file ? loaded : {};
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        let text: string;
        if (file.startsWith('catalog/')) {
          const response = await fetch(
            './' + file + (file.endsWith('.html') ? '' : '.txt')
          );
          if (!response.ok) throw new Error('Missing example');
          text = await response.text();
        } else {
          const read = sources['../../../examples/' + file];
          if (!read) throw new Error('Missing source file');
          text = await read();
        }
        if (active) {
          setLoaded({ file, code: text });
          onRead?.(text);
        }
      } catch {
        if (active)
          setLoaded({
            file,
            message: 'Could not load this file. Reload the page to try again.'
          });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [file, onRead]);
  async function copy() {
    const target = box.current;
    if (!code || !target) return;
    try {
      await navigator.clipboard.writeText(code);
      if (box.current === target)
        setLoaded({ file, code, message: 'Copied ' + file });
    } catch {
      if (box.current !== target) return;
      target.focus();
      target.select();
      setLoaded({
        file,
        code,
        message: 'Source selected. Use your keyboard to copy it.'
      });
    }
  }
  return (
    <>
      <div className='pg-adapter-bar'>
        <SelectNative
          className='pg-adapter-selector'
          aria-label='Example file'
          options={files.map(path => ({
            value: path,
            label: path.startsWith('catalog/')
              ? (path.split('/').pop() ?? path)
              : path
          }))}
          value={file}
          onChange={({ value }) => setFile(value)}
        />

        <Button
          size='sm'
          disabled={!code}
          onClick={() => {
            void copy();
          }}
        >
          Copy file
        </Button>
      </div>
      <Frame variant='field' className='pg-adapter-screen'>
        <textarea
          key={file}
          readOnly
          spellCheck={false}
          ref={box}
          aria-label={'Source for ' + file}
          value={code ?? (message ? '' : 'Loading source...')}
        />
      </Frame>
      <div className='pg-adapter-note' role='status'>
        {message || (code ? code.trimEnd().split('\n').length + ' lines' : '')}
      </div>
    </>
  );
}

function AppPanel({
  app,
  demo,
  themeKey
}: {
  app: App;
  demo: Demo | undefined;
  themeKey: ThemeKey;
}) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const { strongFocus, reduceMotion, startAtExample } =
    useContext(PreviewPreferences);
  const [assets, setAssets] = useState<Pick<Preview, 'gzip' | 'br'>>();
  function loaded() {
    applyTheme();
    const data = iframe.current?.contentDocument?.documentElement.dataset;
    if (demo && data?.['component'] === demo.slug && data['gzip'] && data['br'])
      setAssets({ gzip: Number(data['gzip']), br: Number(data['br']) });
  }
  // A new URL would remount the app and discard edits. The packed previews
  // share this page's origin and already include the control styles.
  const applyTheme = useCallback(() => {
    const root = iframe.current?.contentDocument?.documentElement;
    if (!root) return;
    root.toggleAttribute('data-kit95-reduced-motion', reduceMotion);
    const doc = root.ownerDocument;
    const outline = doc.getElementById('pg-focus');
    if (strongFocus && !outline) {
      const style = doc.createElement('style');
      style.id = 'pg-focus';
      style.textContent = focusCss;
      doc.head.append(style);
    } else if (!strongFocus) outline?.remove();
    const theme = getThemeByKey(themeKey);
    root.dataset['kit95Theme'] = theme.name;
    for (const [name, color] of Object.entries(themeToCssVariables(theme))) {
      root.style.setProperty(name, color);
    }
  }, [themeKey, strongFocus, reduceMotion]);
  useLayoutEffect(applyTheme, [applyTheme]);
  const ext =
    app.id === 'svelte' ? 'svelte' : app.id === 'angular' ? 'ts' : 'js';
  const base = 'catalog/' + app.id + '/';
  const offline = demo?.offline
    ? 'catalog/offline/' + demo.slug + '.html'
    : undefined;
  const [markup, setMarkup] = useState('');
  // A fragment in srcDoc would otherwise navigate to the playground page.
  // Leave the downloaded file and source code untouched.
  const readMarkup = useCallback((html: string) => {
    setMarkup(html.replace('<head>', '<head><base href="about:srcdoc">'));
  }, []);
  const staticFile = app.id === 'offline' ? demo?.offline : undefined;
  const files =
    staticFile && offline
      ? [offline]
      : demo
        ? [
            base + 'source/' + demo.name + '.' + ext,
            'catalog/styles/' + demo.slug + '.css',
            ...(offline ? [offline] : [])
          ]
        : app.id === 'ticket'
          ? ['html/ticket.mjs', 'html/ticket.css']
          : [...app.files, 'controls/index.html']
              .map(path => app.id + '/' + path)
              .concat([
                'shared/artwork.ts',
                'shared/people.ts',
                'shared/print.ts',
                'shared/artwork.css'
              ]);
  const [file, setFile] = useState(files[0] ?? '');
  const [revision, setRevision] = useState(0);
  const preview = app.id === 'offline' ? staticFile : previews?.[app.id];
  const size = staticFile ?? (demo ? assets : preview);
  const url =
    staticFile?.url ??
    (demo ? './' + base + demo.slug + '.html' : preview?.url);
  return (
    <div className='pg-adapter-grid'>
      {preview ? (
        <GroupBox label={app.name + ' preview'}>
          <div className='pg-adapter-bar'>
            <a
              className='kit95-anchor'
              target='_blank'
              rel='noreferrer'
              href={
                demo && !staticFile && startAtExample ? url + '#example' : url
              }
            >
              {themeKey === 'original' ? 'Open in new tab' : 'Open original'}
            </a>
            {app.id === 'ticket' ? (
              <a className='kit95-anchor' href={url} download='ticket.html'>
                Download HTML
              </a>
            ) : (
              <Button size='sm' onClick={() => setRevision(n => n + 1)}>
                {staticFile ? 'Reset example' : 'Restart app'}
              </Button>
            )}
          </div>
          <Frame variant='field' className='pg-adapter-screen'>
            <iframe
              ref={iframe}
              onLoad={loaded}
              key={revision}
              title={
                app.id === 'ticket'
                  ? app.name
                  : `${app.name} ${demo?.name ?? 'Artwork'}`
              }
              src={staticFile ? undefined : url}
              srcDoc={staticFile ? markup : undefined}
              sandbox={staticFile ? 'allow-same-origin' : undefined}
            />
          </Frame>
          {themeKey !== 'original' && !staticFile && (
            <p className='pg-adapter-note'>
              To use this theme in your app, replace{' '}
              <code>kit95/themes/original.css</code> with{' '}
              <code>kit95/themes/{themeKey}.css</code>.
            </p>
          )}
          {app.id === 'ticket' ? (
            <p className='pg-adapter-note'>
              Download the original ticket to fill it in and print it offline.
              The file runs without JavaScript. Preview edits stay here.
            </p>
          ) : demo && !staticFile ? (
            <p className='pg-adapter-note'>
              Use the CSS file with the example. The page has a themed{' '}
              <code>&lt;app-root&gt;</code> host and an{' '}
              <code>&lt;output&gt;</code> for messages.
              {app.id === 'svelte'
                ? ' Mount the Svelte component inside the host.'
                : ''}
            </p>
          ) : null}
          {offline && demo && (
            <p className='pg-adapter-note'>
              <a
                className='kit95-anchor'
                href={'./' + offline}
                download={demo.slug + '.html'}
              >
                Download HTML
              </a>{' '}
              with the original colors and no JavaScript.
            </p>
          )}
          {size && (
            <>
              <p className='pg-adapter-note'>
                {staticFile
                  ? 'Compressed HTML including styles'
                  : demo
                    ? 'JavaScript and CSS including the framework, before caching'
                    : app.id === 'ticket'
                      ? 'Compressed HTML including styles'
                      : 'Compressed page including runtime, styles and HTML'}
              </p>
              <div className='pg-adapter-sizes'>
                <span>
                  gzip <strong>{size.gzip.toLocaleString('en-US')} B</strong>
                </span>
                <span>
                  Brotli <strong>{size.br.toLocaleString('en-US')} B</strong>
                </span>
              </div>
            </>
          )}
        </GroupBox>
      ) : (
        <GroupBox label={'Run ' + app.name + ' locally'}>
          <p>
            Start in the Kit95 checkout. Build the package, then start the{' '}
            {app.name} example.
          </p>
          <pre className='pg-code-block'>{`pnpm run build\ncd examples/${app.id}\npnpm install --frozen-lockfile\npnpm run build:controls`}</pre>
          <p>
            Serve{' '}
            <code>
              {app.id === 'angular' ? 'dist/controls/browser' : 'dist/controls'}
            </code>{' '}
            as the site root.
          </p>
          <p>
            To embed all six live apps, build the playground with the packed
            examples.
          </p>
          <pre className='pg-code-block'>
            {
              'cd ../..\npnpm run verify:package --examples ../kit95-apps\nnode scripts/build-adapter-playground.mjs ../kit95-apps'
            }
          </pre>
        </GroupBox>
      )}
      <GroupBox label='Source code'>
        <Source
          file={file}
          files={files}
          setFile={setFile}
          onRead={staticFile ? readMarkup : undefined}
        />
      </GroupBox>
    </div>
  );
}

export default function AdaptersView({ themeKey }: { themeKey: ThemeKey }) {
  const [active, setActive] = useState<(typeof apps)[number]['id']>('html');
  const [preferStatic, setPreferStatic] = useState(false);
  const [sample, setSample] = useState('artwork');
  const current = catalog.find(item => item.slug === sample);
  return (
    <div className='pg-adapters'>
      {catalog.length > 0 && (
        <div className='pg-adapter-picker'>
          <Checkbox
            label='Prefer static HTML'
            checked={preferStatic}
            onChange={event => setPreferStatic(event.currentTarget.checked)}
          />
          <label htmlFor='adapter-demo'>Example</label>
          <SelectNative
            id='adapter-demo'
            aria-label='Component example'
            value={sample}
            onChange={({ value }) => setSample(value)}
            options={[
              { value: 'artwork', label: 'Artwork • Full app' },
              { value: 'ticket', label: 'Print ticket' },
              ...catalog.map(({ name, slug }) => ({ value: slug, label: name }))
            ]}
          />
        </div>
      )}
      {preferStatic && current?.offline ? (
        <AppPanel
          key={sample}
          app={standalone}
          demo={current}
          themeKey={themeKey}
        />
      ) : sample === 'ticket' ? (
        <AppPanel app={ticket} demo={undefined} themeKey={themeKey} />
      ) : (
        <>
          <Tabs aria-label='Framework' value={active} onChange={setActive}>
            {apps.map(app => (
              <Tab
                key={app.id}
                id={'adapter-' + app.id}
                aria-controls={'example-' + app.id}
                value={app.id}
              >
                {app.name}
              </Tab>
            ))}
          </Tabs>
          {apps.map(app => (
            <TabBody
              key={app.id}
              id={'example-' + app.id}
              role='tabpanel'
              aria-labelledby={'adapter-' + app.id}
              hidden={active !== app.id}
            >
              {active === app.id && (
                <AppPanel
                  key={sample}
                  app={app}
                  demo={current}
                  themeKey={themeKey}
                />
              )}
            </TabBody>
          ))}
        </>
      )}
    </div>
  );
}
