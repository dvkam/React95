import { render } from '@testing-library/react';

import { injectStyle } from '../../test/injectStyle';
import { Frame } from './Frame';

import css from './Frame.css?raw';

beforeAll(() => injectStyle(css));

describe('<Frame />', () => {
  it('should render frame', () => {
    const { container } = render(<Frame />);
    const frame = container.firstElementChild;

    expect(frame).toBeInTheDocument();
  });

  it('should render custom styles', () => {
    const { container } = render(
      <Frame style={{ backgroundColor: 'papayawhip' }} />
    );
    const frame = container.firstElementChild;

    expect(frame).toHaveAttribute('style', 'background-color: papayawhip;');
  });

  it('should render children', async () => {
    const { findByText } = render(
      <Frame>
        <span>Cool frame</span>
      </Frame>
    );
    const content = await findByText(/cool frame/i);

    expect(content).toBeInTheDocument();
  });

  it('should render custom props', () => {
    const customProps = { title: 'frame' };
    const { container } = render(<Frame {...customProps} />);
    const frame = container.firstElementChild;

    expect(frame).toHaveAttribute('title', 'frame');
  });

  it.each([
    ['outside', 'window'],
    ['inside', 'button'],
    ['well', 'status']
  ] as const)(
    'renders the same border and shadow for %s and %s',
    (alias, variant) => {
      const { getByText } = render(
        <>
          <Frame variant={alias} shadow>
            Legacy
          </Frame>
          <Frame variant={variant} shadow>
            Current
          </Frame>
        </>
      );
      const legacy = getComputedStyle(getByText('Legacy'));
      const current = getComputedStyle(getByText('Current'));
      expect(legacy.borderTopColor).toBe(current.borderTopColor);
      expect(legacy.boxShadow).toBe(current.boxShadow);
      expect(current.boxShadow).toContain('4px 4px 10px');
      expect(current.boxShadow.includes('inset')).toBe(variant !== 'status');
    }
  );

  it('applies the field palette to plain HTML in a nested theme', () => {
    const { getByText } = render(
      <>
        <style>
          {'.inner { --kit95-canvas: #123456; --kit95-canvas-text: #eeeeee; }'}
        </style>
        <div className='kit95-frame'>
          <div className='inner'>
            <div className='kit95-frame' data-variant='field'>
              Field
            </div>
          </div>
        </div>
      </>
    );
    expect(getByText('Field')).toHaveStyle({
      backgroundColor: 'rgb(18, 52, 86)',
      color: 'rgb(238, 238, 238)'
    });
  });
});
