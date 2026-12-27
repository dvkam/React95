import { render } from '@testing-library/react';
import React from 'react';

import { injectStyle } from '../../test/injectStyle';
import { Counter } from './Counter';

import css from './Counter.css?raw';

beforeAll(() => injectStyle(css));

describe('<Counter />', () => {
  it('should render', () => {
    const { container } = render(<Counter />);
    const counter = container.firstElementChild;

    expect(counter).toBeInTheDocument();
  });

  it('should handle custom style', () => {
    const { container } = render(
      <Counter style={{ backgroundColor: 'papayawhip' }} />
    );
    const counter = container.firstElementChild;

    expect(counter).toHaveAttribute('style', 'background-color: papayawhip;');
  });

  it('should handle custom props', () => {
    const customProps: React.HTMLAttributes<HTMLDivElement> = {
      title: 'potatoe'
    };
    const { container } = render(<Counter {...customProps} />);
    const counter = container.firstElementChild;

    expect(counter).toHaveAttribute('title', 'potatoe');
  });

  describe('prop: minLength', () => {
    it('renders correct number of digits', () => {
      const { container } = render(<Counter value={32} minLength={7} />);
      const counter = container.firstElementChild;

      expect(counter?.childElementCount).toBe(7);
    });

    it('value length takes priority if bigger than minLength', () => {
      const { container } = render(<Counter value={1234} minLength={2} />);
      const counter = container.firstElementChild;

      expect(counter?.childElementCount).toBe(4);
    });
  });

  it('keeps the padded value in reading order in a right-to-left layout', () => {
    const { container } = render(
      <div dir='rtl'>
        <Counter minLength={5} value={93} />
      </div>
    );
    const counter = container.querySelector('.kit95-counter');
    expect(counter).toHaveTextContent('00093');
    expect(counter).toHaveStyle({ direction: 'ltr' });
    expect(counter).not.toHaveAttribute('minLength');
    expect(counter).not.toHaveAttribute('value');
  });

  it.each([
    ['sm', 1],
    ['md', 2],
    ['lg', 3],
    ['xl', 4]
  ] as const)('scales %s digits', (size, pixel) => {
    const { container } = render(<Counter size={size} />);
    const digit = container.querySelector('[data-digit]');
    expect(digit).toHaveStyle({
      width: `${11 * pixel}px`,
      height: `${21 * pixel}px`,
      margin: `${pixel}px`
    });
  });

  it('shows signs and decimal points, and pads after the sign', () => {
    const { container } = render(<Counter value={-1.5} minLength={5} />);
    expect(container.textContent).toBe('-01.5');
    for (const mark of ['-', '.']) {
      const symbol = container.querySelector(`[data-digit="${mark}"] > span`);
      expect(symbol).toHaveStyle({ display: 'grid', clipPath: 'none' });
    }
  });

  it('lights the correct segments for every digit', () => {
    const { container } = render(<Counter value={123456789} minLength={10} />);
    const patterns = Array.from(
      container.querySelectorAll('[data-digit]'),
      digit =>
        Array.from(digit.querySelectorAll('i'), element =>
          getComputedStyle(element).backgroundColor === 'rgb(255, 1, 2)'
            ? '1'
            : '0'
        ).join('')
    );
    expect(patterns).toEqual([
      '1011111',
      '0000101',
      '1110110',
      '1110101',
      '0101101',
      '1111001',
      '1111011',
      '1000101',
      '1111111',
      '1111101'
    ]);
  });
});
