import { render } from '@testing-library/react';

import { injectStyle } from '../../test/injectStyle';
import { Toolbar } from './Toolbar';

import css from './Toolbar.css?raw';

beforeAll(() => injectStyle(css));

describe('<Toolbar />', () => {
  it('should render', () => {
    const { container } = render(<Toolbar />);
    const toolbar = container.firstChild;

    expect(toolbar).toBeInTheDocument();
  });

  it('should render children', () => {
    const { container } = render(<Toolbar>A nice app bar</Toolbar>);
    const toolbar = container.firstChild;

    expect(toolbar).toHaveTextContent('A nice app bar');
  });

  describe('prop: noPadding', () => {
    it('should apply 0 padding', () => {
      const { container } = render(<Toolbar noPadding />);
      const toolbar = container.firstChild;

      expect(toolbar).toHaveStyle({ padding: '0px' });
    });
  });

  it('restores padding without forwarding noPadding to the DOM', () => {
    const { container, rerender } = render(<Toolbar noPadding />);
    const toolbar = container.firstChild;
    expect(toolbar).toHaveClass('kit95-toolbar');
    expect(toolbar).not.toHaveAttribute('noPadding');
    rerender(<Toolbar />);
    expect(toolbar).toHaveStyle({ display: 'flex', padding: '4px' });
  });
});
