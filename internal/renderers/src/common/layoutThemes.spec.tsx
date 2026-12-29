import { fireEvent, render } from '@testing-library/react';
import {
  AppBar,
  ColorInput,
  DatePicker,
  Frame,
  Handle,
  Separator,
  Toolbar
} from 'kit95';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themesToCss } from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';

import appBarCss from '../AppBar/AppBar.css?raw';
import colorInputCss from '../ColorInput/ColorInput.css?raw';
import frameCss from '../Frame/Frame.css?raw';
import handleCss from '../Handle/Handle.css?raw';
import separatorCss from '../Separator/Separator.css?raw';
import toolbarCss from '../Toolbar/Toolbar.css?raw';

beforeAll(() =>
  injectStyle(
    [
      themesToCss(themes),
      appBarCss,
      frameCss,
      handleCss,
      separatorCss,
      toolbarCss,
      colorInputCss
    ].join('\n')
  )
);

describe('layout controls', () => {
  it('keeps custom elements, refs and consumer styles', () => {
    const remove = injectStyle(
      '.tools .kit95-handle, .tools .kit95-separator { height: 18px; }'
    );
    try {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <Toolbar className='tools' as='nav'>
          <Handle as='span' size={20} />
          <Separator ref={ref} orientation='vertical' size='2rem' />
        </Toolbar>
      );
      const toolbar = container.firstElementChild;
      expect(toolbar?.tagName).toBe('NAV');
      expect(toolbar).toHaveClass('kit95-toolbar');
      expect(toolbar?.firstElementChild?.tagName).toBe('SPAN');
      expect(toolbar?.firstElementChild).toHaveStyle({ height: '18px' });
      expect(toolbar?.lastElementChild).toBe(ref.current);
      expect(ref.current).toHaveStyle({ height: '18px' });
      expect(ref.current).not.toHaveAttribute('orientation');
      expect(ref.current).not.toHaveAttribute('size');
    } finally {
      remove();
    }
  });

  it('infers the event target and forwards props when Separator renders an anchor', () => {
    let destination = '';
    const { getByRole } = render(
      <Separator
        as='a'
        href='#tools'
        onClick={event => {
          event.preventDefault();
          destination = event.currentTarget.hash;
        }}
      >
        Tools
      </Separator>
    );
    fireEvent.click(getByRole('link'));
    expect(destination).toBe('#tools');
  });

  it('keeps nested theme colors when the outer theme changes', () => {
    const tree = (theme: typeof themes.original) => (
      <div data-kit95-theme={theme.name}>
        <AppBar position='relative'>
          <Frame as='article' className='custom'>
            Outer
          </Frame>
          <div data-kit95-theme='matrix'>
            <Frame variant='field' shadow>
              Inner
            </Frame>
          </div>
        </AppBar>
      </div>
    );
    const { getByText, getByRole, rerender } = render(tree(themes.original));
    expect(getByRole('banner')).toHaveStyle({ position: 'relative' });
    const outer = getByText('Outer');
    const inner = getByText('Inner');
    expect(outer.tagName).toBe('ARTICLE');
    expect(outer).toHaveClass('kit95-frame', 'custom');
    expect(outer).toHaveStyle({ backgroundColor: themes.original.material });
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.canvas });
    rerender(tree(themes.redWine));
    expect(outer).toHaveStyle({ backgroundColor: themes.redWine.material });
    expect(inner).toHaveStyle({ backgroundColor: themes.matrix.canvas });
  });

  it('includes the toolbar and its controls in server markup', () => {
    const html = renderToString(
      <AppBar>
        <Toolbar noPadding>
          <Handle size={25} />
          <Separator orientation='vertical' size={28} />
          <Frame shadow variant='field'>
            Ready
          </Frame>
        </Toolbar>
      </AppBar>
    );
    expect(html).toContain('kit95-toolbar');
    expect(html).toContain('--kit95-handle-size:25px');
    expect(html).toContain('--kit95-separator-size:28px');
    expect(html).not.toContain('<style');
  });

  it('supplies the internal separator and toolbar styles to ColorInput and DatePicker', () => {
    const { container } = render(
      <>
        <ColorInput />
        <DatePicker date='1995-08-24' />
      </>
    );
    expect(container.querySelector('.kit95-separator')).toHaveStyle({
      height: '21px',
      borderLeftWidth: '2px'
    });
    const rows = container.querySelectorAll('.kit95-toolbar');
    expect(rows).toHaveLength(2);
    for (const row of rows)
      expect(row).toHaveStyle({ display: 'flex', padding: '0px' });
  });
});
