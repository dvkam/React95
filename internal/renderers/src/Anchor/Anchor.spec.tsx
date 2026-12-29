import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import styleReset from '../../../../packages/kit95/src/common/styleReset';
import themes from '../../../../packages/kit95/src/common/themes';
import {
  themesToCss,
  themeToCss
} from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';
import { ANCHOR_CLASS_NAME, Anchor } from './Anchor';

import anchorCss from './Anchor.css?raw';

const defaultProps = {
  children: '',
  href: ''
};

describe('<Anchor />', () => {
  beforeAll(() => injectStyle(anchorCss));

  it('should render href', () => {
    const { container } = render(
      <Anchor {...defaultProps} href='http://yoda.com' />
    );
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveAttribute('href', 'http://yoda.com');
  });

  it('should render children', () => {
    const { container } = render(
      <Anchor {...defaultProps}>You shall pass</Anchor>
    );
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveTextContent('You shall pass');
  });

  it('should render custom style', () => {
    const { container } = render(
      <Anchor {...defaultProps} style={{ color: 'papayawhip' }} />
    );
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveAttribute('style', 'color: papayawhip;');
  });

  it('should render custom props', () => {
    const customProps = { target: '_blank' };
    const { container } = render(<Anchor {...defaultProps} {...customProps} />);
    const anchorEl = container.firstChild;

    expect(anchorEl).toHaveAttribute('target', '_blank');
  });

  it('merges className without duplicating kit95-anchor', () => {
    const { container: merged } = render(
      <Anchor className='custom-link' href='https://example.com'>
        Merged
      </Anchor>
    );
    expect(merged.firstChild).toHaveClass(ANCHOR_CLASS_NAME, 'custom-link');

    const { container: deduped } = render(
      <Anchor
        className={`${ANCHOR_CLASS_NAME} custom-link`}
        href='https://example.com'
      >
        Deduped
      </Anchor>
    );
    expect((deduped.firstChild as HTMLElement).className).toBe(
      `${ANCHOR_CLASS_NAME} custom-link`
    );
  });

  it('controls underline with data-underline without leaking underline prop', () => {
    const { container, rerender } = render(
      <Anchor href='https://example.com'>Underlined</Anchor>
    );
    const anchorEl = container.firstChild as HTMLElement;

    expect(anchorEl).not.toHaveAttribute('data-underline');
    expect(anchorEl).not.toHaveAttribute('underline');
    expect(getComputedStyle(anchorEl).textDecoration).toContain('underline');

    rerender(
      <Anchor href='https://example.com' underline={false}>
        Plain
      </Anchor>
    );

    expect(anchorEl).toHaveAttribute('data-underline', 'false');
    expect(anchorEl).not.toHaveAttribute('underline');
    expect(getComputedStyle(anchorEl).textDecoration).toContain('none');
  });

  it('forwards ref and supports polymorphic as prop', () => {
    const ref = createRef<HTMLAnchorElement>();
    const { container } = render(
      <Anchor as='span' ref={ref} underline={false}>
        Span link
      </Anchor>
    );
    const el = container.firstChild as HTMLElement;

    expect(el.tagName).toBe('SPAN');
    expect(el).toHaveClass(ANCHOR_CLASS_NAME);
    expect(el).toHaveAttribute('data-underline', 'false');
    expect(ref.current).toBe(el);
  });

  it('beats styleReset element rules for plain HTML anchors', () => {
    const removeReset = injectStyle(styleReset);
    const removeTheme = injectStyle(themeToCss(themes.original));
    try {
      const { container } = render(
        <div>
          <a className={ANCHOR_CLASS_NAME} href='https://example.com'>
            Plain HTML
          </a>
          <a
            className={ANCHOR_CLASS_NAME}
            data-underline='false'
            href='https://example.com'
          >
            No underline
          </a>
        </div>
      );
      const [defaultLink, plainLink] = container.querySelectorAll('a');
      expect(defaultLink).toBeDefined();
      expect(plainLink).toBeDefined();
      expect(
        getComputedStyle(defaultLink as HTMLElement).textDecoration
      ).toContain('underline');
      expect(
        getComputedStyle(plainLink as HTMLElement).textDecoration
      ).toContain('none');
      expect(anchorCss).toContain('var(--kit95-anchor, #1034a6)');
      expect(anchorCss).toContain('var(--kit95-anchor-visited, #440381)');
    } finally {
      removeTheme();
      removeReset();
    }
  });

  it('applies theme tokens via static themes CSS for plain HTML', () => {
    const removeAllThemes = injectStyle(themesToCss(themes));
    try {
      const { container } = render(
        <div data-kit95-theme='redWine'>
          <a className={ANCHOR_CLASS_NAME} href='https://example.com'>
            Red wine
          </a>
        </div>
      );
      const wrapper = container.firstChild as HTMLElement;
      expect(
        getComputedStyle(wrapper).getPropertyValue('--kit95-anchor').trim()
      ).toBe(themes.redWine.anchor);
      expect(
        getComputedStyle(wrapper)
          .getPropertyValue('--kit95-anchor-visited')
          .trim()
      ).toBe(themes.redWine.anchorVisited);
    } finally {
      removeAllThemes();
    }
  });

  it('includes the destination and underline preference on the server', () => {
    const html = renderToString(
      <Anchor href='/docs' underline={false}>
        Docs
      </Anchor>
    );
    expect(html).toContain('href="/docs"');
    expect(html).toContain('data-underline="false"');
    expect(html).not.toContain('<style');
  });
});
