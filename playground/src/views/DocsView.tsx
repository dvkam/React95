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
} from 'kit95';
import { useEffect, useRef, useState } from 'react';

import { buildDocsSetupSnippet } from '../snippets';
import type { ThemeKey } from '../themes';
import { COMMAND_PALETTE_SNIPPET } from './commandExample';

declare const __KIT_EXPLORER__: boolean;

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

  const installSnippet = `# In a checkout of dvkam/React95 with Node 26
pnpm install --frozen-lockfile
pnpm run pack:kit kit95 ../candidates

# Copy ../candidates/kit95-0.1.0.tgz to your app, then run
pnpm add ./kit95-0.1.0.tgz react@19 react-dom@19`;

  const fontSnippet = `@font-face {
  font-family: 'MS Sans Serif';
  src: url('kit95/fonts/ms_sans_serif.woff2') format('woff2');
  font-display: swap;
}
@font-face {
  font-family: 'MS Sans Serif';
  src: url('kit95/fonts/ms_sans_serif_bold.woff2') format('woff2');
  font-weight: bold;
  font-display: swap;
}
body {
  font-family: 'MS Sans Serif', 'Segoe UI', sans-serif;
}`;

  const setupSnippet = buildDocsSetupSnippet(themeKey);

  const commandPaletteSnippet = COMMAND_PALETTE_SNIPPET;

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Docs and setup</h1>
          <p>
            Load a theme and the stylesheets for the controls you use. This
            playground uses React. See the{' '}
            <a href='https://github.com/dvkam/React95/blob/master/examples/controls.md'>
              styled controls guide
            </a>{' '}
            for plain HTML, Vue, Angular, Solid and Svelte.
            {typeof __KIT_EXPLORER__ !== 'undefined' && __KIT_EXPLORER__ && (
              <>
                {' '}
                <a href='./kits/index.html#window/html/all'>
                  Compare all four Windows designs
                </a>
                .
              </>
            )}
          </p>
        </div>
      </div>

      <GroupBox label='Install Kit95 for React'>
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
            This playground uses <strong>React 19</strong> and{' '}
            <strong>React DOM 19</strong>. Build the package from the local
            checkout before installing it in your app.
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

      <GroupBox label='Bundled fonts (optional)'>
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
            Paste this CSS into your app stylesheet after the reset. Vite
            resolves the package URLs. If you import fonts in TypeScript,
            include <code>vite/client</code> in your types.
          </span>
          <Button
            size='sm'
            onClick={() => {
              void copyText('fonts', fontSnippet);
            }}
          >
            {copiedId === 'fonts' ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-block'>{fontSnippet}</pre>
        </Frame>
      </GroupBox>

      <GroupBox label={`App setup with ${themeKey} theme`}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 6
          }}
        >
          <span style={{ fontSize: 12 }}>
            Change the playground theme to update this import. The reset is
            optional.
          </span>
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
