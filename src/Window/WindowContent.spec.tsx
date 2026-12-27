import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import themes from '../common/themes';
import { WindowContent as RootWindowContent } from './WindowCompat';
import { WINDOW_CONTENT_CLASS_NAME, WindowContent } from './WindowContent';

import windowCss from './Window.css?raw';

describe('<WindowContent />', () => {
  it('renders WindowContent without ThemeProvider', () => {
    const { container } = render(
      <>
        <style>{windowCss}</style>
        <WindowContent />
      </>
    );
    const windowContent = container.querySelector(
      `.${WINDOW_CONTENT_CLASS_NAME}`
    ) as HTMLDivElement;

    expect(windowContent).toBeInTheDocument();
    expect(windowContent).toHaveClass(WINDOW_CONTENT_CLASS_NAME);
    expect(getComputedStyle(windowContent).padding).toBe('16px');
  });

  it('renders children and forwards ref, className, style, and as', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText, container } = render(
      <WindowContent
        as='main'
        className='custom-content'
        ref={ref}
        style={{ padding: '4px' }}
      >
        <span>Hi there!</span>
      </WindowContent>
    );

    const contentEl = container.firstChild as HTMLElement;
    expect(contentEl.tagName).toBe('MAIN');
    expect(contentEl).toBe(ref.current);
    expect(contentEl).toHaveClass(WINDOW_CONTENT_CLASS_NAME, 'custom-content');
    expect(contentEl).toHaveStyle({ padding: '4px' });
    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  it('renders standalone SSR markup without injecting a style tag', () => {
    const html = renderToStaticMarkup(<WindowContent>Body</WindowContent>);

    expect(html).toContain(`class="${WINDOW_CONTENT_CLASS_NAME}"`);
    expect(html).not.toContain('<style');
  });

  it('supports styled(WindowContent) and ServerStyleSheet SSR from root entry', () => {
    const CustomContent = styled(RootWindowContent)`
      padding: 32px;
    `;
    const { container } = renderWithTheme(
      <CustomContent>Root Body</CustomContent>
    );
    const contentEl = container.firstChild as HTMLDivElement;
    expect(contentEl).toHaveClass(WINDOW_CONTENT_CLASS_NAME);
    expect(getComputedStyle(contentEl).padding).toBe('32px');

    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(
          <>
            <ThemeProvider theme={themes.original}>
              <RootWindowContent>SSR Body</RootWindowContent>
            </ThemeProvider>
            <ThemeProvider theme={themes.tokyoDark}>
              <CustomContent>Override Body</CustomContent>
            </ThemeProvider>
          </>
        )
      );
      const styleTags = sheet.getStyleTags();
      expect(html).toContain(WINDOW_CONTENT_CLASS_NAME);
      expect(html).not.toContain('<style');
      expect(styleTags.match(/padding:16px;/g) ?? []).toHaveLength(1);
      expect(styleTags.indexOf('padding:32px;')).toBeGreaterThan(
        styleTags.indexOf('padding:16px;')
      );
    } finally {
      sheet.seal();
    }
  });
});
