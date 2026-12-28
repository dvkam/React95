import { act, fireEvent } from '@testing-library/react';

import { renderWithTheme } from '../../test/utils';
import { ColorInput } from './ColorInput';

function rgb2hex(str: string) {
  const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(str);
  function hex(x: string) {
    return `0${parseInt(x, 10).toString(16)}`.slice(-2);
  }
  return rgb?.[1] && rgb[2] && rgb[3]
    ? `#${hex(rgb[1])}${hex(rgb[2])}${hex(rgb[3])}`
    : '';
}

describe('<ColorInput />', () => {
  it('should call handlers', () => {
    const color = '#f0f0dd';
    const onChange = vi.fn();
    const { container } = renderWithTheme(<ColorInput onChange={onChange} />);
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;
    fireEvent.change(input, { target: { value: color } });
    expect(onChange).toBeCalledTimes(1);
  });

  it('should properly pass value to input element', () => {
    const color = '#f0f0dd';
    const { container } = renderWithTheme(<ColorInput value={color} />);
    const input = container.querySelector(`[type="color"]`) as HTMLInputElement;

    expect(input.value).toBe(color);
  });
  it('should display current color', () => {
    const color = '#f0f0dd';
    const { getByRole } = renderWithTheme(<ColorInput value={color} />);
    const colorPreview = getByRole('presentation');
    const displayedColor = window.getComputedStyle(
      colorPreview,
      null
    ).background;

    const displayedColorHex = rgb2hex(displayedColor);
    expect(displayedColorHex).toBe(color);
  });

  describe('prop: disabled', () => {
    it('should render disabled input', () => {
      const { container } = renderWithTheme(<ColorInput disabled />);
      const input = container.querySelector(`[type="color"]`);

      expect(input).toHaveAttribute('disabled');
    });

    it('should be overridden by props', () => {
      const { container, rerender } = renderWithTheme(<ColorInput disabled />);
      rerender(<ColorInput disabled={false} />);
      const input = container.querySelector(`[type="color"]`);

      expect(input).not.toHaveAttribute('disabled');
    });
  });
});

it.each([true, false])(
  'reports the same color again after reset with an immediate edit set to %s',
  async immediate => {
    const seen: string[] = [];
    const { container, getByRole } = renderWithTheme(
      <form>
        <ColorInput
          name='ink'
          defaultValue='#112233'
          onInput={event => seen.push('input ' + event.currentTarget.value)}
          onChange={event => seen.push('change ' + event.currentTarget.value)}
        />
      </form>
    );
    const input = container.querySelector('input');
    if (!input?.form) throw new Error('Missing color field');
    const form = input.form;
    const choose = () => {
      fireEvent.input(input, { target: { value: '#aabbcc' } });
      fireEvent.change(input);
    };
    choose();
    expect(seen).toEqual(['input #aabbcc', 'change #aabbcc']);
    if (immediate) form.reset();
    else {
      await act(async () => {
        form.reset();
        await new Promise(resolve => setTimeout(resolve, 0));
      });
    }
    expect(new FormData(form).get('ink')).toBe('#112233');
    expect(seen).toHaveLength(2);
    choose();
    expect(new FormData(form).get('ink')).toBe('#aabbcc');
    expect(getByRole('presentation')).toHaveStyle({ background: '#aabbcc' });
    expect(seen).toEqual([
      'input #aabbcc',
      'change #aabbcc',
      'input #aabbcc',
      'change #aabbcc'
    ]);
  }
);

it('reports one proposal when the browser normalizes a controlled color', () => {
  const seen: string[] = [];
  const { container } = renderWithTheme(
    <ColorInput
      value='#A1B2C3'
      onChange={event => seen.push(event.currentTarget.value)}
    />
  );
  const input = container.querySelector('input');
  if (!input) throw new Error('Missing color field');
  fireEvent.input(input, { target: { value: '#aabbcc' } });
  fireEvent.change(input);
  expect(input).toHaveValue('#a1b2c3');
  expect(seen).toEqual(['#aabbcc']);
});
