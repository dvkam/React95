import { render } from '@testing-library/react';

import { injectStyle } from '../../test/injectStyle';
import { Handle } from './Handle';

import css from './Handle.css?raw';

beforeAll(() => injectStyle(css));

describe('<Handle />', () => {
  it('should render bar', () => {
    const { container } = render(<Handle />);
    const barEl = container.firstChild;

    expect(barEl).toBeInTheDocument();
  });

  it('should handle custom style', () => {
    const { container } = render(
      <Handle style={{ backgroundColor: 'papayawhip' }} />
    );
    const barEl = container.firstChild;

    expect(barEl).toHaveAttribute('style', 'background-color: papayawhip;');
  });

  it('should handle custom props', () => {
    const customProps = { title: 'potatoe' };
    const { container } = render(<Handle {...customProps} />);
    const barEl = container.firstChild;

    expect(barEl).toHaveAttribute('title', 'potatoe');
  });

  describe('prop: size', () => {
    it('should set proper size', () => {
      const { container } = render(<Handle size='85%' />);
      const barEl = container.firstChild;

      expect(barEl).toHaveStyle({ height: '85%' });
    });

    it('when passed a number, sets size in px', () => {
      const { container } = render(<Handle size={25} />);
      const barEl = container.firstChild;

      expect(barEl).toHaveStyle({ height: '25px' });
    });
  });

  it('lets consumer height override size and restores the default on rerender', () => {
    const { container, rerender } = render(
      <Handle size={20} style={{ height: 16 }} />
    );
    const handle = container.firstChild;
    expect(handle).not.toHaveAttribute('size');
    expect(handle).toHaveStyle({ height: '16px', width: '5px' });
    rerender(<Handle />);
    expect(handle).toHaveStyle({ height: '100%' });
  });
});
