import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themeToCss } from '../../../../packages/kit95/src/common/themes/css';
import {
  WINDOW_CLASS_NAME,
  WINDOW_RESIZE_HANDLE_CLASS_NAME,
  Window
} from './Window';

import windowCss from './Window.css?raw';

describe('<Window />', () => {
  it('renders Window', () => {
    const { container } = render(<Window />);
    const windowEl = container.firstChild as HTMLDivElement;

    expect(windowEl).toBeInTheDocument();
    expect(windowEl).toHaveClass(WINDOW_CLASS_NAME);
    expect(windowEl).toHaveAttribute('data-shadow', 'true');
  });

  it('renders children and forwards ref, className, style, and as', () => {
    const ref = createRef<HTMLDivElement>();
    const { getByText, container } = render(
      <Window
        as='section'
        className='custom-window'
        ref={ref}
        style={{ width: 350 }}
      >
        <span>Hi there!</span>
      </Window>
    );

    const windowEl = container.firstChild as HTMLElement;
    expect(windowEl.tagName).toBe('SECTION');
    expect(windowEl).toBe(ref.current);
    expect(windowEl).toHaveClass(WINDOW_CLASS_NAME, 'custom-window');
    expect(windowEl).toHaveStyle({ width: '350px' });
    expect(getByText('Hi there!')).toBeInTheDocument();
  });

  it('sets data-shadow to false when shadow is false', () => {
    const { container } = render(<Window shadow={false} />);
    const windowEl = container.firstChild as HTMLDivElement;

    expect(windowEl).toHaveAttribute('data-shadow', 'false');
  });

  describe('prop: resizable', () => {
    it('does not render resize handle by default', () => {
      const { queryByTestId } = render(<Window />);

      expect(queryByTestId('resizeHandle')).not.toBeInTheDocument();
    });

    it('renders resize handle when set to true', () => {
      const { queryByTestId } = render(<Window resizable />);
      const handle = queryByTestId('resizeHandle');

      expect(handle).toBeInTheDocument();
      expect(handle).toHaveClass(WINDOW_RESIZE_HANDLE_CLASS_NAME);
    });

    it('passes resizeRef to the resizable element', () => {
      const ref = createRef<HTMLSpanElement>();
      const { queryByTestId } = render(<Window resizable resizeRef={ref} />);

      expect(queryByTestId('resizeHandle')).toBe(ref.current);
    });
  });

  it('renders standalone SSR markup without injecting a style tag', () => {
    const html = renderToStaticMarkup(
      <Window resizable shadow={false}>
        Body
      </Window>
    );

    expect(html).toContain(`class="${WINDOW_CLASS_NAME}"`);
    expect(html).toContain('data-shadow="false"');
    expect(html).toContain(`class="${WINDOW_RESIZE_HANDLE_CLASS_NAME}"`);
    expect(html).not.toContain('<style');
  });

  it('styles plain HTML markup with Window.css and theme CSS', () => {
    const { container } = render(
      <>
        <style>{themeToCss(themes.original)}</style>
        <style>{windowCss}</style>
        <div className={WINDOW_CLASS_NAME} data-testid='plain-window'>
          <span
            className={WINDOW_RESIZE_HANDLE_CLASS_NAME}
            data-testid='plain-handle'
          />
        </div>
        <div
          className={WINDOW_CLASS_NAME}
          data-shadow='false'
          data-testid='plain-window-flat'
        />
      </>
    );

    const plainWindow = container.querySelector(
      '[data-testid="plain-window"]'
    ) as HTMLDivElement;
    const flatWindow = container.querySelector(
      '[data-testid="plain-window-flat"]'
    ) as HTMLDivElement;
    const handle = container.querySelector(
      '[data-testid="plain-handle"]'
    ) as HTMLSpanElement;

    expect(getComputedStyle(plainWindow).position).toBe('relative');
    expect(getComputedStyle(plainWindow).padding).toBe('4px');
    expect(getComputedStyle(plainWindow).boxShadow).toContain(
      'rgba(0, 0, 0, 0.35) 4px 4px 10px'
    );
    expect(getComputedStyle(flatWindow).boxShadow).not.toContain(
      'rgba(0, 0, 0, 0.35)'
    );
    expect(getComputedStyle(handle).cursor).toBe('nwse-resize');
  });
});
