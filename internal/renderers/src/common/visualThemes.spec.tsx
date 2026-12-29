import { render } from '@testing-library/react';
import { Avatar, Counter, Hourglass, Monitor } from 'kit95';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themesToCss } from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';

import avatarCss from '../Avatar/Avatar.css?raw';
import counterCss from '../Counter/Counter.css?raw';
import monitorCss from '../Monitor/Monitor.css?raw';

beforeAll(() =>
  injectStyle(
    [themesToCss(themes), monitorCss, avatarCss, counterCss].join('\n')
  )
);

describe('visual controls', () => {
  it('keeps the nested theme when the outer theme changes', () => {
    const ref = createRef<HTMLDivElement>();
    const tree = (theme: typeof themes.original) => (
      <div data-kit95-theme={theme.name}>
        <Monitor
          ref={ref}
          className='custom'
          backgroundStyles={{ background: '#008080' }}
        >
          <div data-kit95-theme='matrix'>
            <Avatar as='span'>MK</Avatar>
            <Counter value={95} />
          </div>
        </Monitor>
      </div>
    );
    const { getByText, getByTestId, rerender } = render(tree(themes.original));
    expect(ref.current).toHaveClass('kit95-monitor', 'custom');
    const body = getByTestId('background').parentElement;
    expect(body).toHaveStyle({ backgroundColor: themes.original.material });
    expect(getByTestId('background')).toHaveStyle({
      backgroundColor: '#008080'
    });
    const inner = getByText('MK');
    expect(inner.tagName).toBe('SPAN');
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.material });
    expect(ref.current?.querySelector('.kit95-counter')).toHaveStyle({
      borderTopColor: themes.matrix.borderDark
    });
    rerender(tree(themes.redWine));
    expect(body).toHaveStyle({ backgroundColor: themes.redWine.material });
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.material });
  });

  it('renders sizes and values on the server without embedding the animation', () => {
    const html = renderToString(
      <Monitor>
        <Avatar size={24} square>
          AB
        </Avatar>
        <Hourglass size={21} />
        <Counter size='sm' value={95} />
      </Monitor>
    );
    expect(html).toContain('--kit95-avatar-size:24px');
    expect(html).toContain('--kit95-hourglass-size:21px');
    expect(html.match(/data-digit="[0-9]"/g)).toEqual([
      'data-digit="0"',
      'data-digit="9"',
      'data-digit="5"'
    ]);
    expect(html).not.toContain('data:image/gif');
    expect(html).not.toContain('<style');
  });
});
