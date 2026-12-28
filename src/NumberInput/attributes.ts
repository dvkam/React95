import {
  NUMBER_INPUT_BUTTON_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_FIELD_CLASS_NAME,
  NUMBER_INPUT_INPUT_CLASS_NAME,
  formatNumberInputValue,
  resolveFiniteNumber,
  resolveStep,
  resolveVariant,
  type NumberInputStep,
  type NumberInputStepDirection,
  type NumberInputVariant
} from './step';

export type NumberInputConstraints = {
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly step?: NumberInputStep | undefined;
  readonly stepBase?: number | undefined;
};

export type NumberInputStateOptions = NumberInputConstraints & {
  readonly value?: number | undefined;
  readonly disabled?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  readonly variant?: NumberInputVariant | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly ariaLabel?: string | undefined;
  readonly ariaLabelledBy?: string | undefined;
  readonly ariaDescribedBy?: string | undefined;
  readonly incrementLabel?: string | undefined;
  readonly decrementLabel?: string | undefined;
};

export type NumberInputState = {
  readonly value: number | undefined;
  readonly inputValue: string;
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly step: NumberInputStep;
  readonly stepBase: number | undefined;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly buttonsDisabled: boolean;
  readonly variant: NumberInputVariant;
  readonly id: string | undefined;
  readonly name: string | undefined;
  readonly ariaLabel: string | undefined;
  readonly ariaLabelledBy: string | undefined;
  readonly ariaDescribedBy: string | undefined;
  readonly incrementLabel: string;
  readonly decrementLabel: string;
};

export type NumberInputClassOptions = {
  readonly styled?: boolean | undefined;
  readonly className?: string | undefined;
};

export type NumberInputRootAttributes = {
  readonly 'data-variant': NumberInputVariant;
  readonly 'data-disabled'?: '';
  readonly 'data-readonly'?: '';
  readonly class?: string;
};

export type NumberInputFieldAttributes = {
  readonly class?: string;
};

export type NumberInputInputAttributes = {
  readonly type: 'number';
  readonly value: string;
  readonly step: NumberInputStep;
  readonly min?: number;
  readonly max?: number;
  readonly id?: string;
  readonly name?: string;
  readonly disabled?: true;
  readonly readonly?: true;
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
  readonly 'aria-describedby'?: string;
  readonly class?: string;
};

export type NumberInputButtonAttributes = {
  readonly type: 'button';
  readonly 'aria-label': string;
  readonly 'data-number-input-action': 'increment' | 'decrement';
  readonly disabled?: true;
  readonly class?: string;
};

export function createNumberInputState(
  options: NumberInputStateOptions = {}
): NumberInputState {
  const value = resolveFiniteNumber(options.value);
  const disabled = Boolean(options.disabled);
  const readOnly = Boolean(options.readOnly);
  const variant = resolveVariant(options.variant);

  return {
    value,
    inputValue: formatNumberInputValue(value),
    min: resolveFiniteNumber(options.min),
    max: resolveFiniteNumber(options.max),
    step: resolveStep(options.step),
    stepBase: resolveFiniteNumber(options.stepBase),
    disabled,
    readOnly,
    buttonsDisabled: disabled || readOnly || options.step === 'any',
    variant,
    id: options.id,
    name: options.name,
    ariaLabel: options.ariaLabel,
    ariaLabelledBy: options.ariaLabelledBy,
    ariaDescribedBy: options.ariaDescribedBy,
    incrementLabel:
      options.incrementLabel ?? NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
    decrementLabel:
      options.decrementLabel ?? NUMBER_INPUT_DEFAULT_DECREMENT_LABEL
  };
}

function joinClassNames(
  ...parts: readonly (string | undefined | false)[]
): string | undefined {
  const tokens: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    for (const token of part.trim().split(/\s+/)) {
      if (token && !tokens.includes(token)) {
        tokens.push(token);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

export function getNumberInputRootAttributes(
  state: Pick<NumberInputState, 'variant' | 'disabled' | 'readOnly'>,
  options?: NumberInputClassOptions
): NumberInputRootAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_CLASS_NAME : undefined,
    options?.className
  );
  return {
    'data-variant': state.variant,
    ...(state.disabled ? { 'data-disabled': '' as const } : {}),
    ...(state.readOnly ? { 'data-readonly': '' as const } : {}),
    ...(className ? { class: className } : {})
  };
}

export function getNumberInputFieldAttributes(
  options?: NumberInputClassOptions
): NumberInputFieldAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_FIELD_CLASS_NAME : undefined,
    options?.className
  );
  return className ? { class: className } : {};
}

export function getNumberInputInputAttributes(
  state: Pick<
    NumberInputState,
    | 'inputValue'
    | 'min'
    | 'max'
    | 'step'
    | 'id'
    | 'name'
    | 'disabled'
    | 'readOnly'
    | 'ariaLabel'
    | 'ariaLabelledBy'
    | 'ariaDescribedBy'
  >,
  options?: NumberInputClassOptions
): NumberInputInputAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_INPUT_CLASS_NAME : undefined,
    options?.className
  );
  return {
    type: 'number',
    value: state.inputValue,
    step: state.step,
    ...(state.min !== undefined ? { min: state.min } : {}),
    ...(state.max !== undefined ? { max: state.max } : {}),
    ...(state.id !== undefined ? { id: state.id } : {}),
    ...(state.name !== undefined ? { name: state.name } : {}),
    ...(state.disabled ? { disabled: true as const } : {}),
    ...(state.readOnly ? { readonly: true as const } : {}),
    ...(state.ariaLabel !== undefined ? { 'aria-label': state.ariaLabel } : {}),
    ...(state.ariaLabelledBy !== undefined
      ? { 'aria-labelledby': state.ariaLabelledBy }
      : {}),
    ...(state.ariaDescribedBy !== undefined
      ? { 'aria-describedby': state.ariaDescribedBy }
      : {}),
    ...(className ? { class: className } : {})
  };
}

export function getNumberInputButtonAttributes(
  state: Pick<
    NumberInputState,
    'buttonsDisabled' | 'incrementLabel' | 'decrementLabel'
  >,
  direction: NumberInputStepDirection,
  options?: NumberInputClassOptions
): NumberInputButtonAttributes {
  const className = joinClassNames(
    options?.styled ? NUMBER_INPUT_BUTTON_CLASS_NAME : undefined,
    options?.className
  );
  return {
    type: 'button',
    'aria-label':
      direction === 'up' ? state.incrementLabel : state.decrementLabel,
    'data-number-input-action': direction === 'up' ? 'increment' : 'decrement',
    ...(state.buttonsDisabled ? { disabled: true as const } : {}),
    ...(className ? { class: className } : {})
  };
}
