import { render } from '@testing-library/react';
import { Tab, Tabs, TabBody, styleReset } from 'kit95';
import { createRef } from 'react';

import themes from '../../../../packages/kit95/src/common/themes';
import { themesToCss } from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';

import surfaceCss from './Surface.css?raw';
import tabCss from './Tab.css?raw';
import bodyCss from './TabBody.css?raw';
import listCss from './Tabs.css?raw';

const tabsCss = [listCss, surfaceCss, bodyCss, tabCss].join('\n');

describe('Tab styles', () => {
  beforeAll(() =>
    injectStyle(
      [
        styleReset,
        themesToCss(themes),
        tabsCss,
        '.grid { display: grid; }'
      ].join('\n')
    )
  );

  it('applies theme changes and keeps refs, custom elements and caller styles', () => {
    const tab = createRef<HTMLButtonElement>();
    const panel = createRef<HTMLDivElement>();
    const example = (theme: typeof themes.original) => (
      <div data-kit95-theme={theme.name}>
        <Tabs value='a'>
          <Tab value='a' ref={tab}>
            Settings
          </Tab>
        </Tabs>
        <TabBody as='section' ref={panel} style={{ height: 200 }}>
          Content
        </TabBody>
      </div>
    );

    const { getByRole, rerender } = render(example(themes.original));
    const tabEl = getByRole('tab', { selected: true });
    expect(tab.current).toBe(tabEl);
    expect(tabEl).toHaveStyle({ backgroundColor: themes.original.material });
    expect(panel.current?.tagName).toBe('SECTION');
    expect(panel.current?.style.height).toBe('200px');

    rerender(example(themes.blue));
    expect(panel.current).toHaveStyle({
      backgroundColor: themes.blue.material
    });
    expect(tabEl).toHaveStyle({ backgroundColor: themes.blue.material });
  });

  it('uses the disabled foreground for native and ARIA-disabled tabs', () => {
    const { getAllByRole } = render(
      <div data-kit95-theme={themes.blue.name}>
        <Tabs>
          <Tab value='a' disabled>
            Files
          </Tab>
          <Tab value='b' aria-disabled='true'>
            Tools
          </Tab>
        </Tabs>
      </div>
    );
    for (const tab of getAllByRole('tab')) {
      expect(tab).toHaveStyle({ color: themes.blue.materialTextDisabled });
    }
  });

  it('hides <Tab hidden> and <TabBody as="section" hidden> when styleReset is loaded', () => {
    const { getByTestId } = render(
      <>
        <Tabs value='a'>
          <Tab value='a' data-testid='visible-tab'>
            Visible
          </Tab>
          <Tab value='b' hidden data-testid='hidden-tab'>
            Hidden
          </Tab>
        </Tabs>
        <TabBody as='section' data-testid='visible-body'>
          Visible panel
        </TabBody>
        <TabBody as='section' hidden data-testid='hidden-body'>
          Hidden panel
        </TabBody>
      </>
    );

    expect(getComputedStyle(getByTestId('visible-tab')).display).toBe('flex');
    expect(getComputedStyle(getByTestId('hidden-tab')).display).toBe('none');
    expect(getComputedStyle(getByTestId('visible-body')).display).toBe('block');
    expect(getComputedStyle(getByTestId('hidden-body')).display).toBe('none');
  });

  it('hides custom grid layouts and restores them when shown', () => {
    const renderExample = (hidden: boolean) => (
      <>
        <Tabs value='a'>
          <Tab value='a'>Active</Tab>
          <Tab
            className='grid'
            value='b'
            hidden={hidden}
            data-testid='grid-tab'
          >
            Custom tab
          </Tab>
        </Tabs>
        <TabBody
          className='grid'
          as='section'
          hidden={hidden}
          data-testid='grid-panel'
        >
          Custom panel
        </TabBody>
      </>
    );

    const { getByTestId, rerender } = render(renderExample(true));
    expect(getComputedStyle(getByTestId('grid-tab')).display).toBe('none');
    expect(getComputedStyle(getByTestId('grid-panel')).display).toBe('none');

    rerender(renderExample(false));
    expect(getComputedStyle(getByTestId('grid-tab')).display).toBe('grid');
    expect(getComputedStyle(getByTestId('grid-panel')).display).toBe('grid');

    rerender(renderExample(true));
    expect(getComputedStyle(getByTestId('grid-tab')).display).toBe('none');
    expect(getComputedStyle(getByTestId('grid-panel')).display).toBe('none');
  });

  it('keeps hidden rules more specific than the base classes', () => {
    expect(tabsCss).toContain('.kit95-tabs {');
    expect(tabsCss).toContain('.kit95-tab {');
    expect(tabsCss).toContain('.kit95-tab[hidden] {');
    expect(tabsCss).toContain('.kit95-tab-body:where(:not([hidden])) {');
    expect(tabsCss).toContain('.kit95-tab-body[hidden] {');
    expect(tabsCss).toContain(".kit95-tab:where([aria-selected='true']) {");
    expect(tabsCss).not.toContain(':where(.kit95-tab');
  });
});
