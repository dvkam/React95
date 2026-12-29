import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themeToCss } from '../../../../packages/kit95/src/common/themes/css';
import { BUTTON_CLASS_NAME } from '../Button/Button';
import { WINDOW_HEADER_CLASS_NAME, WindowHeader } from './WindowHeader';

import windowCss from './Window.css?raw';

describe('<WindowHeader />', () => {
  it('renders WindowHeader', () => {
    const { container } = render(<WindowHeader />);
    const windowHeader = container.firstChild as HTMLDivElement;

    expect(windowHeader).toBeInTheDocument();
    expect(windowHeader).toHaveClass(WINDOW_HEADER_CLASS_NAME);
    expect(windowHeader).toHaveAttribute('data-active', 'true');
  });

  it('renders children and forwards ref, className, style, and as', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText, container } = render(
      <WindowHeader
        as='header'
        className='window-title'
        ref={ref}
        style={{ gap: 8 }}
      >
        <span>Hi there!</span>
      </WindowHeader>
    );

    const headerEl = container.firstChild as HTMLElement;
    expect(headerEl.tagName).toBe('HEADER');
    expect(headerEl).toBe(ref.current);
    expect(headerEl).toHaveClass(WINDOW_HEADER_CLASS_NAME, 'window-title');
    expect(headerEl).toHaveStyle({ gap: '8px' });
    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  describe('prop: active', () => {
    it('displays active header by default', () => {
      const { container } = render(
        <>
          <style>{themeToCss(themes.original)}</style>
          <style>{windowCss}</style>
          <WindowHeader>store.exe</WindowHeader>
        </>
      );
      const windowHeader = container.querySelector(
        `.${WINDOW_HEADER_CLASS_NAME}`
      ) as HTMLDivElement;

      expect(windowHeader).toHaveAttribute('data-active', 'true');
      expect(getComputedStyle(windowHeader).color).toBe('rgb(254, 254, 254)');
      expect(getComputedStyle(windowHeader).backgroundColor).toBe(
        'rgb(6, 0, 132)'
      );
    });

    it('displays active header when set to true', () => {
      const { container } = render(<WindowHeader active />);
      const windowHeader = container.firstChild as HTMLDivElement;

      expect(windowHeader).toHaveAttribute('data-active', 'true');
    });

    it('renders non-active header when set to false', () => {
      const { container } = render(
        <>
          <style>{themeToCss(themes.original)}</style>
          <style>{windowCss}</style>
          <WindowHeader active={false}>not-active.exe</WindowHeader>
        </>
      );
      const windowHeader = container.querySelector(
        `.${WINDOW_HEADER_CLASS_NAME}`
      ) as HTMLDivElement;

      expect(windowHeader).toHaveAttribute('data-active', 'false');
      expect(getComputedStyle(windowHeader).color).toBe('rgb(228, 228, 228)');
      expect(getComputedStyle(windowHeader).backgroundColor).toBe(
        'rgb(104, 98, 104)'
      );
    });
  });

  it('sizes buttons inside WindowHeader to 27px by 31px without horizontal padding', () => {
    const { getByRole } = render(
      <>
        <style>{windowCss}</style>
        <WindowHeader>
          <span>kit95.exe</span>
          <button className={BUTTON_CLASS_NAME} type='button'>
            X
          </button>
        </WindowHeader>
      </>
    );

    const button = getByRole('button');
    const style = getComputedStyle(button);
    expect(style.height).toBe('27px');
    expect(style.width).toBe('31px');
    expect(style.paddingLeft).toBe('0px');
    expect(style.paddingRight).toBe('0px');
  });

  it('renders standalone SSR markup without injecting a style tag', () => {
    const html = renderToStaticMarkup(
      <WindowHeader active={false}>store.exe</WindowHeader>
    );

    expect(html).toContain(`class="${WINDOW_HEADER_CLASS_NAME}"`);
    expect(html).toContain('data-active="false"');
    expect(html).not.toContain('<style');
  });
});
