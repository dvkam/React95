import { render } from '@testing-library/react';
import React from 'react';

import { injectStyle } from '../../test/injectStyle';
import { Monitor } from './Monitor';

import css from './Monitor.css?raw';

beforeAll(() => injectStyle(css));

describe('<Monitor />', () => {
  it('should render', () => {
    const { container } = render(<Monitor />);
    const monitorElement = container.firstElementChild;

    expect(monitorElement).toBeInTheDocument();
  });

  it('should handle custom props', () => {
    const customProps: React.HTMLAttributes<HTMLDivElement> = {
      title: 'potatoe'
    };
    const { container } = render(<Monitor {...customProps} />);
    const monitorElement = container.firstElementChild;

    expect(monitorElement).toHaveAttribute('title', 'potatoe');
  });

  describe('prop: backgroundStyles', () => {
    it('should forward styles to background element', () => {
      const { getByTestId } = render(
        <Monitor backgroundStyles={{ backgroundColor: 'papayawhip' }} />
      );
      const backgroundElement = getByTestId('background');

      expect(backgroundElement).toHaveAttribute(
        'style',
        'background-color: papayawhip;'
      );
    });
  });

  describe('prop: children', () => {
    it('children should be rendered in background element', () => {
      const { getByTestId } = render(<Monitor>Hi!</Monitor>);
      const backgroundElement = getByTestId('background');

      expect(backgroundElement.innerHTML).toBe('Hi!');
    });
  });

  it('keeps wrapper and screen styles independent', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { getByTestId } = render(
      <Monitor
        ref={ref}
        as='section'
        className='custom'
        style={{ padding: 4 }}
        backgroundStyles={{ background: 'blue' }}
      />
    );
    expect(ref.current?.tagName).toBe('SECTION');
    expect(ref.current).toHaveClass('kit95-monitor', 'custom');
    expect(ref.current).toHaveStyle({ padding: '4px' });
    expect(getByTestId('background')).toHaveClass(
      'kit95-monitor-screen',
      'kit95-scrollview'
    );
    expect(getByTestId('background')).toHaveStyle({
      backgroundColor: 'rgb(0, 0, 255)',
      padding: '2px',
      borderTopWidth: '2px'
    });
  });
});
