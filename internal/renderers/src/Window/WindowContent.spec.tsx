import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { WINDOW_CONTENT_CLASS_NAME, WindowContent } from './WindowContent';

import windowCss from './Window.css?raw';

describe('<WindowContent />', () => {
  it('renders WindowContent', () => {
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
    expect(getComputedStyle(windowContent).padding).toBe('11px');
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
});
