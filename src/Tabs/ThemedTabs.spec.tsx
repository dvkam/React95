import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { render } from '@testing-library/react';
import { ServerStyleSheet, ThemeProvider } from 'styled-components';
import styled from '../common/styled';
import { Tab, Tabs, TabBody, cssVarTheme } from '..';
import themes from '../common/themes';
import { tabsCss } from './styles';

describe('ThemedTabs', () => {
  it('styles root Tabs from the nearest provider and keeps refs, as, and caller styles', () => {
    const tab = createRef<HTMLButtonElement>();
    const panel = createRef<HTMLDivElement>();
    const example = (theme: typeof themes.original) => (
      <ThemeProvider theme={theme}>
        <Tabs value='a'>
          <Tab value='a' ref={tab}>
            Settings
          </Tab>
        </Tabs>
        <TabBody as='section' ref={panel} style={{ height: 200 }}>
          Content
        </TabBody>
      </ThemeProvider>
    );

    const { getByRole, rerender } = render(example(themes.original));
    const tabEl = getByRole('tab', { selected: true });
    expect(tab.current).toBe(tabEl);
    expect(getComputedStyle(tabEl).getPropertyValue('--react95-material')).toBe(
      themes.original.material
    );
    expect(panel.current?.tagName).toBe('SECTION');
    expect(panel.current?.style.height).toBe('200px');

    rerender(example(themes.blue));
    if (!panel.current) {
      throw new Error('Expected TabBody ref');
    }
    const normalize = (value: string) => value.replace(/\s+/g, '');
    expect(
      normalize(
        getComputedStyle(panel.current).getPropertyValue('--react95-material')
      )
    ).toBe(normalize(themes.blue.material));
    expect(
      normalize(
        getComputedStyle(getByRole('tablist')).getPropertyValue(
          '--react95-border-dark'
        )
      )
    ).toBe(normalize(themes.blue.borderDark));

    rerender(example(cssVarTheme));
    expect(getComputedStyle(tabEl).getPropertyValue('--react95-material')).toBe(
      ''
    );
  });

  it('keeps non-self-referencing var() theme tokens and skips self-referencing ones', () => {
    const customTheme = {
      ...themes.original,
      material: 'var(--react95-material-dark)',
      borderDark: 'var(--react95-border-darkest)',
      borderLight: 'var(--react95-border-light, #dfdfdf)'
    };
    const sheet = new ServerStyleSheet();
    try {
      renderToString(
        sheet.collectStyles(
          <ThemeProvider theme={customTheme}>
            <Tabs value='a'>
              <Tab value='a'>A</Tab>
            </Tabs>
            <TabBody>Body</TabBody>
          </ThemeProvider>
        )
      );
      const styleTags = sheet.getStyleTags();
      expect(styleTags).toContain(
        '--react95-material:var(--react95-material-dark)'
      );
      expect(styleTags).toContain(
        '--react95-border-dark:var(--react95-border-darkest)'
      );
      expect(styleTags).not.toContain('--react95-border-light:var(');
    } finally {
      sheet.seal();
    }
  });

  it('emits base styles once into ServerStyleSheet before consumer styled() overrides', () => {
    const CustomTabs = styled(Tabs)`
      margin-top: 24px;
      padding-top: 12px;
    `;
    const CustomTab = styled(Tab)`
      background: rgb(220, 38, 38);
      padding: 12px 24px;
    `;
    const CustomTabBody = styled(TabBody)`
      background: rgb(16, 185, 129);
      padding: 32px;
      height: 240px;
    `;

    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <div>
            <ThemeProvider theme={themes.original}>
              <CustomTabs value='a'>
                <CustomTab value='a'>Selected</CustomTab>
                <CustomTab value='b'>Unselected</CustomTab>
              </CustomTabs>
              <CustomTabBody>Body</CustomTabBody>
            </ThemeProvider>
            <ThemeProvider theme={themes.blue}>
              <Tabs value='a'>
                <Tab value='a'>Blue</Tab>
              </Tabs>
              <TabBody>Blue Body</TabBody>
            </ThemeProvider>
          </div>
        )
      );
      const styleTags = sheet.getStyleTags();

      expect(html).not.toContain('<style');
      expect(styleTags.match(/padding-block:\s*4px 6px/g)).toHaveLength(1);
      expect(styleTags.match(/border-radius:\s*5px 5px 0 0/g)).toHaveLength(1);
      expect(styleTags.match(/:where\(:not\(\[hidden\]\)\)/g)).toHaveLength(1);

      expect(styleTags.indexOf('padding-block:4px 6px')).toBeLessThan(
        styleTags.indexOf('margin-top:24px')
      );
      expect(styleTags.indexOf('padding:8px 16px')).toBeLessThan(
        styleTags.indexOf('padding:12px 24px')
      );
      expect(styleTags.indexOf('padding:16px')).toBeLessThan(
        styleTags.indexOf('padding:32px')
      );
    } finally {
      sheet.seal();
    }
  });

  it('keeps plain class base specificity in standalone tabsCss', () => {
    expect(tabsCss).toContain('.react95-tabs {');
    expect(tabsCss).toContain('.react95-tab {');
    expect(tabsCss).toContain('.react95-tab-body:where(:not([hidden])) {');
    expect(tabsCss).toContain(".react95-tab:where([aria-selected='true']) {");
    expect(tabsCss).not.toContain(':where(.react95-tab');
  });
});
