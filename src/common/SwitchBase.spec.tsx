import { render } from '@testing-library/react';
import { createRef } from 'react';

import {
  LabelText,
  size,
  StyledInput,
  StyledLabel,
  SWITCH_BASE_CLASS_NAME,
  SWITCH_INPUT_CLASS_NAME,
  SWITCH_LABEL_TEXT_CLASS_NAME
} from './SwitchBase';

describe('SwitchBase', () => {
  it('exports the 20px control size and renders', () => {
    expect(size).toBe(20);

    const inputRef = createRef<HTMLInputElement>();
    const labelRef = createRef<HTMLElement>();
    const textRef = createRef<HTMLSpanElement>();

    const { container } = render(
      <StyledLabel className='extra-label' ref={labelRef}>
        <StyledInput
          className='extra-input'
          ref={inputRef}
          type='radio'
          value={true}
        />
        <LabelText className='extra-text' ref={textRef}>
          Option
        </LabelText>
      </StyledLabel>
    );

    const labelEl = container.firstChild as HTMLElement;
    expect(labelEl.tagName).toBe('LABEL');
    expect(labelEl).toBe(labelRef.current);
    expect(labelEl).toHaveClass(SWITCH_BASE_CLASS_NAME, 'extra-label');
    expect(labelEl).not.toHaveAttribute('data-disabled');
    expect(labelEl).not.toHaveAttribute('disabled');

    expect(inputRef.current).toHaveClass(
      SWITCH_INPUT_CLASS_NAME,
      'extra-input'
    );
    expect(inputRef.current).toHaveAttribute('value', 'true');

    expect(textRef.current).toHaveClass(
      SWITCH_LABEL_TEXT_CLASS_NAME,
      'extra-text'
    );
    expect(textRef.current).toHaveTextContent('Option');
  });

  it('deduplicates base class names and supports polymorphic as prop', () => {
    const { container } = render(
      <StyledLabel
        as='button'
        className={`${SWITCH_BASE_CLASS_NAME} custom`}
        disabled
      >
        <LabelText className={`${SWITCH_LABEL_TEXT_CLASS_NAME} custom-text`}>
          Leaf
        </LabelText>
      </StyledLabel>
    );

    const buttonEl = container.firstChild as HTMLElement;
    expect(buttonEl.tagName).toBe('BUTTON');
    expect(buttonEl.className).toBe(`${SWITCH_BASE_CLASS_NAME} custom`);
    expect(buttonEl).toHaveAttribute('data-disabled', '');
    expect(buttonEl).not.toHaveAttribute('disabled');

    const spanEl = buttonEl.querySelector('span') as HTMLElement;
    expect(spanEl.className).toBe(
      `${SWITCH_LABEL_TEXT_CLASS_NAME} custom-text`
    );
  });

  it('supports $disabled directly and respects explicit data-disabled', () => {
    const { container, rerender } = render(
      <StyledLabel $disabled>Disabled</StyledLabel>
    );
    expect(container.firstChild).toHaveAttribute('data-disabled', '');

    rerender(
      <StyledLabel disabled data-disabled='custom'>
        Explicit
      </StyledLabel>
    );
    expect(container.firstChild).toHaveAttribute('data-disabled', 'custom');
  });
});
