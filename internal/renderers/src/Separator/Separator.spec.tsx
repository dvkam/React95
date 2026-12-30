import { fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';

import { injectStyle } from '../../test/injectStyle';
import { Separator } from './Separator';

import css from './Separator.css?raw';

beforeAll(() => injectStyle(css));

describe('<Separator />', () => {
  it('defaults to a full-width horizontal line', () => {
    const { container } = render(<Separator />);
    expect(container.firstElementChild).toHaveStyle({
      width: '100%',
      borderTopWidth: '1px'
    });
  });

  it.each([
    ['53px', '53px'],
    ['85%', '85%'],
    [25, '25px']
  ] as const)('uses size %s along the selected axis', (size, length) => {
    const { container, rerender } = render(<Separator size={size} />);
    const line = container.firstElementChild;
    expect(line).toHaveStyle({ width: length, borderTopWidth: '1px' });
    rerender(<Separator size={size} orientation='vertical' />);
    expect(line).not.toHaveAttribute('size');
    expect(line).not.toHaveAttribute('orientation');
    expect(line).toHaveStyle({ height: length, borderLeftWidth: '1px' });
    expect(line).not.toHaveStyle({ width: length });
  });

  it('preserves zero and keeps nested default sizes independent', () => {
    const { getByTestId } = render(
      <Separator size={0} data-testid='outer'>
        <Separator data-testid='inner' />
      </Separator>
    );
    expect(getByTestId('outer')).toHaveStyle({ width: '0px' });
    expect(getByTestId('inner')).toHaveStyle({ width: '100%' });
  });

  it('forwards the target ref and event and includes the base class once', () => {
    const ref = createRef<HTMLAnchorElement>();
    let destination = '';
    const { getByRole } = render(
      <Separator
        as='a'
        href='#tools'
        className='kit95-separator custom'
        ref={ref}
        onClick={event => {
          event.preventDefault();
          destination = event.currentTarget.hash;
        }}
      >
        Tools
      </Separator>
    );
    const link = getByRole('link');
    expect(ref.current).toBe(link);
    expect(link.className).toBe('kit95-separator custom');
    fireEvent.click(link);
    expect(destination).toBe('#tools');
  });
});
