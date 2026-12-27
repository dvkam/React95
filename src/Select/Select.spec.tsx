import { fireEvent, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { ThemeProvider } from 'styled-components';

import { renderWithTheme, theme } from '../../test/utils';
import { noOp } from '../common/utils';
import { Select } from './Select';
import type { SelectOption, SelectRef } from './Select.types';

const options: SelectOption<number>[] = [
  { label: 'ten', value: 10 },
  { label: 'twenty', value: 20 },
  { label: 'thirty', value: 30 }
];

describe('<Select />', () => {
  it('should be able to mount the component', () => {
    const { container } = renderWithTheme(
      <Select defaultValue={10} options={options} />
    );

    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('10');
  });

  it('renders dropdown button with icon', () => {
    renderWithTheme(<Select defaultValue={10} options={options} />);

    const button = screen.getByTestId('select-button');
    expect(button).toBeInTheDocument();
    // we render styled.button, but as='div'
    // because it's used only for aesthetic purposes
    expect(button.tagName).not.toBe('BUTTON');
    expect(button.firstChild).toHaveAttribute('data-testid', 'select-icon');
  });

  it('the trigger is in tab order', () => {
    renderWithTheme(<Select defaultValue={10} options={options} />);
    expect(screen.getByRole('button')).toHaveProperty('tabIndex', 1);
  });

  it('should accept null child', () => {
    renderWithTheme(<Select defaultValue={10} options={[...options, null]} />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should have an input with [type="hidden"] and string value by default', () => {
    const { container } = renderWithTheme(
      <Select defaultValue={10} options={options} />
    );
    const input = container.querySelector('input');
    expect(input).toHaveAttribute('type', 'hidden');
    expect(input).toHaveAttribute('value', '10');
  });

  it('passes through the blur event when menu is closed', () => {
    const handleBlur = vi.fn();
    renderWithTheme(
      <Select
        onBlur={handleBlur}
        options={[
          { label: 'ten', value: '10' },
          { label: 'none', value: '' }
        ]}
      />
    );

    const trigger = screen.getByRole('button');
    fireEvent.focus(trigger);
    fireEvent.blur(trigger);
    expect(handleBlur).toHaveBeenCalledTimes(1);
  });

  it('should ignore onBlur when the menu opens', () => {
    // mousedown calls focus while click opens moving the focus to an item
    // this means the trigger is blurred immediately
    const handleBlur = vi.fn();
    renderWithTheme(
      <Select
        onBlur={handleBlur}
        defaultValue=''
        onMouseDown={event => {
          // simulating certain platforms that focus on mousedown
          if (!event.defaultPrevented) {
            event.currentTarget.focus();
          }
        }}
        options={[
          { label: 'ten', value: '10' },
          { label: 'none', value: '' }
        ]}
      />
    );
    const trigger = screen.getByRole('button');
    fireEvent.mouseDown(trigger);
    expect(handleBlur).toHaveBeenCalledTimes(0);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    const [firstOption] = screen.getAllByRole('option');
    if (!firstOption) {
      throw new Error('Expected first option');
    }
    fireEvent.mouseDown(firstOption);
    fireEvent.click(firstOption);
    expect(handleBlur).toHaveBeenCalledTimes(0);
    expect(screen.queryByRole('listbox', { hidden: false })).toBe(null);
  });

  it('options should have a data-value attribute', () => {
    renderWithTheme(
      <Select defaultValue={10} onOpen={noOp} open options={options} />
    );
    const o = screen.getAllByRole('option');
    expect(o[0]).toHaveAttribute('data-value', '10');
    expect(o[1]).toHaveAttribute('data-value', '20');
  });

  it('should call onClose when user clicks outside of component', () => {
    const handleClose = vi.fn();
    renderWithTheme(
      <div>
        <Select onClose={handleClose} options={options} />
        <div data-testid='el'>swag</div>
      </div>
    );
    expect(handleClose).toHaveBeenCalledTimes(0);
    fireEvent.mouseDown(screen.getByRole('button'));
    fireEvent.mouseDown(screen.getByText('swag'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('should open and close on mouseDown', () => {
    renderWithTheme(<Select options={options} />);

    fireEvent.mouseDown(screen.getByRole('button'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('button'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  describe('prop: inputProps', () => {
    it('should apply additional props to trigger element', () => {
      renderWithTheme(
        <Select
          defaultValue={10}
          inputProps={{ 'data-testid': 'SelectInput' }}
          options={options}
        />
      );
      expect(screen.getByTestId('SelectInput')).toHaveProperty(
        'tagName',
        'INPUT'
      );
    });
  });

  describe('prop: menuMaxHeight', () => {
    it('sets max-height to dropdown', () => {
      renderWithTheme(
        <Select
          defaultValue={10}
          onOpen={noOp}
          open
          options={options}
          menuMaxHeight={220}
        />
      );

      const listbox = screen.getByRole('listbox');
      expect(
        listbox.getAttribute('style')?.includes('max-height: 220px')
      ).toBeTruthy();
    });
  });

  describe('prop: onClose, onFocus, onKeyDown, onOpen', () => {
    it('passes event through', () => {
      const handler = vi.fn();

      renderWithTheme(
        <>
          <Select
            defaultValue={10}
            onClose={handler}
            onFocus={handler}
            onKeyDown={handler}
            onOpen={handler}
            options={options}
          />
          <div>outside</div>
        </>
      );

      const button = screen.getByRole('button');

      fireEvent.focus(button);
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'focus' })
      );
      handler.mockClear();

      fireEvent.keyDown(button);
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'keydown' })
      );
      handler.mockClear();

      fireEvent.mouseDown(button);
      expect(handler).toHaveBeenCalledWith({
        fromEvent: expect.objectContaining({ type: 'mousedown' }) as unknown
      });
      handler.mockClear();

      fireEvent.mouseDown(screen.getByText('outside'));
      expect(handler).toHaveBeenCalledWith({
        fromEvent: expect.objectContaining({ type: 'mousedown' }) as unknown
      });
      handler.mockClear();
    });
  });

  describe('prop: onChange', () => {
    it('should get selected option from arguments', () => {
      const onChange = vi.fn();
      renderWithTheme(
        <Select onChange={onChange} defaultValue={0} options={options} />
      );
      fireEvent.mouseDown(screen.getByRole('button'));

      const [, option] = screen.getAllByRole('option');
      if (!option) {
        throw new Error('Expected second option');
      }
      fireEvent.mouseEnter(option);
      fireEvent.click(option);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(options[1], {
        fromEvent: expect.anything() as unknown
      });
    });
  });

  describe('prop: readOnly', () => {
    it('should not trigger any event with readOnly', () => {
      renderWithTheme(<Select readOnly defaultValue={10} options={options} />);
      screen.getByRole('button').focus();
      const focusedButton = document.activeElement as HTMLElement;
      fireEvent.keyDown(focusedButton, { key: 'ArrowDown' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      fireEvent.keyUp(focusedButton, { key: 'ArrowDown' });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('prop: value', () => {
    it('should select the option based on the value', () => {
      renderWithTheme(
        <Select defaultValue={20} options={options} open onOpen={noOp} />
      );
      const o = screen.getAllByRole('option');
      expect(o[0]).not.toHaveAttribute('aria-selected');
      expect(o[1]).toHaveAttribute('aria-selected', 'true');
      expect(o[2]).not.toHaveAttribute('aria-selected');
    });

    it('should select only the option that matches the object', () => {
      const obj1 = { id: 1 };
      const obj2 = { id: 2 };
      renderWithTheme(
        <Select
          open
          onOpen={noOp}
          defaultValue={obj1}
          options={[
            { label: '1', value: obj1 },
            { label: '2', value: obj2 }
          ]}
        />
      );
      const o = screen.getAllByRole('option');
      expect(o[0]).toHaveAttribute('aria-selected', 'true');
      expect(o[1]).not.toHaveAttribute('aria-selected');
    });

    it('should be able to use an object', () => {
      const value = {};
      renderWithTheme(
        <Select
          open
          onOpen={noOp}
          defaultValue={value}
          options={[...options, { value, label: 'object-label' }]}
        />
      );
      expect(screen.getByRole('button')).toHaveTextContent('object-label');
    });
  });

  describe('prop: open (controlled)', () => {
    // TODO add more tests
    it('should be open when initially true', () => {
      renderWithTheme(<Select open onOpen={noOp} options={options} />);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('open only with the left mouse button click', () => {
      // Right/middle mouse click shouldn't open the Select
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const trigger = screen.getByRole('button');
      // If clicked by the right/middle mouse button, no options list should be opened
      fireEvent.mouseDown(trigger, { button: 1 });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      fireEvent.mouseDown(trigger, { button: 2 });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('prop: formatDisplay', () => {
    it('should use the prop to render the value', () => {
      const formatDisplay = (x: SelectOption<number>) =>
        `0b${x.value.toString(2)}`;
      renderWithTheme(
        <Select
          formatDisplay={formatDisplay}
          options={[{ value: 2, label: '2' }]}
        />
      );
      expect(screen.getByRole('button')).toHaveTextContent('0b10');
    });
  });

  describe('prop: ref', () => {
    it('should be able to return the input node via a ref object', () => {
      const ref = React.createRef<SelectRef>();
      renderWithTheme(<Select ref={ref} defaultValue='' />);
      expect(ref.current?.node).toHaveProperty('tagName', 'INPUT');
    });

    it('should be able focus the trigger imperatively', () => {
      const ref = React.createRef<SelectRef>();
      renderWithTheme(<Select ref={ref} defaultValue='' />);
      ref.current?.focus();
      expect(screen.getByRole('button')).toHaveFocus();
    });
  });

  describe('spread props', () => {
    it('should apply additional props to trigger element', () => {
      renderWithTheme(
        <Select data-test='SelectDisplay' defaultValue={10} options={options} />
      );
      expect(screen.getByRole('button')).toHaveAttribute(
        'data-test',
        'SelectDisplay'
      );
    });
  });

  describe('keyboard', () => {
    it.each(['Space', 'ArrowUp', 'ArrowDown', 'Home', 'End'])(
      `should open menu when pressed %s key on select`,
      code => {
        renderWithTheme(
          <Select defaultValue='' options={[{ label: 'none', value: '' }]} />
        );
        screen.getByRole('button').focus();
        const focusedButton = document.activeElement as HTMLButtonElement;
        fireEvent.keyDown(focusedButton, { code });
        expect(
          screen.getByRole('listbox', { hidden: false })
        ).toBeInTheDocument();
        fireEvent.keyUp(focusedButton, { code });
        expect(
          screen.getByRole('listbox', { hidden: false })
        ).toBeInTheDocument();
      }
    );

    it('closes menu when pressing Escape', async () => {
      const onClose = vi.fn();
      renderWithTheme(
        <Select defaultValue={10} options={options} onClose={onClose} />
      );
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'twenty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'Escape' });

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
      expect(listbox).not.toBeInTheDocument();

      expect(button).toHaveFocus();
    });

    it.each(['Enter', 'Space', 'Tab'])(
      'selects the active option by pressing %s, closes menu and maintains focus',
      async keyCode => {
        const onClose = vi.fn();
        const onKeyDown = vi.fn();
        renderWithTheme(
          // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
          <div onKeyDown={onKeyDown}>
            <Select defaultValue={10} options={options} onClose={onClose} />
          </div>
        );
        const button = screen.getByRole('button');
        fireEvent.mouseDown(button);

        const listbox = screen.getByRole('listbox');

        expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

        fireEvent.keyDown(listbox, { code: 'ArrowDown' });
        expect(screen.getByRole('option', { name: 'twenty' })).toHaveFocus();

        fireEvent.keyDown(listbox, { code: keyCode });

        await waitFor(() => {
          expect(onClose).toHaveBeenCalled();
        });
        expect(listbox).not.toBeInTheDocument();

        expect(button).toHaveFocus();
        expect(onKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ defaultPrevented: true })
        );
      }
    );

    it('passes through Enter, Escape, Tab and Shift + Tab when closed', () => {
      const onKeyDown = vi.fn();
      renderWithTheme(
        // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <Select defaultValue={10} options={options} />
        </div>
      );

      const button = screen.getByRole('button');

      const eventOptions = [
        { code: 'Enter' },
        { code: 'Escape' },
        { code: 'Tab' },
        { code: 'Tab', shiftKey: true }
      ];
      eventOptions.forEach(eventOption => {
        fireEvent.keyDown(button, eventOption);
        expect(onKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ defaultPrevented: false })
        );
      });
    });

    it('passes through keyDown events when modifier keys are pressed', () => {
      const onKeyDown = vi.fn();
      renderWithTheme(
        // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <Select defaultValue={10} options={options} />
        </div>
      );

      const button = screen.getByRole('button');
      button.focus();

      const eventOptions = [
        { altKey: true },
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true }
      ];
      eventOptions.forEach(eventOption => {
        fireEvent.keyDown(button, { ...eventOption, code: 'KeyT' });
        expect(button).toHaveTextContent('ten');
        expect(onKeyDown).toHaveBeenCalledWith(
          expect.objectContaining({ defaultPrevented: false })
        );
      });
    });

    it('moves options using ArrowUp, ArrowDown, Home and End', () => {
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'twenty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'ArrowUp' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'End' });
      expect(screen.getByRole('option', { name: 'thirty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'Home' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();
    });

    it('cycles through options when pressing the same key (open menu)', () => {
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'twenty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'thirty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();
    });

    it('cycles through options when pressing the same key (closed menu)', () => {
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.focus(button);

      fireEvent.keyDown(button, { code: 'KeyT' });
      fireEvent.keyDown(button, { code: 'KeyT' });
      expect(button).toHaveTextContent('twenty');

      fireEvent.keyDown(button, { code: 'KeyT' });
      expect(button).toHaveTextContent('thirty');

      fireEvent.keyDown(button, { code: 'KeyT' });
      expect(button).toHaveTextContent('ten');
    });

    it('switches to search after cycling', () => {
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'twenty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyE' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();
    });

    it('switches to cycling after search', () => {
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyH' });
      expect(screen.getByRole('option', { name: 'thirty' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'twenty' })).toHaveFocus();
    });

    it('moves to specific option when typing', () => {
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'KeyH' });
      fireEvent.keyDown(listbox, { code: 'KeyI' });
      fireEvent.keyDown(listbox, { code: 'KeyR' });
      expect(screen.getByRole('option', { name: 'thirty' })).toHaveFocus();
    });

    it('resets typing after timeout', () => {
      vi.useFakeTimers();
      renderWithTheme(<Select defaultValue={10} options={options} />);
      const button = screen.getByRole('button');
      fireEvent.mouseDown(button);

      const listbox = screen.getByRole('listbox');

      expect(screen.getByRole('option', { name: 'ten' })).toBeInTheDocument();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      fireEvent.keyDown(listbox, { code: 'KeyH' });
      fireEvent.keyDown(listbox, { code: 'KeyI' });
      fireEvent.keyDown(listbox, { code: 'KeyR' });
      expect(screen.getByRole('option', { name: 'thirty' })).toHaveFocus();
      vi.runAllTimers();

      fireEvent.keyDown(listbox, { code: 'KeyT' });
      expect(screen.getByRole('option', { name: 'ten' })).toHaveFocus();

      vi.useRealTimers();
    });
  });

  describe('accessibility', () => {
    it('sets aria-expanded="true" when the listbox is displayed', () => {
      // since we make the rest of the UI inaccessible when open this doesn't
      // technically matter. This is only here in case we keep the rest accessible
      renderWithTheme(<Select open onOpen={noOp} defaultValue='' />);
      expect(screen.getByRole('button', { hidden: true })).toHaveAttribute(
        'aria-expanded',
        'true'
      );
    });

    it("aria-expanded is false if the listbox isn't displayed", () => {
      renderWithTheme(<Select defaultValue='' />);
      expect(screen.getByRole('button')).toHaveAttribute(
        'aria-expanded',
        'false'
      );
    });

    it('indicates that activating the button displays a listbox', () => {
      renderWithTheme(<Select defaultValue='' />);
      expect(screen.getByRole('button')).toHaveAttribute(
        'aria-haspopup',
        'listbox'
      );
    });

    it('renders an element with listbox behavior', () => {
      renderWithTheme(<Select open onOpen={noOp} defaultValue='' />);
      expect(screen.getByRole('listbox')).toBeVisible();
    });

    it('the listbox is focusable', () => {
      renderWithTheme(<Select open onOpen={noOp} options={options} />);
      const listbox = screen.getByRole('listbox');
      listbox.focus();
      expect(listbox).toHaveFocus();
    });

    it('identifies each selectable element containing an option', () => {
      renderWithTheme(<Select open onOpen={noOp} options={options} />);
      const o = screen.getAllByRole('option');
      expect(o[0]).toHaveTextContent('ten');
      expect(o[1]).toHaveTextContent('twenty');
    });

    it('indicates the selected option', () => {
      renderWithTheme(
        <Select open onOpen={noOp} defaultValue={20} options={options} />
      );
      expect(screen.getAllByRole('option')[1]).toHaveAttribute(
        'aria-selected',
        'true'
      );
    });

    it('will fallback to its content for the accessible name when it has no name', () => {
      renderWithTheme(<Select defaultValue='' />);
      expect(screen.getByRole('button')).not.toHaveAttribute('aria-labelledby');
    });

    it('is labelled by itself when it has an id which is preferred over name', () => {
      renderWithTheme(
        <>
          <span id='select-1-label'>Chose first option:</span>
          <Select
            aria-labelledby='select-1-label'
            id='select-1'
            name='select'
            defaultValue=''
          />
          <span id='select-2-label'>Chose second option:</span>
          <Select
            aria-labelledby='select-2-label'
            id='select-2'
            name='select'
            defaultValue=''
          />
        </>
      );
      const triggers = screen.getAllByRole('button');
      expect(triggers[0]).toHaveAttribute('aria-labelledby', 'select-1-label');
      expect(triggers[1]).toHaveAttribute('aria-labelledby', 'select-2-label');
    });
  });

  it('allows selecting the option moved into the previously selected index after reordering', () => {
    function ReorderingSelect() {
      const [currentOptions, setCurrentOptions] =
        React.useState<SelectOption<number>[]>(options);
      const [value, setValue] = React.useState<number>(10);

      return (
        <Select
          value={value}
          options={currentOptions}
          onChange={selected => {
            setValue(selected.value);
            setCurrentOptions(prev => [
              selected,
              ...prev.filter(option => option.value !== selected.value)
            ]);
          }}
        />
      );
    }

    renderWithTheme(<ReorderingSelect />);

    const trigger = screen.getByRole('button');
    expect(trigger).toHaveTextContent('ten');

    fireEvent.mouseDown(trigger);
    const secondOption = screen.getAllByRole('option')[1];
    if (!secondOption) {
      throw new Error('Expected second option');
    }
    fireEvent.mouseEnter(secondOption);
    fireEvent.click(secondOption);
    expect(trigger).toHaveTextContent('twenty');

    fireEvent.mouseDown(trigger);
    const reorderedSecondOption = screen.getAllByRole('option')[1];
    if (!reorderedSecondOption) {
      throw new Error('Expected reordered second option');
    }
    expect(reorderedSecondOption).toHaveTextContent('ten');
    fireEvent.mouseEnter(reorderedSecondOption);
    fireEvent.click(reorderedSecondOption);
    expect(trigger).toHaveTextContent('ten');
  });

  describe('missing and dynamic option handling', () => {
    const optionA: SelectOption<string> = { label: 'Alpha', value: 'A' };
    const optionB: SelectOption<string> = { label: 'Beta', value: 'B' };
    const optionC: SelectOption<string> = { label: 'Gamma', value: 'C' };
    const letterOptions: SelectOption<string>[] = [optionA, optionB, optionC];

    const wrapTheme = (ui: React.ReactNode) => (
      <ThemeProvider theme={theme}>{ui}</ThemeProvider>
    );

    it('allows selecting the first option after the selected option is removed (mouse)', () => {
      const onChange = vi.fn();
      const { rerender } = renderWithTheme(
        <Select value='A' options={letterOptions} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      const betaOption = screen.getByRole('option', { name: 'Beta' });
      fireEvent.mouseEnter(betaOption);
      fireEvent.click(betaOption);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(optionB, {
        fromEvent: expect.anything() as unknown
      });
      onChange.mockClear();

      rerender(
        wrapTheme(
          <Select value='B' options={[optionA, optionC]} onChange={onChange} />
        )
      );
      expect(onChange).not.toHaveBeenCalled();
      expect(trigger.textContent).toBe('');

      fireEvent.mouseDown(trigger);
      const alphaOption = screen.getByRole('option', { name: 'Alpha' });
      expect(alphaOption).not.toHaveAttribute('aria-selected');
      expect(alphaOption).toHaveFocus();

      fireEvent.mouseEnter(alphaOption);
      fireEvent.click(alphaOption);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });

      onChange.mockClear();
      rerender(
        wrapTheme(
          <Select value='A' options={[optionA, optionC]} onChange={onChange} />
        )
      );
      fireEvent.mouseDown(trigger);
      const selectedAlpha = screen.getByRole('option', { name: 'Alpha' });
      expect(selectedAlpha).toHaveAttribute('aria-selected', 'true');
      fireEvent.mouseEnter(selectedAlpha);
      fireEvent.click(selectedAlpha);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('allows selecting the first option with keyboard and type-ahead when value is missing', () => {
      const onChange = vi.fn();
      renderWithTheme(
        <Select value='B' options={[optionA, optionC]} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      trigger.focus();
      fireEvent.keyDown(trigger, { code: 'ArrowDown' });

      const listbox = screen.getByRole('listbox');
      const alphaOption = screen.getByRole('option', { name: 'Alpha' });
      expect(alphaOption).toHaveFocus();

      fireEvent.keyDown(listbox, { code: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

      onChange.mockClear();
      fireEvent.keyDown(trigger, { code: 'KeyA' });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });
    });

    it('handles initially empty options populated asynchronously without synthetic onChange', () => {
      const onChange = vi.fn();
      const { rerender } = renderWithTheme(
        <Select options={[]} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      const emptyListbox = screen.getByRole('listbox');
      fireEvent.keyDown(emptyListbox, { code: 'ArrowDown' });
      fireEvent.keyDown(emptyListbox, { code: 'ArrowUp' });
      fireEvent.keyDown(emptyListbox, { code: 'Home' });
      fireEvent.keyDown(emptyListbox, { code: 'End' });
      fireEvent.keyDown(emptyListbox, { code: 'Enter' });
      expect(onChange).not.toHaveBeenCalled();

      rerender(
        wrapTheme(<Select options={letterOptions} onChange={onChange} />)
      );
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.mouseDown(trigger);
      const alphaOption = screen.getByRole('option', { name: 'Alpha' });
      expect(alphaOption).toHaveFocus();
      fireEvent.click(alphaOption);

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });
      expect(trigger).toHaveTextContent('Alpha');
    });

    it('continues firing onChange for an invalid controlled value when parent does not update value', () => {
      const onChange = vi.fn();
      renderWithTheme(
        <Select value='MISSING' options={letterOptions} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
      expect(onChange).toHaveBeenCalledTimes(1);

      fireEvent.mouseDown(trigger);
      fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
      expect(onChange).toHaveBeenCalledTimes(2);

      fireEvent.keyDown(trigger, { code: 'KeyA' });
      expect(onChange).toHaveBeenCalledTimes(3);
    });

    it('allows selecting the first option after an uncontrolled selection is removed', () => {
      const onChange = vi.fn();
      const { rerender } = renderWithTheme(
        <Select defaultValue='B' options={letterOptions} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      expect(trigger).toHaveTextContent('Beta');

      rerender(
        wrapTheme(
          <Select
            defaultValue='B'
            options={[optionA, optionC]}
            onChange={onChange}
          />
        )
      );
      expect(onChange).not.toHaveBeenCalled();
      expect(trigger.textContent).toBe('');

      fireEvent.mouseDown(trigger);
      const alphaOption = screen.getByRole('option', { name: 'Alpha' });
      expect(alphaOption).not.toHaveAttribute('aria-selected');
      expect(alphaOption).toHaveFocus();

      fireEvent.click(alphaOption);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });
      expect(trigger).toHaveTextContent('Alpha');
    });

    it('tracks selection and active option when options are reordered without changing length', () => {
      const onChange = vi.fn();
      const { rerender } = renderWithTheme(
        <Select value='A' options={letterOptions} onChange={onChange} />
      );

      const reordered: SelectOption<string>[] = [optionB, optionA, optionC];
      rerender(
        wrapTheme(<Select value='A' options={reordered} onChange={onChange} />)
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      const alphaOption = screen.getByRole('option', { name: 'Alpha' });
      const betaOption = screen.getByRole('option', { name: 'Beta' });
      expect(alphaOption).toHaveAttribute('aria-selected', 'true');
      expect(alphaOption).toHaveFocus();

      fireEvent.mouseEnter(betaOption);
      fireEvent.click(betaOption);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionB, {
        fromEvent: expect.anything() as unknown
      });
    });

    it('restores DOM focus and active option when options reorder while menu is open', () => {
      const onChange = vi.fn();
      const { rerender } = renderWithTheme(
        <Select value='A' options={letterOptions} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      const listbox = screen.getByRole('listbox');
      fireEvent.keyDown(listbox, { code: 'ArrowDown' });
      expect(screen.getByRole('option', { name: 'Beta' })).toHaveFocus();

      const reordered: SelectOption<string>[] = [optionB, optionA, optionC];
      rerender(
        wrapTheme(<Select value='A' options={reordered} onChange={onChange} />)
      );

      const focusedBeta = screen.getByRole('option', { name: 'Beta' });
      expect(focusedBeta).toHaveFocus();

      const focusedEl = document.activeElement;
      if (!focusedEl) {
        throw new Error('Expected focused option');
      }
      fireEvent.keyDown(focusedEl, { code: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionB, {
        fromEvent: expect.anything() as unknown
      });
    });

    it('restores keyboard focus when the focused last option is removed while menu is open', () => {
      const onChange = vi.fn();
      const { rerender } = renderWithTheme(
        <Select value='C' options={letterOptions} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      expect(screen.getByRole('option', { name: 'Gamma' })).toHaveFocus();

      rerender(
        wrapTheme(
          <Select value='C' options={[optionA, optionB]} onChange={onChange} />
        )
      );

      const fallbackAlpha = screen.getByRole('option', { name: 'Alpha' });
      expect(fallbackAlpha).toHaveFocus();

      const focusedEl = document.activeElement;
      if (!focusedEl) {
        throw new Error('Expected focused fallback option');
      }
      fireEvent.keyDown(focusedEl, { code: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });
    });

    it('allows selecting the sole available option when value is missing', () => {
      const onChange = vi.fn();
      renderWithTheme(
        <Select value='B' options={[optionA]} onChange={onChange} />
      );

      const trigger = screen.getByRole('button');
      fireEvent.mouseDown(trigger);
      const alphaOption = screen.getByRole('option', { name: 'Alpha' });
      expect(alphaOption).toHaveFocus();
      fireEvent.click(alphaOption);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });

      onChange.mockClear();
      trigger.focus();
      fireEvent.keyDown(trigger, { code: 'Space' });
      fireEvent.keyDown(screen.getByRole('listbox'), { code: 'Enter' });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(optionA, {
        fromEvent: expect.anything() as unknown
      });
    });

    it('preserves valid falsy values 0 and empty string while distinguishing missing values', () => {
      const numberOnChange = vi.fn();
      const zeroOptions: SelectOption<number>[] = [
        { label: 'Zero', value: 0 },
        { label: 'One', value: 1 }
      ];
      const { rerender: rerenderNumber } = renderWithTheme(
        <Select value={0} options={zeroOptions} onChange={numberOnChange} />
      );

      const numberTrigger = screen.getByRole('button');
      expect(numberTrigger).toHaveTextContent('Zero');
      fireEvent.mouseDown(numberTrigger);
      const zeroOption = screen.getByRole('option', { name: 'Zero' });
      expect(zeroOption).toHaveAttribute('aria-selected', 'true');
      fireEvent.click(zeroOption);
      expect(numberOnChange).not.toHaveBeenCalled();

      rerenderNumber(
        wrapTheme(
          <Select
            value={0}
            options={[
              { label: 'One', value: 1 },
              { label: 'Two', value: 2 }
            ]}
            onChange={numberOnChange}
          />
        )
      );
      fireEvent.mouseDown(numberTrigger);
      fireEvent.click(screen.getByRole('option', { name: 'One' }));
      expect(numberOnChange).toHaveBeenCalledTimes(1);
      expect(numberOnChange).toHaveBeenCalledWith(
        { label: 'One', value: 1 },
        { fromEvent: expect.anything() as unknown }
      );

      const stringOnChange = vi.fn();
      const emptyStringOptions: SelectOption<string>[] = [
        { label: 'Empty', value: '' },
        { label: 'Alpha', value: 'A' }
      ];
      const { rerender: rerenderString } = renderWithTheme(
        <Select
          value=''
          options={emptyStringOptions}
          onChange={stringOnChange}
        />
      );

      const [, stringTrigger] = screen.getAllByRole('button');
      if (!stringTrigger) {
        throw new Error('Expected second select trigger');
      }
      expect(stringTrigger).toHaveTextContent('Empty');
      fireEvent.mouseDown(stringTrigger);
      const emptyOption = screen.getByRole('option', { name: 'Empty' });
      expect(emptyOption).toHaveAttribute('aria-selected', 'true');
      fireEvent.click(emptyOption);
      expect(stringOnChange).not.toHaveBeenCalled();

      rerenderString(
        wrapTheme(
          <Select
            value=''
            options={[
              { label: 'Alpha', value: 'A' },
              { label: 'Beta', value: 'B' }
            ]}
            onChange={stringOnChange}
          />
        )
      );
      fireEvent.mouseDown(stringTrigger);
      fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
      expect(stringOnChange).toHaveBeenCalledTimes(1);
      expect(stringOnChange).toHaveBeenCalledWith(
        { label: 'Alpha', value: 'A' },
        { fromEvent: expect.anything() as unknown }
      );
    });
  });
});
