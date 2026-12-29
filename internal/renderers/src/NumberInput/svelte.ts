import { isComposing } from '../common/isComposing';
import { resetRoot } from '../common/observeReset';
import {
  NUMBER_INPUT_BUTTONS_CLASS_NAME,
  NUMBER_INPUT_BUTTON_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_FIELD_CLASS_NAME,
  NUMBER_INPUT_ICON_CLASS_NAME,
  NUMBER_INPUT_ICON_DOWN_CLASS_NAME,
  NUMBER_INPUT_ICON_UP_CLASS_NAME,
  NUMBER_INPUT_INPUT_CLASS_NAME,
  createNumberInputController,
  createNumberInputState,
  formatNumberInputValue,
  getNumberInputButtonAttributes,
  getNumberInputFieldAttributes,
  getNumberInputInputAttributes,
  getNumberInputRootAttributes,
  parseNumberInputValue,
  stepNumberInputElement,
  stepNumberValue,
  type NumberInputButtonAttributes,
  type NumberInputClassOptions,
  type NumberInputConstraints,
  type NumberInputController,
  type NumberInputControllerOptions,
  type NumberInputFieldAttributes,
  type NumberInputInputAttributes,
  type NumberInputRootAttributes,
  type NumberInputState,
  type NumberInputStateOptions,
  type NumberInputStep,
  type NumberInputStepDirection,
  type NumberInputVariant
} from './core';
import { observeNumberInputResetReads } from './resetRead';
import { numberInputStepKey } from './step';

export {
  NUMBER_INPUT_BUTTONS_CLASS_NAME,
  NUMBER_INPUT_BUTTON_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NUMBER_INPUT_DEFAULT_DECREMENT_LABEL,
  NUMBER_INPUT_DEFAULT_INCREMENT_LABEL,
  NUMBER_INPUT_FIELD_CLASS_NAME,
  NUMBER_INPUT_ICON_CLASS_NAME,
  NUMBER_INPUT_ICON_DOWN_CLASS_NAME,
  NUMBER_INPUT_ICON_UP_CLASS_NAME,
  NUMBER_INPUT_INPUT_CLASS_NAME,
  formatNumberInputValue,
  parseNumberInputValue,
  stepNumberInputElement,
  stepNumberValue
};

export type {
  NumberInputButtonAttributes,
  NumberInputClassOptions,
  NumberInputConstraints,
  NumberInputController,
  NumberInputControllerOptions,
  NumberInputFieldAttributes,
  NumberInputInputAttributes,
  NumberInputRootAttributes,
  NumberInputState,
  NumberInputStateOptions,
  NumberInputStep,
  NumberInputStepDirection,
  NumberInputVariant
};

export type SvelteNumberInputButtonsProps = {
  readonly class?: string;
};

export type SvelteNumberInputIconProps = {
  readonly 'aria-hidden': 'true';
  readonly class?: string;
};

export type SvelteNumberInputInputPropsOptions = NumberInputClassOptions & {
  readonly onInput?: ((value: number, event: Event) => void) | undefined;
  readonly onBlur?: ((event: FocusEvent) => void) | undefined;
  readonly onKeyDown?: ((event: KeyboardEvent) => void) | undefined;
};

export type SvelteNumberInputInputProps = Omit<
  NumberInputInputAttributes,
  'value'
> & {
  readonly value?: string | undefined;
  readonly defaultValue?: string | undefined;
  readonly oninput: (event: Event) => void;
  readonly onblur: (event: FocusEvent) => void;
  readonly onkeydown: (event: KeyboardEvent) => void;
  readonly [key: symbol]:
    | ((node: HTMLInputElement) => void | (() => void))
    | undefined;
};

export type SvelteNumberInputButtonPropsOptions = NumberInputClassOptions & {
  readonly onClick?: ((value: number, event: MouseEvent) => void) | undefined;
};

export type SvelteNumberInputButtonProps = NumberInputButtonAttributes & {
  readonly onclick: (event: MouseEvent) => void;
};

export type SvelteNumberInputOptions = NumberInputStateOptions & {
  readonly defaultValue?: number | undefined;
  readonly styled?: boolean | undefined;
  readonly className?: string | undefined;
  readonly onChange?: ((value: number, event?: Event) => void) | undefined;
  readonly onInput?: ((value: number, event: Event) => void) | undefined;
  readonly onBlur?: ((event: FocusEvent) => void) | undefined;
  readonly onKeyDown?: ((event: KeyboardEvent) => void) | undefined;
};

export type SvelteNumberInput = {
  readonly state: NumberInputState;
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
  readonly rootProps: NumberInputRootAttributes;
  readonly fieldProps: NumberInputFieldAttributes;
  readonly buttonsProps: SvelteNumberInputButtonsProps;
  readonly inputProps: SvelteNumberInputInputProps;
  readonly incrementButtonProps: SvelteNumberInputButtonProps;
  readonly decrementButtonProps: SvelteNumberInputButtonProps;
  readonly getRootProps: (
    options?: NumberInputClassOptions
  ) => NumberInputRootAttributes;
  readonly getFieldProps: (
    options?: NumberInputClassOptions
  ) => NumberInputFieldAttributes;
  readonly getButtonsProps: (
    options?: NumberInputClassOptions
  ) => SvelteNumberInputButtonsProps;
  readonly getInputProps: (
    options?: SvelteNumberInputInputPropsOptions
  ) => SvelteNumberInputInputProps;
  readonly getButtonProps: (
    direction: NumberInputStepDirection,
    options?: SvelteNumberInputButtonPropsOptions
  ) => SvelteNumberInputButtonProps;
  readonly getIconProps: (
    direction: NumberInputStepDirection,
    options?: NumberInputClassOptions
  ) => SvelteNumberInputIconProps;
  readonly stepValue: (
    direction: NumberInputStepDirection,
    count?: number
  ) => number | undefined;
  readonly stepUp: (count?: number, event?: Event) => number | undefined;
  readonly stepDown: (count?: number, event?: Event) => number | undefined;
};

export type SvelteNumberInputActionOptions = NumberInputControllerOptions;

export type SvelteNumberInputAttachment = (node: HTMLElement) => () => void;

export type SvelteNumberInputActionReturn = {
  readonly update: (nextOptions?: SvelteNumberInputActionOptions) => void;
  readonly destroy: () => void;
};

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

function findOwnedInput(button: Element | null): HTMLInputElement | null {
  const root = button?.closest('[data-variant]');
  if (!root) {
    return null;
  }
  return (
    root.querySelector<HTMLInputElement>('input[type="number"]') ??
    root.querySelector<HTMLInputElement>('input')
  );
}

// Svelte can replace an attachment in the microtask between a parent write
// and its render. Read the field after that render and notify the current
// attachment. A fresh edit, step or reset supersedes the pending blur.
type ChangeHandler = (value: number, event: Event) => void;
const blurHandlers = new WeakMap<HTMLInputElement, ChangeHandler>();
const pendingBlurs = new WeakMap<HTMLInputElement, Event>();

function notifyAfterUpdate(input: HTMLInputElement, event: Event): void {
  pendingBlurs.set(input, event);
  // A later listener in the same dispatch can still enqueue the render.
  // Wait for that microtask too, without deferring to a later user action.
  queueMicrotask(() => {
    queueMicrotask(() => {
      if (pendingBlurs.get(input) !== event) return;
      pendingBlurs.delete(input);
      blurHandlers.get(input)?.(parseNumberInputValue(input.value), event);
    });
  });
}

const RESET_ATTACHMENT_KEY = Symbol('@attach');

type InputResetState = {
  readonly cancel: () => void;
  readonly flushOnBlur: (deferredCommit?: () => void) => boolean;
  readonly resolveBeforeStepOrReset: () => void;
};

const inputResetStates = new WeakMap<HTMLInputElement, InputResetState>();
const reattachInputResets = new WeakMap<HTMLInputElement, Event>();

function cancelPendingInputReset(inputEl: HTMLInputElement | null): void {
  if (!inputEl) {
    return;
  }
  pendingBlurs.delete(inputEl);
  inputResetStates.get(inputEl)?.cancel();
}

function flushInputResetOnBlur(
  inputEl: HTMLInputElement | null,
  deferredCommit?: () => void
): boolean {
  if (!inputEl) {
    return false;
  }
  return inputResetStates.get(inputEl)?.flushOnBlur(deferredCommit) ?? false;
}

function resolvePendingInputReset(inputEl: HTMLInputElement | null): void {
  if (!inputEl) {
    return;
  }
  pendingBlurs.delete(inputEl);
  inputResetStates.get(inputEl)?.resolveBeforeStepOrReset();
}

// A Svelte attachment can run before its host joins the form. Resolve the
// owner at reset time so the next submit or FormData read sees the model.
function observeSvelteReset(
  input: HTMLInputElement,
  handle: (event: Event) => void,
  read: () => string | undefined,
  inherited?: Event
) {
  const target = input.form ?? resetRoot(input);
  let stopReads: (() => void) | undefined;
  function reset(event: Event) {
    stopReads?.();
    stopReads = observeNumberInputResetReads(input, read);
    handle(event);
  }
  function onReset(event: Event) {
    if (event.target === input.form) reset(event);
  }
  target.addEventListener('reset', onReset, true);
  if (inherited && !inherited.defaultPrevented) reset(inherited);
  return () => {
    stopReads?.();
    target.removeEventListener('reset', onReset, true);
  };
}

function createInputResetAttachment(
  expectedValue: string | undefined,
  onChange: ChangeHandler | undefined
): (node: HTMLInputElement) => () => void {
  const isControlled = expectedValue !== undefined;
  return (node: HTMLInputElement) => {
    const targetInput = node;
    if (isControlled && onChange) blurHandlers.set(node, onChange);
    let disposed = false;
    let pendingTimer: ReturnType<typeof setTimeout> | undefined;
    let pendingEvent: Event | undefined;
    let pendingDeferredBlur: (() => void) | undefined;
    const cancel = () => {
      if (pendingTimer !== undefined) {
        clearTimeout(pendingTimer);
        pendingTimer = undefined;
      }
      pendingEvent = undefined;
      pendingDeferredBlur = undefined;
    };
    const flushOnBlur = (deferredCommit?: () => void) => {
      if (pendingTimer === undefined) {
        return false;
      }
      const event = pendingEvent;
      if (disposed || !targetInput.isConnected) {
        cancel();
        return false;
      }
      if (event?.defaultPrevented) {
        cancel();
        return false;
      }
      if (event && event.eventPhase !== Event.NONE) {
        pendingDeferredBlur = deferredCommit;
        return true;
      }
      cancel();
      if (isControlled) {
        targetInput.value = expectedValue;
      }
      return true;
    };
    const resolveBeforeStepOrReset = () => {
      if (pendingTimer === undefined) {
        return;
      }
      const event = pendingEvent;
      if (disposed || !targetInput.isConnected) {
        cancel();
        return;
      }
      const shouldRestoreControlled =
        isControlled &&
        event !== undefined &&
        !event.defaultPrevented &&
        event.eventPhase === Event.NONE;
      cancel();
      if (shouldRestoreControlled) {
        targetInput.value = expectedValue;
      }
    };
    const handler = (event: Event) => {
      pendingBlurs.delete(node);
      resolveBeforeStepOrReset();
      pendingEvent = event;
      pendingTimer = setTimeout(() => {
        const deferredBlur = pendingDeferredBlur;
        pendingTimer = undefined;
        pendingEvent = undefined;
        pendingDeferredBlur = undefined;
        if (disposed || !targetInput.isConnected) {
          return;
        }
        if (event.defaultPrevented) {
          deferredBlur?.();
          return;
        }
        if (isControlled) {
          targetInput.value = expectedValue;
        }
      }, 0);
    };
    const stateEntry: InputResetState = {
      cancel,
      flushOnBlur,
      resolveBeforeStepOrReset
    };
    inputResetStates.set(targetInput, stateEntry);
    const inheritedReset = reattachInputResets.get(targetInput);
    reattachInputResets.delete(targetInput);
    const stopObserving = observeSvelteReset(
      node,
      handler,
      () =>
        pendingEvent?.eventPhase === Event.NONE &&
        !pendingEvent.defaultPrevented
          ? expectedValue
          : undefined,
      inheritedReset
    );
    return () => {
      // A render can replace the attachment after native reset but before
      // the focused input leaves. An accepted reset must still suppress the blur.
      const resetToTransfer =
        pendingTimer !== undefined &&
        pendingEvent &&
        !pendingEvent.defaultPrevented &&
        (pendingEvent.eventPhase !== Event.NONE ||
          getActiveElement(targetInput) === targetInput) &&
        targetInput.isConnected
          ? pendingEvent
          : undefined;
      disposed = true;
      cancel();
      stopObserving();
      blurHandlers.delete(node);
      if (inputResetStates.get(targetInput) === stateEntry) {
        inputResetStates.delete(targetInput);
      }
      if (resetToTransfer) {
        reattachInputResets.set(targetInput, resetToTransfer);
        queueMicrotask(() => {
          if (reattachInputResets.get(targetInput) === resetToTransfer) {
            reattachInputResets.delete(targetInput);
          }
        });
      }
    };
  };
}

function hasOwnValueOption(options: object): boolean {
  return Object.prototype.hasOwnProperty.call(options, 'value');
}

export function createSvelteNumberInput(
  options: SvelteNumberInputOptions = {}
): SvelteNumberInput {
  const {
    styled = true,
    className,
    onChange,
    onInput,
    onBlur,
    onKeyDown
  } = options;
  const isControlled = hasOwnValueOption(options);
  const state = createNumberInputState(
    isControlled ? options : { ...options, value: options.defaultValue }
  );

  const stepValue = (
    direction: NumberInputStepDirection,
    count = 1
  ): number | undefined => {
    if (state.buttonsDisabled) {
      return undefined;
    }
    return stepNumberValue(
      state.value,
      direction,
      {
        min: state.min,
        max: state.max,
        step: state.step,
        stepBase: state.stepBase
      },
      count
    );
  };

  const commitStep = (
    direction: NumberInputStepDirection,
    count = 1,
    event?: Event
  ): number | undefined => {
    const nextValue = stepValue(direction, count);
    if (nextValue === undefined) {
      return undefined;
    }
    onChange?.(nextValue, event);
    return nextValue;
  };

  const getRootProps = (
    rootOptions?: NumberInputClassOptions
  ): NumberInputRootAttributes => {
    const resolvedClassName = rootOptions?.className ?? className;
    return getNumberInputRootAttributes(state, {
      styled: rootOptions?.styled ?? styled,
      ...(resolvedClassName !== undefined
        ? { className: resolvedClassName }
        : {})
    });
  };

  const getFieldProps = (
    fieldOptions?: NumberInputClassOptions
  ): NumberInputFieldAttributes =>
    getNumberInputFieldAttributes({
      styled: fieldOptions?.styled ?? styled,
      ...(fieldOptions?.className !== undefined
        ? { className: fieldOptions.className }
        : {})
    });

  const getButtonsProps = (
    buttonsOptions?: NumberInputClassOptions
  ): SvelteNumberInputButtonsProps => {
    const resolvedClass = joinClassNames(
      (buttonsOptions?.styled ?? styled)
        ? NUMBER_INPUT_BUTTONS_CLASS_NAME
        : undefined,
      buttonsOptions?.className
    );
    return resolvedClass ? { class: resolvedClass } : {};
  };

  const getIconProps = (
    direction: NumberInputStepDirection,
    iconOptions?: NumberInputClassOptions
  ): SvelteNumberInputIconProps => {
    const isStyled = iconOptions?.styled ?? styled;
    const resolvedClass = joinClassNames(
      isStyled ? NUMBER_INPUT_ICON_CLASS_NAME : undefined,
      isStyled
        ? direction === 'up'
          ? NUMBER_INPUT_ICON_UP_CLASS_NAME
          : NUMBER_INPUT_ICON_DOWN_CLASS_NAME
        : undefined,
      iconOptions?.className
    );
    return {
      'aria-hidden': 'true',
      ...(resolvedClass ? { class: resolvedClass } : {})
    };
  };

  const getInputProps = (
    inputOptions?: SvelteNumberInputInputPropsOptions
  ): SvelteNumberInputInputProps => {
    const { value: attrValue, ...restInputAttrs } =
      getNumberInputInputAttributes(state, {
        styled: inputOptions?.styled ?? styled,
        ...(inputOptions?.className !== undefined
          ? { className: inputOptions.className }
          : {})
      });
    const valueProps: {
      readonly value?: string;
      readonly defaultValue?: string;
    } = isControlled
      ? { value: attrValue }
      : attrValue !== ''
        ? { defaultValue: attrValue }
        : {};

    return {
      ...restInputAttrs,
      ...valueProps,
      [RESET_ATTACHMENT_KEY]: createInputResetAttachment(
        isControlled ? attrValue : undefined,
        onChange
      ),
      oninput: (event: Event) => {
        if (state.disabled || state.readOnly) {
          return;
        }
        const target =
          event.currentTarget instanceof HTMLInputElement
            ? event.currentTarget
            : event.target instanceof HTMLInputElement
              ? event.target
              : null;
        cancelPendingInputReset(target);
        const nextValue = target
          ? parseNumberInputValue(target.value)
          : Number.NaN;
        inputOptions?.onInput?.(nextValue, event);
        onInput?.(nextValue, event);
        if (target?.validity.badInput) {
          return;
        }
        onChange?.(nextValue, event);
      },
      onblur: (event: FocusEvent) => {
        inputOptions?.onBlur?.(event);
        onBlur?.(event);
        const inputEl =
          event.currentTarget instanceof HTMLInputElement
            ? event.currentTarget
            : event.target instanceof HTMLInputElement
              ? event.target
              : null;
        const rootEl = inputEl?.closest('[data-variant]');
        const related = event.relatedTarget;
        if (
          related instanceof Element &&
          related.closest('[data-number-input-action]') &&
          (!rootEl || rootEl.contains(related))
        ) {
          return;
        }
        const commitBlur = () => {
          const parsed = inputEl
            ? parseNumberInputValue(inputEl.value)
            : (state.value ?? Number.NaN);
          if (!Number.isNaN(parsed) || state.value !== undefined) {
            if (isControlled && inputEl && blurHandlers.has(inputEl)) {
              notifyAfterUpdate(inputEl, event);
              return;
            }
            onChange?.(parsed, event);
          }
        };
        if (flushInputResetOnBlur(inputEl, commitBlur)) {
          return;
        }
        commitBlur();
      },
      onkeydown: (event: KeyboardEvent) => {
        inputOptions?.onKeyDown?.(event);
        onKeyDown?.(event);
        if (event.isComposing || state.disabled || state.readOnly) return;
        const direction = numberInputStepKey(event, state.step, isControlled);
        if (!direction) return;
        const inputEl =
          event.currentTarget instanceof HTMLInputElement
            ? event.currentTarget
            : event.target instanceof HTMLInputElement
              ? event.target
              : null;
        resolvePendingInputReset(inputEl);
        const nextValue = inputEl
          ? stepNumberInputElement(inputEl, direction)
          : stepValue(direction);
        if (nextValue === undefined) {
          return;
        }
        onChange?.(nextValue, event);
      }
    };
  };

  const getButtonProps = (
    direction: NumberInputStepDirection,
    buttonOptions?: SvelteNumberInputButtonPropsOptions
  ): SvelteNumberInputButtonProps => ({
    ...getNumberInputButtonAttributes(state, direction, {
      styled: buttonOptions?.styled ?? styled,
      ...(buttonOptions?.className !== undefined
        ? { className: buttonOptions.className }
        : {})
    }),
    onclick: (event: MouseEvent) => {
      if (state.buttonsDisabled) {
        event.preventDefault();
        return;
      }
      const buttonEl =
        event.currentTarget instanceof Element
          ? event.currentTarget
          : event.target instanceof Element
            ? event.target.closest('button')
            : null;
      const inputEl = findOwnedInput(buttonEl);
      resolvePendingInputReset(inputEl);
      const nextValue = inputEl
        ? stepNumberInputElement(inputEl, direction, 1, {
            commit: !isControlled
          })
        : stepValue(direction);
      if (nextValue === undefined) {
        return;
      }
      buttonOptions?.onClick?.(nextValue, event);
      onChange?.(nextValue, event);
    }
  });

  return {
    state,
    value: state.value,
    inputValue: state.inputValue,
    min: state.min,
    max: state.max,
    step: state.step,
    stepBase: state.stepBase,
    disabled: state.disabled,
    readOnly: state.readOnly,
    buttonsDisabled: state.buttonsDisabled,
    variant: state.variant,
    rootProps: getRootProps(),
    fieldProps: getFieldProps(),
    buttonsProps: getButtonsProps(),
    inputProps: getInputProps(),
    incrementButtonProps: getButtonProps('up'),
    decrementButtonProps: getButtonProps('down'),
    getRootProps,
    getFieldProps,
    getButtonsProps,
    getInputProps,
    getButtonProps,
    getIconProps,
    stepValue,
    stepUp: (count = 1, event?: Event) => commitStep('up', count, event),
    stepDown: (count = 1, event?: Event) => commitStep('down', count, event)
  };
}

function collectNumberInputElements(
  root: HTMLElement,
  options: SvelteNumberInputActionOptions
): {
  readonly input: HTMLInputElement | null;
  readonly field: HTMLElement | null;
  readonly buttons: HTMLElement | null;
  readonly incrementButton: HTMLButtonElement | null;
  readonly decrementButton: HTMLButtonElement | null;
  readonly incrementIcon: HTMLElement | null;
  readonly decrementIcon: HTMLElement | null;
} {
  const input =
    options.input ??
    root.querySelector<HTMLInputElement>('input[type="number"]') ??
    root.querySelector<HTMLInputElement>('input');
  // The caller can supply controls outside the host. Their parents belong
  // to the application, even when the controls use Kit95 classes.
  function wrapper(element: HTMLElement | null) {
    const parent = element?.parentElement;
    return parent && parent !== root && root.contains(parent) ? parent : null;
  }

  const hasExplicitAction = Boolean(
    root.querySelector('button[data-number-input-action]')
  );
  const positionalButtons = hasExplicitAction
    ? []
    : Array.from(root.querySelectorAll<HTMLButtonElement>('button')).filter(
        button => {
          const typeAttr = button.getAttribute('type')?.toLowerCase();
          return typeAttr !== 'submit' && typeAttr !== 'reset';
        }
      );

  const incrementButton =
    options.incrementButton ??
    root.querySelector<HTMLButtonElement>(
      'button[data-number-input-action="increment"]'
    ) ??
    root.querySelector<HTMLButtonElement>('button[data-testid="increment"]') ??
    (positionalButtons.length >= 2 ? (positionalButtons[0] ?? null) : null);

  const decrementButton =
    options.decrementButton ??
    root.querySelector<HTMLButtonElement>(
      'button[data-number-input-action="decrement"]'
    ) ??
    root.querySelector<HTMLButtonElement>('button[data-testid="decrement"]') ??
    (positionalButtons.length >= 2 ? (positionalButtons[1] ?? null) : null);

  const findIcon = (button: HTMLButtonElement | null): HTMLElement | null => {
    if (!button) return null;
    const ariaHidden = button.querySelector<HTMLElement>(
      'span[aria-hidden="true"]'
    );
    if (ariaHidden) return ariaHidden;
    const first = button.firstElementChild;
    return first instanceof HTMLSpanElement && first.textContent.trim() === ''
      ? first
      : null;
  };

  return {
    input,
    field: wrapper(input),
    buttons: wrapper(incrementButton) ?? wrapper(decrementButton),
    incrementButton,
    decrementButton,
    incrementIcon: findIcon(incrementButton),
    decrementIcon: findIcon(decrementButton)
  };
}

type ControlledValueReader = () => {
  readonly controlled: boolean;
  readonly value: number | undefined;
};

type ReattachSpinnerExit = {
  readonly activeSpinner: HTMLElement;
  readonly hasValueOrEdited: boolean;
};

const reattachSpinnerExits = new WeakMap<HTMLElement, ReattachSpinnerExit>();
const reattachPendingResets = new WeakMap<HTMLElement, Event>();

function getActiveElement(node: HTMLElement): Element | null {
  const root = node.getRootNode();
  return root instanceof ShadowRoot
    ? root.activeElement
    : node.ownerDocument.activeElement;
}

function createManagedNumberInputController(
  node: HTMLElement,
  options: SvelteNumberInputActionOptions,
  getControlledState: ControlledValueReader = () => ({
    controlled: hasOwnValueOption(options),
    value: options.value
  })
): NumberInputController {
  const elements = collectNumberInputElements(node, options);
  const generatedClasses = new Map<HTMLElement, Set<string>>();

  const addGeneratedClass = (el: HTMLElement | null, cls: string) => {
    if (!el || el.classList.contains(cls)) {
      return;
    }
    el.classList.add(cls);
    let set = generatedClasses.get(el);
    if (!set) {
      set = new Set();
      generatedClasses.set(el, set);
    }
    set.add(cls);
  };

  if (options.styled !== false) {
    addGeneratedClass(node, NUMBER_INPUT_CLASS_NAME);
    addGeneratedClass(elements.field, NUMBER_INPUT_FIELD_CLASS_NAME);
    addGeneratedClass(elements.input, NUMBER_INPUT_INPUT_CLASS_NAME);
    addGeneratedClass(elements.buttons, NUMBER_INPUT_BUTTONS_CLASS_NAME);
    addGeneratedClass(elements.incrementButton, NUMBER_INPUT_BUTTON_CLASS_NAME);
    addGeneratedClass(elements.decrementButton, NUMBER_INPUT_BUTTON_CLASS_NAME);
    addGeneratedClass(elements.incrementIcon, NUMBER_INPUT_ICON_CLASS_NAME);
    addGeneratedClass(elements.incrementIcon, NUMBER_INPUT_ICON_UP_CLASS_NAME);
    addGeneratedClass(elements.decrementIcon, NUMBER_INPUT_ICON_CLASS_NAME);
    addGeneratedClass(
      elements.decrementIcon,
      NUMBER_INPUT_ICON_DOWN_CLASS_NAME
    );
  }

  const isSpinButtonTarget = (target: EventTarget | null): boolean =>
    target instanceof Node &&
    (target === elements.incrementButton ||
      target === elements.decrementButton ||
      Boolean(elements.incrementButton?.contains(target)) ||
      Boolean(elements.decrementButton?.contains(target)));

  const inheritedEntry = reattachSpinnerExits.get(node);
  reattachSpinnerExits.delete(node);
  let inheritedSpinnerExit = Boolean(
    inheritedEntry &&
    getActiveElement(node) === inheritedEntry.activeSpinner &&
    isSpinButtonTarget(inheritedEntry.activeSpinner)
  );
  let hasPendingSpinnerExit = inheritedSpinnerExit;
  let hasValueOrEdited =
    (inheritedSpinnerExit && Boolean(inheritedEntry?.hasValueOrEdited)) ||
    !Number.isNaN(parseNumberInputValue(elements.input?.value ?? ''));
  const inheritedReset = reattachPendingResets.get(node);
  reattachPendingResets.delete(node);
  const hasActiveInheritedReset = Boolean(
    inheritedReset && !inheritedReset.defaultPrevented
  );
  let suppressedInheritedBlurEvent: Event | null = null;
  let pendingDeferredSpinnerBlur: (() => void) | undefined;
  const inheritedResetBlurRef: {
    handle?: (event: FocusEvent) => void;
  } = {};
  const onBeforeInputBlurForInheritedReset = (event: FocusEvent) => {
    inheritedResetBlurRef.handle?.(event);
  };
  if (hasActiveInheritedReset) {
    elements.input?.addEventListener(
      'blur',
      onBeforeInputBlurForInheritedReset
    );
    elements.incrementButton?.addEventListener(
      'blur',
      onBeforeInputBlurForInheritedReset
    );
    elements.decrementButton?.addEventListener(
      'blur',
      onBeforeInputBlurForInheritedReset
    );
  }

  const input = elements.input;
  const notify = (value: number, event?: Event) => {
    if (
      suppressedInheritedBlurEvent &&
      event === suppressedInheritedBlurEvent
    ) {
      suppressedInheritedBlurEvent = null;
      return;
    }
    if (input && event?.type === 'blur' && getControlledState().controlled) {
      notifyAfterUpdate(input, event);
      return;
    }
    options.onChange?.(value, event);
  };
  if (input && options.onChange) blurHandlers.set(input, options.onChange);
  const controller = createNumberInputController(node, {
    ...options,
    styled: false,
    onChange: notify
  });

  if (hasOwnValueOption(options) && options.value === undefined) {
    controller.setValue(undefined);
  }

  let disposed = false;
  let pendingResetTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingResetEvent: Event | undefined;
  const cancelPendingReset = () => {
    if (pendingResetTimer !== undefined) {
      clearTimeout(pendingResetTimer);
      pendingResetTimer = undefined;
    }
    pendingResetEvent = undefined;
    pendingDeferredSpinnerBlur = undefined;
  };
  const flushCompletedControlledReset = () => {
    if (pendingResetTimer === undefined) {
      return;
    }
    const event = pendingResetEvent;
    const shouldRestore =
      !disposed &&
      event !== undefined &&
      !event.defaultPrevented &&
      event.eventPhase === Event.NONE;
    cancelPendingReset();
    if (shouldRestore) {
      const current = getControlledState();
      if (current.controlled) {
        controller.setValue(current.value);
      }
    }
  };
  const onControlledInput = () => {
    if (input) pendingBlurs.delete(input);
    cancelPendingReset();
    hasValueOrEdited = true;
  };
  const onBeforeStepClick = () => {
    if (input) pendingBlurs.delete(input);
    flushCompletedControlledReset();
    hasPendingSpinnerExit = false;
    inheritedSpinnerExit = false;
  };
  const onBeforeStepKeyDown = (event: KeyboardEvent) => {
    if (
      !isComposing(event) &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    ) {
      if (input) pendingBlurs.delete(input);
      flushCompletedControlledReset();
    }
  };
  const onInputBlurForSpinner = (event: FocusEvent) => {
    if (isSpinButtonTarget(event.relatedTarget)) {
      hasPendingSpinnerExit = true;
      return;
    }
    hasPendingSpinnerExit = false;
    inheritedSpinnerExit = false;
  };
  const onButtonBlurForSpinner = (event: FocusEvent) => {
    const related = event.relatedTarget;
    if (related === elements.input) {
      hasPendingSpinnerExit = false;
      inheritedSpinnerExit = false;
      return;
    }
    if (isSpinButtonTarget(related)) {
      return;
    }
    const shouldNotifyInherited = inheritedSpinnerExit;
    hasPendingSpinnerExit = false;
    inheritedSpinnerExit = false;
    if (!shouldNotifyInherited) {
      return;
    }
    const commitInheritedBlur = () => {
      const parsed = elements.input
        ? parseNumberInputValue(elements.input.value)
        : Number.NaN;
      const current = getControlledState();
      if (
        !Number.isNaN(parsed) ||
        hasValueOrEdited ||
        (current.controlled && current.value !== undefined)
      ) {
        notify(parsed, event);
      }
    };
    if (pendingResetTimer !== undefined && pendingResetEvent) {
      if (!pendingResetEvent.defaultPrevented) {
        if (pendingResetEvent.eventPhase !== Event.NONE) {
          pendingDeferredSpinnerBlur = commitInheritedBlur;
        }
        return;
      }
      cancelPendingReset();
    }
    commitInheritedBlur();
  };
  const onControlledFormReset = (event: Event) => {
    if (input) pendingBlurs.delete(input);
    flushCompletedControlledReset();
    pendingResetEvent = event;
    pendingResetTimer = setTimeout(() => {
      const deferredSpinnerBlur = pendingDeferredSpinnerBlur;
      pendingResetTimer = undefined;
      pendingResetEvent = undefined;
      pendingDeferredSpinnerBlur = undefined;
      if (disposed) {
        return;
      }
      if (event.defaultPrevented) {
        deferredSpinnerBlur?.();
        return;
      }
      hasPendingSpinnerExit = false;
      inheritedSpinnerExit = false;
      const current = getControlledState();
      if (current.controlled) {
        hasValueOrEdited =
          current.value !== undefined && !Number.isNaN(current.value);
        controller.setValue(current.value);
      } else {
        hasValueOrEdited = !Number.isNaN(
          parseNumberInputValue(elements.input?.value ?? '')
        );
      }
    }, 0);
  };
  inheritedResetBlurRef.handle = (event: FocusEvent) => {
    const related = event.relatedTarget;
    if (related === elements.input || isSpinButtonTarget(related)) {
      return;
    }
    if (
      pendingResetTimer === undefined ||
      !pendingResetEvent ||
      pendingResetEvent !== inheritedReset
    ) {
      return;
    }
    if (pendingResetEvent.defaultPrevented) {
      cancelPendingReset();
      return;
    }
    suppressedInheritedBlurEvent = event;
    if (pendingResetEvent.eventPhase !== Event.NONE) {
      const fromButton = isSpinButtonTarget(event.currentTarget);
      if (!fromButton || hasPendingSpinnerExit) {
        pendingDeferredSpinnerBlur = () => {
          const parsed = elements.input
            ? parseNumberInputValue(elements.input.value)
            : Number.NaN;
          const current = getControlledState();
          if (
            !Number.isNaN(parsed) ||
            hasValueOrEdited ||
            (current.controlled && current.value !== undefined)
          ) {
            options.onChange?.(parsed, event);
          }
        };
      }
      return;
    }
    flushCompletedControlledReset();
    hasPendingSpinnerExit = false;
    inheritedSpinnerExit = false;
  };
  elements.input?.addEventListener('input', onControlledInput);
  elements.input?.addEventListener('blur', onInputBlurForSpinner);
  elements.input?.addEventListener('keydown', onBeforeStepKeyDown, {
    capture: true
  });
  elements.incrementButton?.addEventListener('click', onBeforeStepClick, {
    capture: true
  });
  elements.decrementButton?.addEventListener('click', onBeforeStepClick, {
    capture: true
  });
  elements.incrementButton?.addEventListener('blur', onButtonBlurForSpinner);
  elements.decrementButton?.addEventListener('blur', onButtonBlurForSpinner);
  const stopObserving =
    input &&
    observeSvelteReset(
      input,
      onControlledFormReset,
      () => {
        if (
          pendingResetEvent?.eventPhase !== Event.NONE ||
          pendingResetEvent.defaultPrevented
        )
          return undefined;
        const current = getControlledState();
        return current.controlled
          ? formatNumberInputValue(current.value)
          : undefined;
      },
      inheritedReset
    );

  return {
    getValue: () => controller.getValue(),
    getState: () => controller.getState(),
    setValue: value => {
      if (
        pendingResetTimer !== undefined &&
        pendingResetEvent !== undefined &&
        !pendingResetEvent.defaultPrevented &&
        pendingResetEvent.eventPhase === Event.NONE
      ) {
        hasPendingSpinnerExit = false;
        inheritedSpinnerExit = false;
        cancelPendingReset();
      } else if (
        pendingResetEvent === undefined ||
        pendingResetEvent.eventPhase === Event.NONE
      ) {
        cancelPendingReset();
      }
      hasValueOrEdited = value !== undefined && !Number.isNaN(value);
      controller.setValue(value);
    },
    stepUp: count => {
      flushCompletedControlledReset();
      hasPendingSpinnerExit = false;
      inheritedSpinnerExit = false;
      return controller.stepUp(count);
    },
    stepDown: count => {
      flushCompletedControlledReset();
      hasPendingSpinnerExit = false;
      inheritedSpinnerExit = false;
      return controller.stepDown(count);
    },
    sync: () => controller.sync(),
    destroy: () => {
      const completedAcceptedReset =
        pendingResetTimer !== undefined &&
        pendingResetEvent !== undefined &&
        !pendingResetEvent.defaultPrevented &&
        pendingResetEvent.eventPhase === Event.NONE;
      if (completedAcceptedReset) {
        hasPendingSpinnerExit = false;
        inheritedSpinnerExit = false;
      }
      const activeEl = getActiveElement(node);
      const preserveSpinnerExit =
        hasPendingSpinnerExit &&
        node.isConnected &&
        activeEl instanceof HTMLElement &&
        isSpinButtonTarget(activeEl);
      const resetToTransfer =
        pendingResetTimer !== undefined &&
        pendingResetEvent &&
        !pendingResetEvent.defaultPrevented &&
        (pendingResetEvent.eventPhase !== Event.NONE ||
          activeEl === elements.input) &&
        node.isConnected
          ? pendingResetEvent
          : undefined;
      disposed = true;
      cancelPendingReset();
      if (hasActiveInheritedReset) {
        elements.input?.removeEventListener(
          'blur',
          onBeforeInputBlurForInheritedReset
        );
        elements.incrementButton?.removeEventListener(
          'blur',
          onBeforeInputBlurForInheritedReset
        );
        elements.decrementButton?.removeEventListener(
          'blur',
          onBeforeInputBlurForInheritedReset
        );
      }
      elements.input?.removeEventListener('input', onControlledInput);
      elements.input?.removeEventListener('blur', onInputBlurForSpinner);
      elements.input?.removeEventListener('keydown', onBeforeStepKeyDown, {
        capture: true
      });
      elements.incrementButton?.removeEventListener(
        'click',
        onBeforeStepClick,
        { capture: true }
      );
      elements.decrementButton?.removeEventListener(
        'click',
        onBeforeStepClick,
        { capture: true }
      );
      elements.incrementButton?.removeEventListener(
        'blur',
        onButtonBlurForSpinner
      );
      elements.decrementButton?.removeEventListener(
        'blur',
        onButtonBlurForSpinner
      );
      if (input) blurHandlers.delete(input);
      stopObserving?.();
      controller.destroy();
      for (const [el, classes] of generatedClasses) {
        for (const cls of classes) {
          el.classList.remove(cls);
        }
      }
      generatedClasses.clear();
      if (preserveSpinnerExit) {
        const entry: ReattachSpinnerExit = {
          activeSpinner: activeEl,
          hasValueOrEdited
        };
        reattachSpinnerExits.set(node, entry);
        queueMicrotask(() => {
          if (reattachSpinnerExits.get(node) === entry) {
            reattachSpinnerExits.delete(node);
          }
        });
      }
      if (resetToTransfer) {
        reattachPendingResets.set(node, resetToTransfer);
        queueMicrotask(() => {
          if (reattachPendingResets.get(node) === resetToTransfer) {
            reattachPendingResets.delete(node);
          }
        });
      }
    }
  };
}

export function attachSvelteNumberInput(
  options: SvelteNumberInputActionOptions = {}
): SvelteNumberInputAttachment {
  return (node: HTMLElement) => {
    const controller = createManagedNumberInputController(node, options);
    return () => {
      controller.destroy();
    };
  };
}

export function svelteNumberInput(
  node: HTMLElement,
  options: SvelteNumberInputActionOptions = {}
): SvelteNumberInputActionReturn {
  let currentOptions: SvelteNumberInputActionOptions = options;
  let suppressOnChange = false;

  const createWrappedController = (
    controllerOptions: SvelteNumberInputActionOptions
  ): NumberInputController =>
    createManagedNumberInputController(
      node,
      {
        ...controllerOptions,
        onChange: (value, event) => {
          if (suppressOnChange) {
            return;
          }
          currentOptions.onChange?.(value, event);
        }
      },
      () => ({
        controlled: hasOwnValueOption(currentOptions),
        value: currentOptions.value
      })
    );

  let controller = createWrappedController(options);

  return {
    update(nextOptions: SvelteNumberInputActionOptions = {}) {
      const previous = currentOptions;
      currentOptions = nextOptions;

      const needsRecreate =
        nextOptions.input !== previous.input ||
        nextOptions.incrementButton !== previous.incrementButton ||
        nextOptions.decrementButton !== previous.decrementButton ||
        nextOptions.min !== previous.min ||
        nextOptions.max !== previous.max ||
        nextOptions.step !== previous.step ||
        nextOptions.disabled !== previous.disabled ||
        nextOptions.readOnly !== previous.readOnly ||
        nextOptions.variant !== previous.variant ||
        nextOptions.incrementLabel !== previous.incrementLabel ||
        nextOptions.decrementLabel !== previous.decrementLabel ||
        (nextOptions.styled ?? true) !== (previous.styled ?? true);

      if (needsRecreate) {
        controller.destroy();
        controller = createWrappedController(nextOptions);
        return;
      }

      controller.sync();

      if (
        hasOwnValueOption(nextOptions) &&
        nextOptions.value !== controller.getValue()
      ) {
        suppressOnChange = true;
        try {
          controller.setValue(nextOptions.value);
        } finally {
          suppressOnChange = false;
        }
      }
    },
    destroy() {
      controller.destroy();
    }
  };
}
