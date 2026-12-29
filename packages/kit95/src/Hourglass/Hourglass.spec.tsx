import { render } from '@testing-library/react';
import React from 'react';

import { injectStyle } from '../../test/injectStyle';
import { Hourglass } from './Hourglass';

import css from './Hourglass.css?raw';

beforeAll(() => injectStyle(css));

describe('<Hourglass />', () => {
  it('should render hourglass', () => {
    const { container } = render(<Hourglass />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toBeInTheDocument();
  });

  it('should render correct size', () => {
    const { container } = render(<Hourglass size='66px' />);
    const hourglass = container.firstElementChild;

    const computedStyles = hourglass
      ? window.getComputedStyle(hourglass)
      : null;
    expect(computedStyles?.width).toBe('66px');
    expect(computedStyles?.height).toBe('66px');
  });

  it('should handle custom props', () => {
    const customProps: React.HTMLAttributes<HTMLDivElement> = {
      title: 'hourglass'
    };
    const { container } = render(<Hourglass {...customProps} />);
    const hourglass = container.firstElementChild;

    expect(hourglass).toHaveAttribute('title', 'hourglass');
  });

  it('restores its default size and lets style override a numeric size', () => {
    const { container, rerender } = render(
      <Hourglass size={24} style={{ width: 28 }} />
    );
    const icon = container.firstElementChild;
    expect(icon).toHaveStyle({ width: '28px', height: '24px' });
    expect(icon).not.toHaveAttribute('size');
    rerender(<Hourglass />);
    expect(icon).toHaveStyle({ width: '30px', height: '30px' });
  });

  it('uses the first GIF frame for reduced motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    const frames = Array.from(
      css.matchAll(/data:image\/gif;base64,([A-Za-z0-9+/=]+)/g),
      match => Buffer.from(match[1] ?? '', 'base64')
    );
    const [animation, still] = frames;
    if (!animation || !still)
      throw new Error('Expected the animation and its first frame');
    expect(still.length).toBeLessThan(animation.length);
    expect(still.at(-1)).toBe(0x3b);
    expect(still.subarray(0, -1)).toEqual(
      animation.subarray(0, still.length - 1)
    );
  });
});
