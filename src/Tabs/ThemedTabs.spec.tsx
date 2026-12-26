import { createRef } from 'react';
import { render } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { Tab, Tabs, TabBody, cssVarTheme } from '..';
import themes from '../common/themes';

it('styles root Tabs from the nearest provider and keeps refs and caller styles', () => {
  const tab = createRef<HTMLButtonElement>();
  const panel = createRef<HTMLDivElement>();
  const example = (theme: typeof themes.original) => (
    <ThemeProvider theme={theme}>
      <Tabs value='a'>
        <Tab value='a' ref={tab}>
          Settings
        </Tab>
      </Tabs>
      <TabBody ref={panel} style={{ height: 200 }}>
        Content
      </TabBody>
    </ThemeProvider>
  );
  const { getByRole, rerender } = render(example(themes.original));
  expect(tab.current).toBe(getByRole('tab', { selected: true }));
  expect(tab.current?.style.getPropertyValue('--react95-material')).toBe(
    themes.original.material
  );
  expect(panel.current?.style.height).toBe('200px');
  rerender(example(themes.blue));
  expect(panel.current?.style.getPropertyValue('--react95-material')).toBe(
    themes.blue.material
  );
  expect(
    getByRole('tablist').style.getPropertyValue('--react95-border-dark')
  ).toBe(themes.blue.borderDark);
  expect(
    document.head.querySelectorAll('style[data-href="react95-tabs"]')
  ).toHaveLength(1);
  rerender(example(cssVarTheme));
  expect(tab.current?.style.getPropertyValue('--react95-material')).toBe('');
});
