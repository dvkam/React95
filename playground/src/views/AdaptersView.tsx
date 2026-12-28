import {
  Button,
  Frame,
  GroupBox,
  SelectNative,
  Tab,
  TabBody,
  Tabs
} from 'kit95';
import { useEffect, useRef, useState } from 'react';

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
type App = (typeof apps)[number];
type Preview = { url: string; gzip: number; br: number };
type Demo = { slug: string; name: string };
declare const __KIT95_CATALOG__: Demo[];
const catalog =
  typeof __KIT95_CATALOG__ === 'undefined' ? [] : __KIT95_CATALOG__;
declare const __KIT95_ADAPTERS__: Record<App['id'], Preview>;
const previews =
  typeof __KIT95_ADAPTERS__ === 'undefined' ? undefined : __KIT95_ADAPTERS__;
const sources = import.meta.glob<string>(
  [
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
  setFile
}: {
  file: string;
  files: string[];
  setFile: (path: string) => void;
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
          const response = await fetch('./' + file + '.txt');
          if (!response.ok) throw new Error('Missing example');
          text = await response.text();
        } else {
          const read = sources['../../../examples/' + file];
          if (!read) throw new Error('Missing source file');
          text = await read();
        }
        if (active) setLoaded({ file, code: text });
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
  }, [file]);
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

function AppPanel({ app, demo }: { app: App; demo: Demo | undefined }) {
  const ext =
    app.id === 'svelte' ? 'svelte' : app.id === 'angular' ? 'ts' : 'js';
  const base = 'catalog/' + app.id + '/';
  const files = demo
    ? [
        base + 'source/' + demo.name + '.' + ext,
        'catalog/styles/' + demo.slug + '.css'
      ]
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
  const preview = previews?.[app.id];
  const url = demo ? './' + base + demo.slug + '.html' : preview?.url;
  return (
    <div className='pg-adapter-grid'>
      {preview ? (
        <GroupBox label={app.name + ' preview'}>
          <div className='pg-adapter-bar'>
            <a
              className='kit95-anchor'
              target='_blank'
              rel='noreferrer'
              href={url}
            >
              Open in new tab
            </a>
            <Button size='sm' onClick={() => setRevision(n => n + 1)}>
              Restart app
            </Button>
          </div>
          <Frame variant='field' className='pg-adapter-screen'>
            <iframe
              key={revision}
              title={`${app.name} ${demo?.name ?? 'Artwork'}`}
              src={url}
            />
          </Frame>
          {demo ? (
            <p className='pg-adapter-note'>
              Use the CSS file with the example. The page has a themed{' '}
              <code>&lt;app-root&gt;</code> host and an{' '}
              <code>&lt;output&gt;</code> for messages.
              {app.id === 'svelte'
                ? ' Mount the Svelte component inside the host.'
                : ''}
            </p>
          ) : (
            <>
              <p className='pg-adapter-note'>
                Compressed page including runtime, styles and HTML
              </p>
              <div className='pg-adapter-sizes'>
                <span>
                  gzip <strong>{preview.gzip.toLocaleString('en-US')} B</strong>
                </span>
                <span>
                  Brotli <strong>{preview.br.toLocaleString('en-US')} B</strong>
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
        <Source file={file} files={files} setFile={setFile} />
      </GroupBox>
    </div>
  );
}

export default function AdaptersView() {
  const [active, setActive] = useState<App['id']>('html');
  const [sample, setSample] = useState('artwork');
  const current = catalog.find(item => item.slug === sample);
  return (
    <div className='pg-adapters'>
      {catalog.length > 0 && (
        <div className='pg-adapter-picker'>
          <label htmlFor='adapter-demo'>Example</label>
          <SelectNative
            id='adapter-demo'
            aria-label='Component example'
            value={sample}
            onChange={({ value }) => setSample(value)}
            options={[
              { value: 'artwork', label: 'Artwork • Full app' },
              ...catalog.map(({ name, slug }) => ({ value: slug, label: name }))
            ]}
          />
        </div>
      )}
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
            <AppPanel key={sample} app={app} demo={current} />
          )}
        </TabBody>
      ))}
    </div>
  );
}
