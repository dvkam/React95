import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Frame,
  GroupBox,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from 'react95';
import type { ThemeKey } from '../themes';

export function DocsView({ themeKey }: { themeKey: ThemeKey }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copyTimerRef.current = null;
      }, 1600);
    } catch {
      // Clipboard API unavailable in this environment
    }
  };

  const installSnippet = `# From a local clone of dvkam/React95 (unpublished fork, v0.1.0)
pnpm install
pnpm run build
pnpm pack
# Then install the packed tarball in your consumer app:
pnpm add ./react95-0.1.0.tgz react react-dom styled-components@5.3.11
pnpm add -D @types/styled-components

# Upstream npm release (different package version from this fork):
# pnpm add react95 react react-dom styled-components@5.3.11
# pnpm add -D @types/styled-components

# Run this playground from the repository root:
pnpm run playground`;

  const fontTypesSnippet = `// src/vite-env.d.ts (or src/assets.d.ts)
/// <reference types="vite/client" />
declare module '*.woff2' {
  const src: string;
  export default src;
}`;

  const setupSnippet = `import { createGlobalStyle, ThemeProvider } from 'styled-components';
import { Button, Window, WindowHeader, WindowContent, styleReset } from 'react95';
import ${themeKey} from 'react95/dist/themes/${themeKey}';
import ms_sans_serif from 'react95/dist/fonts/ms_sans_serif.woff2';
import ms_sans_serif_bold from 'react95/dist/fonts/ms_sans_serif_bold.woff2';

const GlobalStyles = createGlobalStyle\`
  \${styleReset}
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('\${ms_sans_serif}') format('woff2');
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: 'ms_sans_serif';
    src: url('\${ms_sans_serif_bold}') format('woff2');
    font-weight: bold;
    font-style: normal;
  }
  body {
    font-family: 'ms_sans_serif';
  }
\`;

export function App() {
  return (
    <ThemeProvider theme={${themeKey}}>
      <GlobalStyles />
      <Window>
        <WindowHeader>Hello React95</WindowHeader>
        <WindowContent>
          <Button primary>Continue</Button>
        </WindowContent>
      </Window>
    </ThemeProvider>
  );
}`;

  const commandPaletteSnippet = `import { useEffect, useState } from 'react';
import {
  Button,
  Frame,
  MenuListItem,
  TextInput,
  Window,
  WindowContent,
  WindowHeader
} from 'react95';

const COMMANDS = [
  { id: 'theme-dark', label: 'Switch theme: Tokyo Dark', group: 'Themes' },
  { id: 'open-docs', label: 'Open Docs and setup', group: 'Views' }
];

export function QuickCommand({ onRun }: { onRun: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(v => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!open) return null;

  const filtered = COMMANDS.filter(item =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );
  const safeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));
  const activeOption = filtered[safeIndex];

  return (
    <div role='dialog' aria-modal='true' aria-labelledby='cmd-title'>
      <Window style={{ width: 520, maxWidth: '100%' }}>
        <WindowHeader style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span id='cmd-title'>Run / Command</span>
          <Button size='sm' square aria-label='Close' onClick={() => setOpen(false)}>
            x
          </Button>
        </WindowHeader>
        <WindowContent style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <TextInput
            fullWidth
            autoFocus
            role='combobox'
            aria-expanded={open}
            aria-controls='cmd-listbox'
            aria-autocomplete='list'
            aria-activedescendant={activeOption ? \`opt-\${activeOption.id}\` : undefined}
            value={query}
            placeholder='Type a command...'
            onChange={e => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown' && filtered.length > 0) {
                e.preventDefault();
                setActiveIndex(i => (i + 1) % filtered.length);
              } else if (e.key === 'ArrowUp' && filtered.length > 0) {
                e.preventDefault();
                setActiveIndex(i => (i - 1 + filtered.length) % filtered.length);
              } else if (e.key === 'Enter' && activeOption) {
                e.preventDefault();
                onRun(activeOption.id);
                setOpen(false);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
              }
            }}
          />
          <Frame variant='field' style={{ maxHeight: 240, overflowY: 'auto', padding: 4 }}>
            <div id='cmd-listbox' role='listbox' aria-label='Commands'>
              {filtered.map((item, idx) => (
                <MenuListItem
                  key={item.id}
                  id={\`opt-\${item.id}\`}
                  role='option'
                  aria-selected={idx === safeIndex}
                  size='sm'
                  onClick={() => {
                    onRun(item.id);
                    setOpen(false);
                  }}
                >
                  {item.label}
                </MenuListItem>
              ))}
            </div>
          </Frame>
        </WindowContent>
      </Window>
    </div>
  );
}`;

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Docs and setup</h1>
          <p>
            Installation, tested peer dependencies, font typings, ThemeProvider
            setup, and interaction timing rules for the dvkam/React95 fork.
          </p>
        </div>
      </div>

      <GroupBox label='Install from fork tarball vs upstream npm'>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6,
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: 12 }}>
            Verified runtime: <strong>latest major React (React 19)</strong>,{' '}
            <strong>react-dom</strong>,{' '}
            <strong>styled-components@5.3.11</strong>, and{' '}
            <strong>@types/styled-components</strong> for TypeScript (use 5.3.11
            while the current styled-components 5 runtime remains; React 16
            support is dropped).
          </span>
          <Button
            size='sm'
            onClick={() => {
              void copyText('install', installSnippet);
            }}
          >
            {copiedId === 'install' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-block'>{installSnippet}</pre>
        </Frame>
      </GroupBox>

      <GroupBox label='TypeScript font asset declarations'>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6,
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: 12 }}>
            Add Vite client types or a <code>*.woff2</code> module declaration
            when importing bundled fonts in TypeScript.
          </span>
          <Button
            size='sm'
            onClick={() => {
              void copyText('fonts', fontTypesSnippet);
            }}
          >
            {copiedId === 'fonts' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-block'>{fontTypesSnippet}</pre>
        </Frame>
      </GroupBox>

      <GroupBox label={`App setup with ${themeKey} theme`}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginBottom: 6
          }}
        >
          <Button
            size='sm'
            onClick={() => {
              void copyText('setup', setupSnippet);
            }}
          >
            {copiedId === 'setup' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-block'>{setupSnippet}</pre>
        </Frame>
      </GroupBox>

      <GroupBox label='Command palette pattern'>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6,
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: 12 }}>
            The playground command palette composes <code>Window</code>,{' '}
            <code>TextInput</code>, <code>Frame</code>, and{' '}
            <code>MenuListItem</code> with a WAI-ARIA combobox and listbox, 0ms
            open timing, fuzzy scoring, grouped results, recent history, and
            nested pages.
          </span>
          <Button
            size='sm'
            onClick={() => {
              void copyText('cmdk', commandPaletteSnippet);
            }}
          >
            {copiedId === 'cmdk' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-block'>{commandPaletteSnippet}</pre>
        </Frame>
      </GroupBox>

      <GroupBox label='Command palette keyboard and ARIA contract'>
        <div className='pg-table-wrap'>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeadCell>Key or attribute</TableHeadCell>
                <TableHeadCell>Behavior</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableDataCell>
                  <kbd className='pg-kbd'>Ctrl+K</kbd> or{' '}
                  <kbd className='pg-kbd'>Cmd+K</kbd>
                </TableDataCell>
                <TableDataCell>
                  Toggles the Run / Command dialog in 0ms unless a blocking
                  alert dialog is open.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>
                  <kbd className='pg-kbd'>Up</kbd>,{' '}
                  <kbd className='pg-kbd'>Down</kbd>,{' '}
                  <kbd className='pg-kbd'>Home</kbd>,{' '}
                  <kbd className='pg-kbd'>End</kbd>,{' '}
                  <kbd className='pg-kbd'>PageUp</kbd>,{' '}
                  <kbd className='pg-kbd'>PageDown</kbd>
                </TableDataCell>
                <TableDataCell>
                  Moves the active option while keeping keyboard focus in the
                  filter input and scrolling the option into view.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>
                  <kbd className='pg-kbd'>Enter</kbd> and{' '}
                  <kbd className='pg-kbd'>Backspace</kbd>
                </TableDataCell>
                <TableDataCell>
                  Enter runs the active command or opens a nested directory.
                  Backspace on an empty input returns to the parent level.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>
                  <kbd className='pg-kbd'>Escape</kbd>
                </TableDataCell>
                <TableDataCell>
                  Closes the palette from any focused control inside the dialog
                  and restores focus to the trigger.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>
                  <code>role=&quot;combobox&quot;</code>,{' '}
                  <code>aria-activedescendant</code>,{' '}
                  <code>role=&quot;group&quot;</code>
                </TableDataCell>
                <TableDataCell>
                  Links the filter input to the active option inside grouped
                  listbox sections and announces counts in a polite live region.
                </TableDataCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </GroupBox>

      <GroupBox label='Motion timing rules'>
        <div className='pg-table-wrap'>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeadCell>Control frequency</TableHeadCell>
                <TableHeadCell>Duration</TableHeadCell>
                <TableHeadCell>Curve and rule</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableDataCell>
                  Frequent keyboard actions (Ctrl+K, tab switches)
                </TableDataCell>
                <TableDataCell className='pg-tabular'>0ms</TableDataCell>
                <TableDataCell>
                  Instant state change with no transition delay.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>
                  Common popovers and menus (Start menu, tooltips)
                </TableDataCell>
                <TableDataCell className='pg-tabular'>150ms</TableDataCell>
                <TableDataCell>
                  cubic-bezier(0.23, 1, 0.32, 1) from scale(0.96) at trigger
                  origin.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>
                  Occasional overlays (modals, drawers, tray alerts)
                </TableDataCell>
                <TableDataCell className='pg-tabular'>
                  200 to 320ms
                </TableDataCell>
                <TableDataCell>
                  Ease-out entrance and exit with pointer-events: none while
                  closing.
                </TableDataCell>
              </TableRow>
              <TableRow>
                <TableDataCell>Reduced motion preference</TableDataCell>
                <TableDataCell className='pg-tabular'>&lt;= 80ms</TableDataCell>
                <TableDataCell>
                  Remove transform travel and keep brief opacity fades only.
                </TableDataCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </GroupBox>
    </>
  );
}
