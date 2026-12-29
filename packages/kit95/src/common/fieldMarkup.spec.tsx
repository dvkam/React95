import { render } from '@testing-library/react';
import { createRef, forwardRef } from 'react';
import { renderToString } from 'react-dom/server';

import { injectStyle } from '../../test/injectStyle';
import { ColorInput, Radio, TextInput } from '../index';

import colorInputCss from '../ColorInput/ColorInput.css?raw';

describe('input markup in the root entry', () => {
  beforeAll(() => injectStyle(colorInputCss));
  it('forwards custom input targets and refs without applying as to the frame', () => {
    const Target = forwardRef<
      HTMLInputElement,
      React.InputHTMLAttributes<HTMLInputElement>
    >((props, ref) => <input {...props} data-custom='' ref={ref} />);
    const ref = createRef<HTMLInputElement>();
    const color = createRef<HTMLInputElement>();
    const { container } = render(
      <>
        <TextInput as={Target} className='title' ref={ref} />
        <ColorInput as={Target} className='swatch' ref={color} />
      </>
    );
    expect(container.querySelectorAll('input[data-custom]')).toHaveLength(2);
    expect(ref.current?.parentElement).toHaveClass('kit95-text-input', 'title');
    expect(color.current).toHaveClass('kit95-color-input__input', 'swatch');
    expect(color.current).toHaveStyle({ position: 'absolute' });
    expect(container.querySelector('[as]')).toBeNull();
  });

  it('renders the initial values and control classes on the server', () => {
    const html = renderToString(
      <form>
        <TextInput multiline defaultValue='Notes' />
        <Radio label='Update' value={false} defaultChecked />
        <ColorInput defaultValue='#008080' />
      </form>
    );
    expect(html).toContain('kit95-text-input');
    expect(html).toContain('Notes');
    expect(html).toContain('kit95-radio');
    expect(html).toContain('checked=""');
    expect(html).toContain('kit95-color-input');
    expect(html).toContain('#008080');
    expect(html).not.toContain('<style');
  });
});
