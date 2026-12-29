import { fireEvent, render } from '@testing-library/react';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';

import { renderWithTheme } from '../../test/utils';
import { MenuList, MenuListItem } from '../MenuList/MenuList';
import { Radio } from './Radio';

describe('<Radio />', () => {
  describe('label', () => {
    it('renders', () => {
      const labelText = 'Swag';
      const { getByLabelText } = renderWithTheme(<Radio label={labelText} />);
      expect(getByLabelText(labelText)).toBeInTheDocument();
    });
  });

  describe('prop: onChange', () => {
    it('should be called when Radio is clicked', () => {
      const handleChange = vi.fn(
        (event: React.ChangeEvent<HTMLInputElement>) => event.target.checked
      );

      const { getByRole } = renderWithTheme(
        <Radio onChange={handleChange} value='swag' />
      );

      getByRole('radio').click();

      expect(handleChange).toHaveBeenCalledTimes(1);
    });
  });

  it.each(['controlled', 'uncontrolled'])(
    'reports only accepted changes in %s groups',
    mode => {
      const changes: string[] = [];
      const inputs: string[] = [];
      let blocked = true;
      function Group() {
        const [value, setValue] = useState('brief');
        return (
          <form aria-label='Format'>
            {['brief', 'full'].map(format => (
              <Radio
                key={format}
                name='format'
                label={format}
                value={format}
                {...(mode === 'controlled'
                  ? { checked: value === format }
                  : { defaultChecked: format === 'brief' })}
                onClick={event => {
                  if (blocked) event.preventDefault();
                }}
                onInput={event => {
                  expect(event.type).toBe('input');
                  inputs.push(event.currentTarget.value);
                }}
                onChange={event => {
                  expect(event.type).toBe(
                    mode === 'controlled' ? 'change' : 'input'
                  );
                  expect(event.nativeEvent.type).toBe(
                    mode === 'controlled' ? 'click' : 'input'
                  );
                  expect(event.currentTarget).toBe(event.target);
                  expect(event.currentTarget).toBeChecked();
                  changes.push(event.currentTarget.value);
                  setValue(event.currentTarget.value);
                }}
              />
            ))}
          </form>
        );
      }
      const { getByRole } = render(<Group />);
      const full = getByRole('radio', { name: 'full' });
      const brief = getByRole('radio', { name: 'brief' });
      const form = getByRole('form') as HTMLFormElement;
      const read = () => new FormData(form).get('format');
      expect(fireEvent.click(full)).toBe(false);
      expect(read()).toBe('brief');
      blocked = false;
      full.addEventListener('click', event => event.preventDefault(), {
        capture: true,
        once: true
      });
      expect(fireEvent.click(full)).toBe(false);
      expect(read()).toBe('brief');
      fireEvent.click(brief);
      expect(changes).toEqual([]);
      expect(inputs).toEqual([]);
      fireEvent.click(full);
      expect(read()).toBe('full');
      fireEvent.click(full);
      expect(changes).toEqual(['full']);
      expect(inputs).toEqual(['full']);
      fireEvent.click(brief);
      expect(read()).toBe('brief');
      expect(changes).toEqual(['full', 'brief']);
      expect(inputs).toEqual(['full', 'brief']);
      fireEvent.input(brief);
      expect(inputs).toEqual(['full', 'brief', 'brief']);
      expect(changes).toEqual(['full', 'brief']);
    }
  );

  it('passes the same React input event to both uncontrolled callbacks', () => {
    const parent = vi.fn();
    const input = vi.fn();
    const change = vi.fn((event: React.ChangeEvent<HTMLInputElement>) => {
      event.preventDefault();
      event.stopPropagation();
    });
    const { getByRole } = render(
      <form onInput={parent}>
        <Radio onChange={change} onInput={input} />
      </form>
    );
    const radio = getByRole('radio');
    fireEvent.click(radio);
    const event = change.mock.calls[0]?.[0];
    expect(event).toBeDefined();
    expect(input.mock.calls[0]?.[0]).toBe(event);
    expect(event?.nativeEvent.target).toBe(radio);
    expect(event?.nativeEvent.cancelable).toBe(false);
    expect(event?.isDefaultPrevented()).toBe(true);
    expect(event?.isPropagationStopped()).toBe(true);
    expect(parent).not.toHaveBeenCalled();
    expect(radio).toBeChecked();
  });

  describe('prop: disabled', () => {
    it('should disable radio', () => {
      const handleChange = vi.fn();

      const { getByRole } = renderWithTheme(<Radio disabled />);
      const checkbox = getByRole('radio');
      expect(checkbox).toHaveAttribute('disabled');

      checkbox.click();
      expect(handleChange).not.toHaveBeenCalled();
    });
    it('should be overridden by props', () => {
      const { getByRole, rerender } = renderWithTheme(<Radio disabled />);
      rerender(<Radio disabled={false} />);
      const checkbox = getByRole('radio');
      expect(checkbox).not.toHaveAttribute('disabled');
    });
  });

  describe('controlled', () => {
    it('should check the radio', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Radio checked={false} readOnly />
      );

      const input = getByRole('radio', { checked: false });
      rerender(<Radio checked readOnly />);
      expect(getByRole('radio', { checked: true })).toBe(input);
      expect(getByRole('presentation').firstChild).toHaveAttribute(
        'data-testid',
        'checkmarkIcon'
      );
    });

    it('should uncheck the radio', () => {
      const { getByRole, rerender } = renderWithTheme(
        <Radio checked readOnly />
      );
      const input = getByRole('radio', { checked: true });
      rerender(<Radio checked={false} readOnly />);
      expect(getByRole('radio', { checked: false })).toBe(input);
      expect(getByRole('presentation').firstChild).toBeNull();
    });
  });

  describe('SwitchBase integration', () => {
    it('forwards ref to the radio input and sets data-disabled on the label', () => {
      const ref = createRef<HTMLInputElement>();
      const { container } = renderWithTheme(
        <Radio disabled label='Pear' ref={ref} />
      );

      const labelEl = container.querySelector('label');
      expect(labelEl).toHaveClass('kit95-switch');
      expect(labelEl).toHaveAttribute('data-disabled', '');
      expect(labelEl).not.toHaveAttribute('disabled');
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current).toHaveClass('kit95-switch__input');
    });

    it('renders inside MenuListItem with menuitem role', () => {
      const { container } = renderWithTheme(
        <MenuList>
          <MenuListItem>
            <Radio label='Menu Radio' />
          </MenuListItem>
        </MenuList>
      );

      expect(
        container.querySelector('[role="menuitem"] .kit95-switch')
      ).toBeInTheDocument();
    });

    it('mounts custom input components passed via the as prop', () => {
      const CustomInput = (
        props: React.InputHTMLAttributes<HTMLInputElement>
      ) => <input data-custom-input='true' {...props} />;
      const { getByRole } = renderWithTheme(
        <Radio as={CustomInput} label='Custom Input' />
      );

      const radioEl = getByRole('radio');
      expect(radioEl).toHaveAttribute('data-custom-input', 'true');
      expect(radioEl).toHaveClass('kit95-switch__input');
      expect(radioEl).not.toHaveAttribute('as');
    });

    it('renders the checked control and its label on the server', () => {
      const html = renderToString(
        <Radio defaultChecked label='Pear' name='fruit' />
      );
      expect(html).toContain('type="radio"');
      expect(html).toContain('checked=""');
      expect(html).toContain('Pear');
      expect(html).not.toContain('<style');
    });
  });
});
