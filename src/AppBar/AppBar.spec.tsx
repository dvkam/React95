import { render } from '@testing-library/react';

import { injectStyle } from '../../test/injectStyle';
import { AppBar } from './AppBar';

import css from './AppBar.css?raw';

beforeAll(() => injectStyle(css));

const defaultProps = { children: '' };

describe('<AppBar />', () => {
  it('should render header', () => {
    const { container } = render(<AppBar {...defaultProps} />);
    const headerEl = container.firstElementChild;

    expect(headerEl?.tagName).toBe('HEADER');
  });

  it('should render children', () => {
    const { container } = render(<AppBar>A nice app bar</AppBar>);
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveTextContent('A nice app bar');
  });

  it('should render fixed prop properly', () => {
    const { container, rerender } = render(<AppBar {...defaultProps} fixed />);
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveStyle({ position: 'fixed' });

    rerender(<AppBar {...defaultProps} fixed={false} />);

    expect(headerEl).toHaveStyle({ position: 'absolute' });
  });

  it('should render position prop properly', () => {
    const { container } = render(
      <AppBar {...defaultProps} position='sticky' />
    );
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveStyle({ position: 'sticky' });
  });

  it('should custom style', () => {
    const { container } = render(
      <AppBar {...defaultProps} style={{ backgroundColor: 'papayawhip' }} />
    );
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveAttribute('style', 'background-color: papayawhip;');
  });

  it('should render custom props', () => {
    const customProps = { title: 'cool-header' };
    const { container } = render(<AppBar {...defaultProps} {...customProps} />);
    const headerEl = container.firstElementChild;

    expect(headerEl).toHaveAttribute('title', 'cool-header');
  });

  it('keeps fixed=false absolute even with a position and allows style overrides', () => {
    const { getByRole, rerender } = render(
      <AppBar as='nav' fixed={false} position='sticky'>
        Tools
      </AppBar>
    );
    const bar = getByRole('navigation');
    expect(bar).toHaveClass('kit95-app-bar');
    expect(bar).toHaveStyle({ display: 'flex', position: 'absolute' });
    expect(bar).not.toHaveAttribute('fixed');
    expect(bar).not.toHaveAttribute('position');

    rerender(
      <AppBar as='nav' position='sticky' style={{ position: 'relative' }}>
        Tools
      </AppBar>
    );
    expect(bar).toHaveStyle({ position: 'relative' });
  });
});
