import { fireEvent, render } from '@testing-library/react';
import { Slider } from 'kit95';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themesToCss } from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';

import comparisonCss from '../VersionCompare/VersionCompare.css?inline';
import sliderCss from './Slider.css?inline';

beforeAll(() => injectStyle([themesToCss(themes), sliderCss].join('\n')));
describe('themed Slider', () => {
  it('keeps form state and focus when the parent theme changes', () => {
    const ref = createRef<HTMLDivElement>();
    const tree = (theme: typeof themes.original) => (
      <div data-kit95-theme={theme.name}>
        <form>
          <Slider
            as='section'
            className='custom'
            name='gain'
            ref={ref}
            aria-label='Gain'
            defaultValue={5}
          />
          <div data-kit95-theme='matrix'>
            <Slider aria-label='Tone' disabled />
          </div>
        </form>
      </div>
    );
    const { getByRole, rerender } = render(tree(themes.original));
    const input = getByRole('slider', { name: 'Gain' });
    const tone = getByRole('slider', { name: 'Tone' });
    expect(ref.current?.tagName).toBe('SECTION');
    expect(ref.current).toHaveClass('kit95-slider', 'custom');
    expect(tone).toBeDisabled();
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    rerender(tree(themes.redWine));
    expect(input).toHaveFocus();
    expect(input).toHaveValue('6');

    expect(ref.current?.querySelector('.kit95-slider-thumb')).toHaveStyle({
      backgroundColor: themes.redWine.material
    });
    expect(
      tone.parentElement?.querySelector('.kit95-slider-thumb')
    ).toHaveStyle({ backgroundColor: themes.matrix.borderLightest });
  });

  it('preserves vertical dimensions when VersionCompare loads last', () => {
    onTestFinished(injectStyle(comparisonCss));
    const { container } = render(
      <Slider orientation='vertical' marks aria-label='Volume' />
    );
    expect(container.querySelector('.kit95-slider-thumb')).toHaveStyle({
      width: '32px',
      height: '18px'
    });
    expect(container.querySelector('.kit95-slider-tick')).toHaveStyle({
      width: '6px'
    });
  });

  it('renders the fractional value and thumb position on the server', () => {
    const html = renderToString(
      <Slider
        aria-label='Level'
        variant='flat'
        step={0.1}
        defaultValue={0.5}
        min={0}
        max={1}
      />
    );
    expect(html).not.toContain('<style');
    expect(html).toContain('--kit95-slider-position:50%');
    expect(html).toContain('value="0.5"');
    expect(html).toContain('data-kit95-native-preview');
    expect(html).not.toContain('aria-valuenow');
  });
});
