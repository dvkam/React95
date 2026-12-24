import React from 'react';
import {
  Frame,
  GroupBox,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from 'react95';
import { ThemeKey } from '../themes';

export function DocsView({ themeKey }: { themeKey: ThemeKey }) {
  const setupSnippet = `import React from 'react';
import { createGlobalStyle, ThemeProvider } from 'styled-components';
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

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Docs and setup</h1>
          <p>
            Installation, ThemeProvider setup, and interaction timing rules for
            the current React95 API.
          </p>
        </div>
      </div>

      <GroupBox label='Install and run locally'>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-box'>{`# Install library and peer dependencies
pnpm add react95 styled-components

# Run this playground from the repository root
pnpm run playground`}</pre>
        </Frame>
      </GroupBox>

      <GroupBox label={`App setup with ${themeKey} theme`}>
        <Frame
          variant='field'
          style={{ padding: 0, display: 'block', width: '100%' }}
        >
          <pre className='pg-code-box'>{setupSnippet}</pre>
        </Frame>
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
