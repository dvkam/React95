import { fireEvent, render } from '@testing-library/react';
import { createRef, forwardRef } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import {
  themeToCss,
  themesToCss
} from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';
import { renderWithTheme } from '../../test/utils';
import { ColorInput } from '../ColorInput/ColorInput';
import { blockSizes } from '../common/system';
import { DatePicker } from '../DatePicker/DatePickerStandalone';
import { NumberInput } from '../NumberInput/NumberInput';
import { Select } from '../Select/SelectStandalone';
import { WindowHeader } from '../Window/Window';
import { BUTTON_CLASS_NAME, Button, StyledButton } from './Button';

import colorInputCss from '../ColorInput/ColorInput.css?raw';
import numberInputCss from '../NumberInput/NumberInput.css?raw';
import selectCss from '../Select/Select.css?raw';
import windowCss from '../Window/Window.css?raw';
import buttonCss from './Button.css?inline';

const defaultProps = {
  children: 'click me'
};

describe('<Button />', () => {
  beforeAll(() =>
    injectStyle([buttonCss, windowCss, colorInputCss].join('\n'))
  );

  it('renders a native button with default attributes and children', () => {
    const { getByRole } = render(<Button {...defaultProps} />);
    const button = getByRole('button');

    expect(button).toBeInTheDocument();
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass(BUTTON_CLASS_NAME);
    expect(button).toHaveAttribute('data-variant', 'default');
    expect(button).toHaveAttribute('data-size', 'md');
    expect(button.innerHTML).toBe('click me');
    expect(StyledButton).toBe(Button);
  });

  it('handles different button types and merges className and style', () => {
    const { getByRole } = render(
      <Button
        {...defaultProps}
        type='submit'
        className='custom-button'
        style={{ marginLeft: 8 }}
      />
    );
    const button = getByRole('button');

    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveClass(BUTTON_CLASS_NAME, 'custom-button');
    expect(button).toHaveStyle({ marginLeft: '8px' });
  });

  it('handles click properly', () => {
    const onButtonClick = vi.fn();
    const { getByRole } = render(
      <Button {...defaultProps} onClick={onButtonClick} />
    );
    const button = getByRole('button');

    fireEvent.click(button);

    expect(onButtonClick).toHaveBeenCalledTimes(1);
  });

  it('supports polymorphic rendering via the as prop', () => {
    const { getByTestId } = render(
      <Button as='div' data-testid='div-button' disabled variant='raised'>
        Div trigger
      </Button>
    );
    const divButton = getByTestId('div-button');

    expect(divButton.tagName).toBe('DIV');
    expect(divButton).toHaveClass(BUTTON_CLASS_NAME);
    expect(divButton).toHaveAttribute('data-variant', 'raised');
    expect(divButton).toHaveAttribute('data-disabled', '');
    expect(divButton).not.toHaveAttribute('disabled');
    expect(divButton).not.toHaveAttribute('type');
  });

  describe('variants and layout props', () => {
    it('sets data-variant and disabled attributes for all variants', () => {
      const variants = ['default', 'raised', 'flat', 'thin', 'menu'] as const;
      const { getByRole, rerender } = render(
        <Button {...defaultProps} disabled />
      );
      const button = getByRole('button');

      variants.forEach(variant => {
        rerender(<Button {...defaultProps} disabled variant={variant} />);
        expect(button).toHaveAttribute('data-variant', variant);
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute('data-disabled', '');
      });
    });

    it('handles primary and active state attributes', () => {
      const { getByRole, rerender } = render(
        <Button {...defaultProps} primary active />
      );
      const button = getByRole('button');

      expect(button).toHaveAttribute('data-primary', '');
      expect(button).toHaveAttribute('data-active', '');

      rerender(<Button {...defaultProps} primary={false} active={false} />);
      expect(button).not.toHaveAttribute('data-primary');
      expect(button).not.toHaveAttribute('data-active');
    });

    it('handles fullWidth prop', () => {
      const { getByRole, rerender } = render(
        <Button {...defaultProps} fullWidth />
      );
      const button = getByRole('button');

      expect(button).toHaveAttribute('data-full-width', '');
      expect(getComputedStyle(button).width).toBe('100%');

      rerender(<Button {...defaultProps} fullWidth={false} />);

      expect(button).not.toHaveAttribute('data-full-width');
      expect(getComputedStyle(button).width).toBe('auto');
    });

    it('handles button sizes properly', () => {
      const { getByRole, rerender } = render(
        <Button {...defaultProps} size='sm' />
      );
      const button = getByRole('button');

      expect(button).toHaveAttribute('data-size', 'sm');
      expect(getComputedStyle(button).height).toBe(blockSizes.sm);

      rerender(<Button {...defaultProps} size='md' />);
      expect(button).toHaveAttribute('data-size', 'md');
      expect(getComputedStyle(button).height).toBe(blockSizes.md);

      rerender(<Button {...defaultProps} size='lg' />);
      expect(button).toHaveAttribute('data-size', 'lg');
      expect(getComputedStyle(button).height).toBe(blockSizes.lg);
    });

    it('handles square prop across sizes and lets fullWidth override width', () => {
      const { getByRole, rerender } = render(
        <Button {...defaultProps} square size='md' />
      );
      const button = getByRole('button');

      expect(button).toHaveAttribute('data-square', '');
      expect(getComputedStyle(button).padding).toBe('0px');
      expect(getComputedStyle(button).width).toBe(blockSizes.md);

      rerender(<Button {...defaultProps} square size='sm' />);
      expect(getComputedStyle(button).width).toBe(blockSizes.sm);

      rerender(<Button {...defaultProps} square size='lg' />);
      expect(getComputedStyle(button).width).toBe(blockSizes.lg);

      rerender(<Button {...defaultProps} square fullWidth size='lg' />);
      expect(getComputedStyle(button).width).toBe('100%');
    });
  });

  describe('prop: disabled', () => {
    it('renders disabled and does not fire click', () => {
      const onButtonClick = vi.fn();
      const { getByRole } = render(
        <Button {...defaultProps} disabled onClick={onButtonClick} />
      );
      const button = getByRole('button');

      expect(button).toHaveAttribute('disabled');
      expect(button).toHaveAttribute('data-disabled', '');

      fireEvent.click(button);

      expect(onButtonClick).not.toHaveBeenCalled();
    });
  });

  describe('refs', () => {
    it('forwards object refs to the button element', () => {
      const ref = createRef<HTMLButtonElement>();
      const { getByRole } = render(<Button ref={ref}>Focus me</Button>);
      const button = getByRole('button');

      expect(ref.current).toBe(button);
      ref.current?.focus();
      expect(document.activeElement).toBe(button);
    });

    it('forwards callback refs on mount and unmount', () => {
      let capturedNode: HTMLButtonElement | null = null;
      const refCallback = vi.fn((node: HTMLButtonElement | null) => {
        capturedNode = node;
      });
      const { getByRole, unmount } = render(
        <Button ref={refCallback}>Callback ref</Button>
      );
      const button = getByRole('button');

      expect(refCallback).toHaveBeenCalledTimes(1);
      expect(capturedNode).toBe(button);

      unmount();
      expect(refCallback).toHaveBeenCalledTimes(2);
      expect(capturedNode).toBeNull();
    });
  });

  describe('keyboard behavior', () => {
    it('receives focus and dispatches keydown and keyup events', () => {
      const onKeyDown = vi.fn();
      const onKeyUp = vi.fn();
      const { getByRole } = render(
        <Button onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
          Keyboard
        </Button>
      );
      const button = getByRole('button');

      button.focus();
      expect(document.activeElement).toBe(button);

      fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' });
      fireEvent.keyUp(button, { key: 'Enter', code: 'Enter' });
      fireEvent.keyDown(button, { key: ' ', code: 'Space' });
      fireEvent.keyUp(button, { key: ' ', code: 'Space' });

      expect(onKeyDown).toHaveBeenCalledTimes(2);
      expect(onKeyUp).toHaveBeenCalledTimes(2);
    });

    it('submits a form only when type is submit', () => {
      const onSubmit = vi.fn((event: React.FormEvent) =>
        event.preventDefault()
      );
      const { getByRole } = render(
        <form onSubmit={onSubmit}>
          <Button>Default button</Button>
          <Button type='submit'>Submit button</Button>
        </form>
      );

      fireEvent.click(getByRole('button', { name: 'Default button' }));
      expect(onSubmit).not.toHaveBeenCalled();

      fireEvent.click(getByRole('button', { name: 'Submit button' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  describe('themes and plain HTML stylesheet', () => {
    it('works with CSS custom property themes and plain HTML markup', () => {
      const removeThemes = injectStyle(themesToCss(themes));
      try {
        const { container, getByRole } = render(
          <div data-kit95-theme='tokyoDark'>
            <Button active>React active</Button>
            <button type='button' className='kit95-button' data-size='sm'>
              Plain HTML
            </button>
          </div>
        );

        const reactButton = getByRole('button', { name: 'React active' });
        const htmlButton = getByRole('button', { name: 'Plain HTML' });

        expect(reactButton).toHaveClass(BUTTON_CLASS_NAME);
        expect(reactButton).toHaveAttribute('data-active', '');
        expect(getComputedStyle(htmlButton).height).toBe(blockSizes.sm);
        expect(container.firstElementChild).toHaveAttribute(
          'data-kit95-theme',
          'tokyoDark'
        );
      } finally {
        removeThemes();
      }
    });

    it('uses a color-mix active hatch rule and preserves theme tokens', () => {
      expect(buttonCss).toContain('--kit95-button-active-hatch');
      expect(buttonCss).toContain('color-mix(');
      expect(themes.highContrast.material).toBe('#000000');
      expect(themes.highContrast.borderLightest).toBe('#ffffff');
      expect(themes.violetDark.materialText).toBe('#f7ceff');
      expect(themes.matrix.materialText).toBe('#35FF69');
      expect(themes.stormClouds.materialText).toBe('rgb(255, 255, 255)');
      expect(themes.tokyoDark.materialText).toBe('#F4F4ED');
      expect(themeToCss(themes.original)).toContain(
        '--kit95-material: #c0c0c0;'
      );
    });
  });

  describe('SSR', () => {
    it('renders deterministic markup with renderToString and renderToStaticMarkup', () => {
      const element = (
        <Button variant='raised' primary size='lg' fullWidth>
          Save
        </Button>
      );

      const ssrHtml = renderToString(element);
      const staticHtml = renderToStaticMarkup(element);

      expect(ssrHtml).toContain(`class="${BUTTON_CLASS_NAME}"`);
      expect(ssrHtml).toContain('data-variant="raised"');
      expect(ssrHtml).toContain('data-primary=""');
      expect(ssrHtml).toContain('data-size="lg"');
      expect(ssrHtml).toContain('data-full-width=""');
      expect(ssrHtml).toContain('type="button"');
      expect(staticHtml).toContain('>Save</button>');
    });
  });

  describe('components that use Button', () => {
    it('styles Button inside WindowHeader', () => {
      const { getByRole } = renderWithTheme(
        <WindowHeader>
          <span>Title</span>
          <Button>X</Button>
        </WindowHeader>
      );
      const button = getByRole('button', { name: 'X' });

      expect(button).toHaveClass(BUTTON_CLASS_NAME);
      expect(getComputedStyle(button).height).toBe('24px');
      expect(getComputedStyle(button).width).toBe('24px');
    });

    it('supports NumberInput spin buttons across default and flat variants', () => {
      const onChange = vi.fn();
      const { getByTestId, rerender } = renderWithTheme(
        <NumberInput defaultValue={5} onChange={onChange} />
      );

      const inc = getByTestId('increment');
      const dec = getByTestId('decrement');

      expect(inc).toHaveClass(BUTTON_CLASS_NAME);
      expect(inc).toHaveAttribute('data-variant', 'raised');

      fireEvent.click(inc);
      expect(onChange).toHaveBeenCalledWith(6);

      fireEvent.click(dec);
      expect(onChange).toHaveBeenCalledWith(5);

      rerender(<NumberInput defaultValue={5} variant='flat' disabled />);

      expect(getByTestId('increment')).toHaveAttribute('data-variant', 'flat');
      expect(getByTestId('increment')).toBeDisabled();
    });

    it('renders the Select trigger as a div without forwarding the native prop', () => {
      const { getByTestId, rerender } = renderWithTheme(
        <Select
          options={[{ value: 'a', label: 'A' }]}
          defaultValue='a'
          variant='default'
        />
      );
      const trigger = getByTestId('select-button');

      expect(trigger.tagName).toBe('DIV');
      expect(trigger).toHaveClass(BUTTON_CLASS_NAME);
      expect(trigger).toHaveAttribute('data-variant', 'raised');
      expect(trigger).not.toHaveAttribute('native');

      rerender(
        <Select
          options={[{ value: 'a', label: 'A' }]}
          defaultValue='a'
          variant='flat'
          disabled
        />
      );
      const flatTrigger = getByTestId('select-button');
      expect(flatTrigger).toHaveAttribute('data-variant', 'flat');
      expect(flatTrigger).toHaveAttribute('data-disabled', '');
    });

    it('renders ColorInput trigger with Button classes, variants, and relative positioning', () => {
      const { container, rerender } = renderWithTheme(
        <ColorInput defaultValue='#008080' />
      );
      const trigger = container.querySelector(`.${BUTTON_CLASS_NAME}`);

      expect(trigger).not.toBeNull();
      expect(trigger?.tagName).toBe('DIV');
      expect(trigger).toHaveAttribute('data-variant', 'default');
      expect(getComputedStyle(trigger as HTMLElement).position).toBe(
        'relative'
      );

      rerender(<ColorInput defaultValue='#008080' variant='flat' disabled />);
      const flatTrigger = container.querySelector(`.${BUTTON_CLASS_NAME}`);
      expect(flatTrigger).toHaveAttribute('data-variant', 'flat');
      expect(flatTrigger).toHaveAttribute('data-disabled', '');
    });

    it('preserves disabled and default type="button" when `as` wraps a native button', () => {
      const CustomButton = forwardRef<
        HTMLButtonElement,
        React.ButtonHTMLAttributes<HTMLButtonElement>
        // eslint-disable-next-line react/button-has-type
      >((props, ref) => <button ref={ref} {...props} />);
      CustomButton.displayName = 'CustomButton';

      const { getByRole } = render(
        <Button as={CustomButton} disabled>
          Wrapped
        </Button>
      );
      const buttonEl = getByRole('button', { name: 'Wrapped' });

      expect(buttonEl).toHaveAttribute('type', 'button');
      expect(buttonEl).toBeDisabled();
    });

    it('renders DatePicker action buttons and triggers callbacks', () => {
      const onAccept = vi.fn();
      const onCancel = vi.fn();
      const { getByRole } = renderWithTheme(
        <DatePicker
          date='2026-12-25T00:00:00.000Z'
          onAccept={onAccept}
          onCancel={onCancel}
        />
      );

      const cancelButton = getByRole('button', { name: 'Cancel' });
      const okButton = getByRole('button', { name: 'OK' });

      expect(cancelButton).toHaveClass(BUTTON_CLASS_NAME);
      expect(okButton).toHaveClass(BUTTON_CLASS_NAME);
      expect(okButton).toHaveAttribute('data-full-width', '');

      fireEvent.click(cancelButton);
      expect(onCancel).toHaveBeenCalledTimes(1);

      fireEvent.click(okButton);
      expect(onAccept).toHaveBeenCalledWith('2026-12-25');
    });
  });
  it('keeps NumberInput and Select button heights when Button.css is loaded last', () => {
    const { getAllByRole, getByTestId } = render(
      <>
        <NumberInput defaultValue={5} />
        <Select options={[{ value: 1, label: 'One' }]} defaultValue={1} />
      </>
    );
    const cleanup = injectStyle(
      [numberInputCss, selectCss, buttonCss].join('\n')
    );

    try {
      const [upButton, downButton] = getAllByRole('button');
      const selectTrigger = getByTestId('select-button');

      expect(upButton).toBeDefined();
      expect(downButton).toBeDefined();
      expect(getComputedStyle(upButton as HTMLElement).height).toBe('50%');
      expect(getComputedStyle(downButton as HTMLElement).height).toBe('50%');
      expect(getComputedStyle(selectTrigger).height).toBe('100%');
    } finally {
      cleanup();
    }
  });
});

describe('polymorphic Button activation and default type parity', () => {
  const CustomNativeButton = forwardRef<
    HTMLButtonElement,
    React.ButtonHTMLAttributes<HTMLButtonElement>
  >((props, ref) => <button ref={ref} {...props} />);
  CustomNativeButton.displayName = 'CustomNativeButton';

  const CustomDivTarget = forwardRef<
    HTMLDivElement,
    React.HTMLAttributes<HTMLDivElement> & { disabled?: boolean; type?: string }
  >(({ disabled: _1, type: _2, ...rest }, ref) => <div ref={ref} {...rest} />);
  CustomDivTarget.displayName = 'CustomDivTarget';

  const CustomAnchor = forwardRef<
    HTMLAnchorElement,
    React.AnchorHTMLAttributes<HTMLAnchorElement> & {
      disabled?: boolean;
      type?: string;
    }
  >(({ children, disabled: _1, type: _2, ...rest }, ref) => (
    <a ref={ref} data-has-href={Object.hasOwn(rest, 'href')} {...rest}>
      {children}
    </a>
  ));
  CustomAnchor.displayName = 'CustomAnchor';

  const expectDisabledAnchor = (
    anchor: HTMLElement,
    onClick: ReturnType<typeof vi.fn>,
    expectedRef?: React.RefObject<HTMLAnchorElement | null>
  ) => {
    expect(anchor.tagName).toBe('A');
    if (expectedRef) {
      expect(expectedRef.current).toBe(anchor);
    }
    expect(anchor).not.toHaveAttribute('href');
    expect(anchor).toHaveAttribute('aria-disabled', 'true');
    expect(anchor).toHaveAttribute('data-disabled', '');
    expect(anchor).not.toHaveAttribute('disabled');
    expect(anchor).not.toHaveAttribute('type');

    const clickEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true
    });
    expect(anchor.dispatchEvent(clickEvent)).toBe(false);
    expect(clickEvent.defaultPrevented).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
  };

  const expectReEnabledAnchor = (
    anchor: HTMLElement,
    onClick: ReturnType<typeof vi.fn>,
    expectedHref: string,
    expectedType?: string
  ) => {
    expect(anchor).toHaveAttribute('href', expectedHref);
    if (expectedType) {
      expect(anchor).toHaveAttribute('type', expectedType);
    }
    expect(anchor).not.toHaveAttribute('aria-disabled');
    expect(anchor).not.toHaveAttribute('data-disabled');

    const enabledEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true
    });
    anchor.dispatchEvent(enabledEvent);
    expect(enabledEvent.defaultPrevented).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  };

  describe('standalone Button', () => {
    it('defaults to type="button" and preserves submit and reset for native button targets', () => {
      const onSubmit = vi.fn((event: React.FormEvent) =>
        event.preventDefault()
      );
      const { getByRole, getByDisplayValue } = render(
        <form onSubmit={onSubmit}>
          <input defaultValue='initial' />
          <Button>Default</Button>
          <Button as='button'>Explicit button</Button>
          <Button type='submit'>Submit</Button>
          <Button type='reset'>Reset</Button>
        </form>
      );

      const defaultBtn = getByRole('button', { name: 'Default' });
      const explicitBtn = getByRole('button', { name: 'Explicit button' });
      const submitBtn = getByRole('button', { name: 'Submit' });
      const resetBtn = getByRole('button', { name: 'Reset' });

      expect(defaultBtn).toHaveAttribute('type', 'button');
      expect(explicitBtn).toHaveAttribute('type', 'button');
      expect(submitBtn).toHaveAttribute('type', 'submit');
      expect(resetBtn).toHaveAttribute('type', 'reset');

      fireEvent.click(defaultBtn);
      fireEvent.click(explicitBtn);
      expect(onSubmit).not.toHaveBeenCalled();

      fireEvent.click(submitBtn);
      expect(onSubmit).toHaveBeenCalledTimes(1);

      const input = getByDisplayValue('initial') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'changed' } });
      expect(input.value).toBe('changed');
      fireEvent.click(resetBtn);
      expect(input.value).toBe('initial');
    });

    it('suppresses click, exposes aria-disabled, and avoids leaking button attributes on as="div"', () => {
      const onClick = vi.fn();
      const ref = createRef<HTMLDivElement>();
      const { getByTestId, rerender } = render(
        <Button
          as='div'
          className='custom-div-class'
          data-custom='yes'
          data-testid='poly-div'
          disabled
          fullWidth
          onClick={onClick}
          primary
          active
          ref={ref}
          size='sm'
          square
          style={{ marginTop: 4 }}
          variant='raised'
        >
          Div target
        </Button>
      );

      const el = getByTestId('poly-div');
      expect(el.tagName).toBe('DIV');
      expect(ref.current).toBe(el);
      expect(el).toHaveClass(BUTTON_CLASS_NAME, 'custom-div-class');
      expect(el).toHaveStyle({ marginTop: '4px' });
      expect(el).toHaveAttribute('data-custom', 'yes');
      expect(el).toHaveAttribute('data-variant', 'raised');
      expect(el).toHaveAttribute('data-size', 'sm');
      expect(el).toHaveAttribute('data-disabled', '');
      expect(el).toHaveAttribute('data-active', '');
      expect(el).toHaveAttribute('data-primary', '');
      expect(el).toHaveAttribute('data-square', '');
      expect(el).toHaveAttribute('data-full-width', '');
      expect(el).toHaveAttribute('aria-disabled', 'true');
      expect(el).not.toHaveAttribute('disabled');
      expect(el).not.toHaveAttribute('type');
      expect(el).not.toHaveAttribute('size');

      fireEvent.click(el);
      expect(onClick).not.toHaveBeenCalled();

      rerender(
        <Button
          as='div'
          data-testid='poly-div'
          onClick={onClick}
          aria-disabled='true'
        >
          Enabled div with explicit aria-disabled
        </Button>
      );
      const enabledEl = getByTestId('poly-div');
      expect(enabledEl).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(enabledEl);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('omits href while disabled and restores it when re-enabled for as="a" with anchor ref', () => {
      const onClick = vi.fn();
      const ref = createRef<HTMLAnchorElement>();
      const { getByTestId, rerender } = render(
        <Button
          as='a'
          data-testid='poly-anchor'
          disabled
          href='#destination'
          onClick={onClick}
          ref={ref}
        >
          Disabled link
        </Button>
      );

      const anchor = getByTestId('poly-anchor');
      expect(anchor).not.toHaveAttribute('href');
      expectDisabledAnchor(anchor, onClick, ref);

      rerender(
        <Button
          as='a'
          data-testid='poly-anchor'
          href='#destination'
          onClick={onClick}
          ref={ref}
          type='text/html'
        >
          Enabled link
        </Button>
      );
      expectReEnabledAnchor(
        getByTestId('poly-anchor'),
        onClick,
        '#destination',
        'text/html'
      );
    });

    it('omits href while disabled and restores it when re-enabled for custom anchor wrapper', () => {
      const onClick = vi.fn();
      const ref = createRef<HTMLAnchorElement>();
      const { getByTestId, rerender } = render(
        <Button
          as={CustomAnchor}
          data-testid='custom-anchor'
          className='custom kit95-button'
          disabled
          href='#custom-dest'
          onClick={onClick}
          ref={ref}
        >
          Custom disabled link
        </Button>
      );

      const customAnchor = getByTestId('custom-anchor');
      expect(customAnchor.className).toBe('custom kit95-button');
      expect(customAnchor).toHaveAttribute('data-has-href', 'false');
      expectDisabledAnchor(customAnchor, onClick, ref);

      rerender(
        <Button
          as={CustomAnchor}
          data-testid='custom-anchor'
          href='#custom-dest'
          onClick={onClick}
          ref={ref}
        >
          Custom enabled link
        </Button>
      );
      expect(getByTestId('custom-anchor')).toHaveAttribute(
        'data-has-href',
        'true'
      );
      expectReEnabledAnchor(
        getByTestId('custom-anchor'),
        onClick,
        '#custom-dest'
      );
    });

    it('defaults to type="button" and preserves submit for custom forwardRef native button wrapper', () => {
      const onSubmit = vi.fn((event: React.FormEvent) =>
        event.preventDefault()
      );
      const onClick = vi.fn();
      const ref = createRef<HTMLButtonElement>();
      const { getByRole } = render(
        <form onSubmit={onSubmit}>
          <Button as={CustomNativeButton} ref={ref}>
            Custom default
          </Button>
          <Button as={CustomNativeButton} type='submit'>
            Custom submit
          </Button>
          <Button
            as={CustomNativeButton}
            disabled
            onClick={onClick}
            type='submit'
          >
            Custom disabled submit
          </Button>
        </form>
      );

      const customDefault = getByRole('button', { name: 'Custom default' });
      const customSubmit = getByRole('button', { name: 'Custom submit' });
      const customDisabled = getByRole('button', {
        name: 'Custom disabled submit'
      });

      expect(ref.current).toBe(customDefault);
      expect(customDefault).toHaveAttribute('type', 'button');
      expect(customSubmit).toHaveAttribute('type', 'submit');
      expect(customDisabled).toBeDisabled();

      fireEvent.click(customDefault);
      expect(onSubmit).not.toHaveBeenCalled();

      fireEvent.click(customDisabled);
      expect(onClick).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();

      fireEvent.click(customSubmit);
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('suppresses click and exposes aria-disabled for custom component wrapping a non-button element', () => {
      const onClick = vi.fn();
      const { getByTestId } = render(
        <Button
          as={CustomDivTarget}
          data-testid='custom-div-wrapper'
          disabled
          onClick={onClick}
        >
          Custom div
        </Button>
      );

      const el = getByTestId('custom-div-wrapper');
      expect(el.tagName).toBe('DIV');
      expect(el).toHaveAttribute('data-disabled', '');
      expect(el).toHaveAttribute('aria-disabled', 'true');

      fireEvent.click(el);
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  it('renders disabled and enabled attributes for polymorphic buttons on the server', () => {
    const disabledHtml = renderToStaticMarkup(
      <div>
        <Button as='div' disabled>
          SSR div
        </Button>
        <Button as='a' disabled href='#ssr-disabled'>
          SSR link
        </Button>
        <Button as={CustomAnchor} disabled href='#ssr-custom'>
          SSR custom anchor
        </Button>
        <Button as={CustomNativeButton}>SSR custom</Button>
      </div>
    );
    const enabledHtml = renderToStaticMarkup(
      <div>
        <Button as='a' href='#ssr-enabled'>
          SSR enabled link
        </Button>
        <Button as={CustomAnchor} href='#ssr-custom-enabled'>
          SSR enabled custom anchor
        </Button>
      </div>
    );
    expect(disabledHtml).toContain('aria-disabled="true"');
    expect(disabledHtml).toContain('data-disabled=""');
    expect(disabledHtml).not.toContain('href="#ssr-disabled"');
    expect(disabledHtml).not.toContain('href="#ssr-custom"');
    expect(disabledHtml).not.toContain('<div disabled=""');
    expect(disabledHtml).not.toContain('<a disabled=""');
    expect(disabledHtml).toContain('type="button"');
    expect(enabledHtml).toContain('href="#ssr-enabled"');
    expect(enabledHtml).toContain('href="#ssr-custom-enabled"');
    expect(enabledHtml).not.toContain('aria-disabled="true"');
  });
});
