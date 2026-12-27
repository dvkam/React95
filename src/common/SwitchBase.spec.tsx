import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { render } from '@testing-library/react';
import { createRef } from 'react';

import {
  getSwitchBaseThemeVars,
  LabelText,
  scopeSwitchBaseCss,
  size,
  StyledInput,
  StyledLabel,
  SWITCH_BASE_CLASS_NAME,
  SWITCH_INPUT_CLASS_NAME,
  SWITCH_LABEL_TEXT_CLASS_NAME
} from './SwitchBase';
import { cssVarTheme } from './themes/css';

const currentDir = dirname(fileURLToPath(import.meta.url));
const switchBaseCss = readFileSync(
  resolve(currentDir, 'SwitchBase.css'),
  'utf8'
);

describe('SwitchBase', () => {
  it('exports the 20px control size and renders without ThemeProvider', () => {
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

  it('scopes only the base .react95-switch selector in scopeSwitchBaseCss', () => {
    const scoped = scopeSwitchBaseCss(switchBaseCss);

    expect(scoped).toContain('& {');
    expect(scoped).toContain('&:where([data-disabled])');
    expect(scoped).toContain("[role='menuitem'] &");
    expect(scoped).toContain('.react95-switch__input');
    expect(scoped).toContain('.react95-switch__label');
    expect(scoped).not.toMatch(/\.react95-switch(?![\w-])/);
  });

  it('bridges plain theme tokens and skips self-referencing CSS var tokens with boundary matching', () => {
    expect(getSwitchBaseThemeVars(undefined)).toBe('');
    expect(getSwitchBaseThemeVars(cssVarTheme)).toBe('');

    const customThemeVars = getSwitchBaseThemeVars({
      materialText: '#112233',
      materialTextDisabled: 'var(--react95-material-text-disabled-custom)',
      materialTextDisabledShadow:
        'var(--react95-material-text-disabled-shadow)',
      materialTextInvert: '#fefefe'
    });

    expect(customThemeVars).toContain('--react95-material-text: #112233;');
    expect(customThemeVars).toContain(
      '--react95-material-text-disabled: var(--react95-material-text-disabled-custom);'
    );
    expect(customThemeVars).not.toContain(
      '--react95-material-text-disabled-shadow:'
    );
    expect(customThemeVars).toContain(
      '--react95-material-text-invert: #fefefe;'
    );
  });

  it('has zero styled-components imports in SwitchBase.tsx', () => {
    const source = readFileSync(resolve(currentDir, 'SwitchBase.tsx'), 'utf8');
    expect(source).not.toContain('styled-components');
    expect(source).not.toContain('StyledMenuListItem');
  });
});
