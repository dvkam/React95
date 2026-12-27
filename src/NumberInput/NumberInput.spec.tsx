import { act, fireEvent, render } from '@testing-library/react';
import { createRef, useState } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { ServerStyleSheet, ThemeProvider } from 'styled-components';

import { renderWithTheme } from '../../test/utils';
import styled from '../common/styled';
import themes from '../common/themes';
import { cssVarTheme, themeToCss } from '../common/themes/css';
import { NumberField } from '../legacy/NumberField';
import { NUMBER_INPUT_CLASS_NAME, NumberInput } from './NumberInput';
import { NumberInput as RootNumberInput } from './NumberInputCompat';

import numberInputCss from './NumberInput.css?raw';

function injectStyle(cssText: string) {
  const styleEl = document.createElement('style');
  styleEl.textContent = cssText;
  document.head.appendChild(styleEl);
  return () => {
    styleEl.remove();
  };
}

// TODO: should we pass number or string to callbacks?
describe('<NumberInput />', () => {
  it('should call onChange on spin buttons click', () => {
    const handleChange = vi.fn();

    const { getByTestId } = renderWithTheme(
      <NumberInput onChange={handleChange} defaultValue={2} />
    );
    const spinButton = getByTestId('increment');
    spinButton.click();
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it('should call onChange on blur after keyboard input', () => {
    const handleChange = vi.fn();
    const { container } = renderWithTheme(
      <NumberInput onChange={handleChange} defaultValue={0} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    input.focus();
    fireEvent.change(input, { target: { value: '777' } });

    expect(handleChange).toHaveBeenCalledTimes(0);
    input.blur();

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(777);
  });

  it('should not call onChange on blur, when clicked element is one of the spin buttons', () => {
    const handleChange = vi.fn();

    const { getByTestId, container } = renderWithTheme(
      <NumberInput onChange={handleChange} value={0} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    input.focus();
    fireEvent.blur(input, { relatedTarget: incrementButton });
    expect(handleChange).not.toHaveBeenCalled();

    incrementButton.click();
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(1);
  });

  it('keeps form submission and FormData intact when stepping inside a form', () => {
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
    });
    const { container, getByTestId } = render(
      <form onSubmit={onSubmit}>
        <NumberInput
          aria-label='Quantity'
          name='qty'
          defaultValue={2}
          min={0}
          max={5}
          step={2}
        />
      </form>
    );
    const form = container.querySelector('form') as HTMLFormElement;
    const incrementButton = getByTestId('increment');

    fireEvent.click(incrementButton);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(new FormData(form).get('qty')).toBe('4');
    expect(form.checkValidity()).toBe(true);

    fireEvent.click(incrementButton);
    expect(new FormData(form).get('qty')).toBe('4');
    expect(form.checkValidity()).toBe(true);
  });

  it('should give correct result after user changes input value and then clicks increment button', () => {
    const handleChange = vi.fn();
    const { container, getByTestId } = renderWithTheme(
      <NumberInput onChange={handleChange} defaultValue={0} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    fireEvent.change(input, { target: { value: '2' } });
    incrementButton.click();

    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it('commits typed value when focus tabs from input through spin buttons to another element', () => {
    const handleChange = vi.fn();
    const { container, getByTestId, getByText } = renderWithTheme(
      <div>
        <NumberInput onChange={handleChange} defaultValue={0} />
        <button type='button'>Next</button>
      </div>
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');
    const nextButton = getByText('Next');

    fireEvent.change(input, { target: { value: '42' } });
    fireEvent.blur(input, { relatedTarget: incrementButton });
    expect(handleChange).not.toHaveBeenCalled();

    fireEvent.blur(incrementButton, { relatedTarget: nextButton });
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(42);
  });

  it('resets uncontrolled React NumberInput value on form.reset() unless canceled by onReset', async () => {
    const { container, getByTestId } = renderWithTheme(
      <form>
        <NumberInput
          aria-label='Quantity'
          name='qty'
          defaultValue={2}
          min={0}
          max={5}
          step={2}
        />
      </form>
    );
    const form = container.querySelector('form') as HTMLFormElement;
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');

    fireEvent.click(incrementButton);
    expect(input.value).toBe('4');
    expect(new FormData(form).get('qty')).toBe('4');

    await act(async () => {
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(input.value).toBe('2');
    expect(new FormData(form).get('qty')).toBe('2');

    // Rapid edit right after form.reset() before the macrotask fires is not clobbered
    await act(async () => {
      form.reset();
      fireEvent.change(input, { target: { value: '9' } });
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(input.value).toBe('9');
    expect(new FormData(form).get('qty')).toBe('9');

    // Canceled reset preserves edited value (both React onReset and later native listener)
    const canceled = renderWithTheme(
      <form
        onReset={e => {
          e.preventDefault();
        }}
      >
        <NumberInput aria-label='Canceled' name='canceled' defaultValue={2} />
      </form>
    );
    const canceledForm = canceled.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const canceledInput = canceled.container.querySelector(
      'input'
    ) as HTMLInputElement;

    fireEvent.change(canceledInput, { target: { value: '7' } });
    expect(canceledInput.value).toBe('7');

    await act(async () => {
      canceledForm.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(canceledInput.value).toBe('7');
    expect(new FormData(canceledForm).get('canceled')).toBe('7');
    canceled.unmount();

    const nativeCanceled = renderWithTheme(
      <form>
        <NumberInput
          aria-label='Native canceled'
          name='nativeCanceled'
          defaultValue={4}
        />
      </form>
    );
    const nativeForm = nativeCanceled.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const nativeInput = nativeCanceled.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const cancelNativeReset = (event: Event) => {
      event.preventDefault();
    };
    nativeForm.addEventListener('reset', cancelNativeReset);

    fireEvent.change(nativeInput, { target: { value: '8' } });
    await act(async () => {
      nativeForm.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(nativeInput.value).toBe('8');
    expect(new FormData(nativeForm).get('nativeCanceled')).toBe('8');
    nativeForm.removeEventListener('reset', cancelNativeReset);
  });

  it('clears pending blur commit on successful React form.reset() and preserves it on canceled reset', async () => {
    const handleChange = vi.fn();
    const { container, getByTestId, getByText, unmount } = renderWithTheme(
      <form>
        <NumberInput
          aria-label='Quantity'
          name='qty'
          defaultValue={2}
          onChange={handleChange}
        />
        <button type='button'>Next</button>
      </form>
    );
    const form = container.querySelector('form') as HTMLFormElement;
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');
    const nextButton = getByText('Next');

    fireEvent.change(input, { target: { value: '7' } });
    fireEvent.blur(input, { relatedTarget: incrementButton });
    await act(async () => {
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(input.value).toBe('2');
    fireEvent.blur(incrementButton, { relatedTarget: nextButton });
    expect(handleChange).not.toHaveBeenCalled();
    unmount();

    // Canceled reset keeps pending blur commit and emits 7 on exit
    const canceledChange = vi.fn();
    const canceled = renderWithTheme(
      <form
        onReset={e => {
          e.preventDefault();
        }}
      >
        <NumberInput
          aria-label='Canceled'
          name='canceled'
          defaultValue={2}
          onChange={canceledChange}
        />
        <button type='button'>Outside</button>
      </form>
    );
    const canceledForm = canceled.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const canceledInput = canceled.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const canceledInc = canceled.getByTestId('increment');
    const outsideButton = canceled.getByText('Outside');

    fireEvent.change(canceledInput, { target: { value: '7' } });
    fireEvent.blur(canceledInput, { relatedTarget: canceledInc });
    await act(async () => {
      canceledForm.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(canceledInput.value).toBe('7');
    fireEvent.blur(canceledInc, { relatedTarget: outsideButton });
    expect(canceledChange).toHaveBeenCalledTimes(1);
    expect(canceledChange).toHaveBeenCalledWith(7);
  });

  it('resets uncontrolled React NumberInput without defaultValue to empty without controlled/uncontrolled warnings', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const handleChange = vi.fn();
      const { container, getByTestId, getByText, unmount } = renderWithTheme(
        <form>
          <NumberInput
            aria-label='Optional quantity'
            name='qty'
            onChange={handleChange}
          />
          <button type='button'>Next</button>
        </form>
      );
      const form = container.querySelector('form') as HTMLFormElement;
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      const nextButton = getByText('Next');

      fireEvent.change(input, { target: { value: '5' } });
      fireEvent.blur(input, { relatedTarget: incrementButton });
      await act(async () => {
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
      });
      expect(input.value).toBe('');
      expect(new FormData(form).get('qty')).toBe('');
      fireEvent.blur(incrementButton, { relatedTarget: nextButton });
      expect(handleChange).not.toHaveBeenCalled();
      unmount();

      // Canceled reset keeps 5 and commits once on exit
      const canceledChange = vi.fn();
      const canceled = renderWithTheme(
        <form
          onReset={e => {
            e.preventDefault();
          }}
        >
          <NumberInput
            aria-label='Optional canceled'
            name='canceled'
            onChange={canceledChange}
          />
          <button type='button'>Outside</button>
        </form>
      );
      const canceledForm = canceled.container.querySelector(
        'form'
      ) as HTMLFormElement;
      const canceledInput = canceled.container.querySelector(
        'input'
      ) as HTMLInputElement;
      const canceledInc = canceled.getByTestId('increment');
      const outsideButton = canceled.getByText('Outside');

      fireEvent.change(canceledInput, { target: { value: '5' } });
      fireEvent.blur(canceledInput, { relatedTarget: canceledInc });
      await act(async () => {
        canceledForm.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
      });
      expect(canceledInput.value).toBe('5');
      expect(new FormData(canceledForm).get('canceled')).toBe('5');
      fireEvent.blur(canceledInc, { relatedTarget: outsideButton });
      expect(canceledChange).toHaveBeenCalledTimes(1);
      expect(canceledChange).toHaveBeenCalledWith(5);

      expect(errorSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });

  it('defers blur during reset dispatch and handles synchronous post-reset blur in React', async () => {
    // 1. Focus moved outside DURING accepted reset dispatch (input focused) -> submits 2, no stale 7
    const acceptedChange = vi.fn();
    const accepted = renderWithTheme(
      <form>
        <NumberInput
          aria-label='Dispatch accepted'
          name='qty'
          defaultValue={2}
          onChange={acceptedChange}
        />
        <button type='button'>Outside</button>
      </form>
    );
    const acceptedForm = accepted.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const acceptedInput = accepted.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const acceptedOutside = accepted.getByText('Outside');
    const moveFocusAccepted = () => {
      acceptedOutside.focus();
    };
    acceptedForm.addEventListener('reset', moveFocusAccepted);

    acceptedInput.focus();
    fireEvent.change(acceptedInput, { target: { value: '7' } });
    await act(async () => {
      acceptedForm.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(acceptedInput.value).toBe('2');
    expect(new FormData(acceptedForm).get('qty')).toBe('2');
    expect(acceptedChange).not.toHaveBeenCalled();
    acceptedForm.removeEventListener('reset', moveFocusAccepted);
    accepted.unmount();

    // 2. Focus moved outside DURING later-canceled reset dispatch (spinner focused) -> submits 7, commits 7 once
    const canceledChange = vi.fn();
    const canceled = renderWithTheme(
      <form
        onReset={e => {
          e.preventDefault();
        }}
      >
        <NumberInput
          aria-label='Dispatch canceled'
          name='qty'
          defaultValue={2}
          onChange={canceledChange}
        />
        <button type='button'>Outside</button>
      </form>
    );
    const canceledForm = canceled.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const canceledInput = canceled.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const canceledInc = canceled.getByTestId('increment');
    const canceledOutside = canceled.getByText('Outside');
    const moveFocusCanceled = () => {
      canceledOutside.focus();
    };
    canceledForm.addEventListener('reset', moveFocusCanceled);

    canceledInput.focus();
    fireEvent.change(canceledInput, { target: { value: '7' } });
    canceledInc.focus();
    await act(async () => {
      canceledForm.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(canceledInput.value).toBe('7');
    expect(new FormData(canceledForm).get('qty')).toBe('7');
    expect(canceledChange).toHaveBeenCalledTimes(1);
    expect(canceledChange).toHaveBeenCalledWith(7);

    // Revisiting spinner and leaving without editing must not replay the old commit
    canceledInc.focus();
    canceledOutside.focus();
    expect(canceledChange).toHaveBeenCalledTimes(1);

    canceledForm.removeEventListener('reset', moveFocusCanceled);
    canceled.unmount();

    // 3. Synchronous form.reset(); outside.focus() immediately after return (accepted) -> submits 2, no stale callback
    const syncChange = vi.fn();
    const syncView = renderWithTheme(
      <form>
        <NumberInput
          aria-label='Sync post reset'
          name='qty'
          defaultValue={2}
          onChange={syncChange}
        />
        <button type='button'>Outside</button>
      </form>
    );
    const syncForm = syncView.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const syncInput = syncView.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const syncInc = syncView.getByTestId('increment');
    const syncOutside = syncView.getByText('Outside');

    syncInput.focus();
    fireEvent.change(syncInput, { target: { value: '7' } });
    syncInc.focus();
    await act(async () => {
      syncForm.reset();
      syncOutside.focus();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(syncInput.value).toBe('2');
    expect(new FormData(syncForm).get('qty')).toBe('2');
    expect(syncChange).not.toHaveBeenCalled();
    syncView.unmount();

    // 4. Immediate Increment after accepted form.reset() steps from default 2 -> 3,
    // while immediate Increment after canceled form.reset() steps from edited 9 -> 10
    const stepAcceptedChange = vi.fn();
    const stepAccepted = renderWithTheme(
      <form>
        <NumberInput
          aria-label='Immediate step accepted'
          name='qty'
          defaultValue={2}
          onChange={stepAcceptedChange}
        />
      </form>
    );
    const stepAcceptedForm = stepAccepted.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const stepAcceptedInput = stepAccepted.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const stepAcceptedInc = stepAccepted.getByTestId('increment');

    fireEvent.change(stepAcceptedInput, { target: { value: '9' } });
    await act(async () => {
      stepAcceptedForm.reset();
      fireEvent.click(stepAcceptedInc);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(stepAcceptedInput.value).toBe('3');
    expect(new FormData(stepAcceptedForm).get('qty')).toBe('3');
    expect(stepAcceptedChange).toHaveBeenCalledTimes(1);
    expect(stepAcceptedChange).toHaveBeenCalledWith(3);
    stepAccepted.unmount();

    const stepCanceledChange = vi.fn();
    const stepCanceled = renderWithTheme(
      <form
        onReset={e => {
          e.preventDefault();
        }}
      >
        <NumberInput
          aria-label='Immediate step canceled'
          name='qty'
          defaultValue={2}
          onChange={stepCanceledChange}
        />
      </form>
    );
    const stepCanceledForm = stepCanceled.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const stepCanceledInput = stepCanceled.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const stepCanceledInc = stepCanceled.getByTestId('increment');

    fireEvent.change(stepCanceledInput, { target: { value: '9' } });
    await act(async () => {
      stepCanceledForm.reset();
      fireEvent.click(stepCanceledInc);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(stepCanceledInput.value).toBe('10');
    expect(new FormData(stepCanceledForm).get('qty')).toBe('10');
    expect(stepCanceledChange).toHaveBeenCalledTimes(1);
    expect(stepCanceledChange).toHaveBeenCalledWith(10);
  });

  it('defers controlled blur during undecided reset dispatch without stale writes, replay, or post-disposal callbacks', async () => {
    const onChangeSpy = vi.fn();

    function ControlledForm({
      resetToValue
    }: {
      resetToValue?: number | undefined;
    }) {
      const [val, setVal] = useState(9);
      return (
        <form
          onReset={() => {
            if (resetToValue !== undefined) {
              setVal(resetToValue);
            }
          }}
        >
          <NumberInput
            aria-label='Controlled dispatch'
            name='qty'
            value={val}
            onChange={next => {
              onChangeSpy(next);
              setVal(next);
            }}
          />
          <button type='button' data-testid='outside'>
            Outside
          </button>
        </form>
      );
    }

    // 1. Accepted reset (parent keeps 9), focus moved outside during dispatch from input -> silent, preserves 9
    const accepted = renderWithTheme(<ControlledForm />);
    const acceptedForm = accepted.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const acceptedInput = accepted.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const acceptedOutside = accepted.getByTestId('outside');

    const moveFocusOnAccepted = () => {
      acceptedOutside.focus();
    };
    acceptedForm.addEventListener('reset', moveFocusOnAccepted);
    acceptedInput.focus();
    await act(async () => {
      acceptedForm.reset();
      expect(onChangeSpy).not.toHaveBeenCalled();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(acceptedInput.value).toBe('9');
    expect(new FormData(acceptedForm).get('qty')).toBe('9');
    expect(onChangeSpy).not.toHaveBeenCalled();
    acceptedForm.removeEventListener('reset', moveFocusOnAccepted);
    accepted.unmount();

    // 2. Accepted reset where parent resets value to 5, focus moved outside from spinner during dispatch ->
    // no stale 9, and revisiting spinner + leaving without edit must not spuriously emit 5,
    // while a normal input -> spinner -> outside exit still emits 5 once
    onChangeSpy.mockClear();
    const parentReset = renderWithTheme(<ControlledForm resetToValue={5} />);
    const parentResetForm = parentReset.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const parentResetInput = parentReset.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const parentResetInc = parentReset.getByTestId('increment');
    const parentResetOutside = parentReset.getByTestId('outside');

    const moveFocusParentReset = () => {
      parentResetOutside.focus();
    };
    parentResetForm.addEventListener('reset', moveFocusParentReset);
    parentResetInput.focus();
    parentResetInc.focus();
    await act(async () => {
      parentResetForm.reset();
      expect(onChangeSpy).not.toHaveBeenCalled();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(parentResetInput.value).toBe('5');
    expect(new FormData(parentResetForm).get('qty')).toBe('5');
    expect(onChangeSpy).not.toHaveBeenCalled();

    // Revisiting spinner and leaving without editing must not replay onChange(5)
    parentResetInc.focus();
    parentResetOutside.focus();
    expect(onChangeSpy).not.toHaveBeenCalled();

    // Ordinary input -> spinner -> outside exit without reset keeps normal behavior
    parentResetInput.focus();
    parentResetInc.focus();
    act(() => {
      parentResetOutside.focus();
    });
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith(5);

    parentResetForm.removeEventListener('reset', moveFocusParentReset);
    parentReset.unmount();

    // 3. Late-canceled reset from spinner -> silent during dispatch, emits 9 once after dispatch, no replay on revisit
    onChangeSpy.mockClear();
    const lateCancel = renderWithTheme(<ControlledForm />);
    const lateCancelForm = lateCancel.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const lateCancelInput = lateCancel.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const lateCancelInc = lateCancel.getByTestId('increment');
    const lateCancelOutside = lateCancel.getByTestId('outside');

    const moveFocusLateCancel = () => {
      lateCancelOutside.focus();
    };
    const cancelLater = (event: Event) => {
      event.preventDefault();
    };
    lateCancelForm.addEventListener('reset', moveFocusLateCancel);
    lateCancelForm.addEventListener('reset', cancelLater);
    lateCancelInput.focus();
    lateCancelInc.focus();
    await act(async () => {
      lateCancelForm.reset();
      expect(onChangeSpy).not.toHaveBeenCalled();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(lateCancelInput.value).toBe('9');
    expect(new FormData(lateCancelForm).get('qty')).toBe('9');
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith(9);

    // Revisiting spinner and leaving without editing must not replay
    lateCancelInc.focus();
    lateCancelOutside.focus();
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    lateCancelForm.removeEventListener('reset', moveFocusLateCancel);
    lateCancelForm.removeEventListener('reset', cancelLater);
    lateCancel.unmount();

    // 4. Unmount before deferred canceled reset timer fires -> no post-disposal callback
    onChangeSpy.mockClear();
    const disposed = renderWithTheme(<ControlledForm />);
    const disposedForm = disposed.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const disposedInput = disposed.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const disposedOutside = disposed.getByTestId('outside');

    disposedForm.addEventListener('reset', () => {
      disposedOutside.focus();
    });
    disposedForm.addEventListener('reset', event => {
      event.preventDefault();
    });
    disposedInput.focus();
    await act(async () => {
      disposedForm.reset();
      disposed.unmount();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(onChangeSpy).not.toHaveBeenCalled();

    // 5. Controlled immediate Increment after accepted form.reset() steps authoritative parent 9 -> 10
    onChangeSpy.mockClear();
    const immStep = renderWithTheme(<ControlledForm />);
    const immStepForm = immStep.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const immStepInput = immStep.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const immStepInc = immStep.getByTestId('increment');

    await act(async () => {
      immStepForm.reset();
      fireEvent.click(immStepInc);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(immStepInput.value).toBe('10');
    expect(new FormData(immStepForm).get('qty')).toBe('10');
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith(10);
    immStep.unmount();

    // 6. Focus stays on Increment throughout a controlled reset whose parent 9 -> 5 update
    // commits BEFORE the reset timer: leaving the spinner must NOT emit onChange(5),
    // while canceled reset and ordinary parent updates without reset still notify on exit
    onChangeSpy.mockClear();
    const stayAccepted = renderWithTheme(<ControlledForm resetToValue={5} />);
    const stayAcceptedForm = stayAccepted.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const stayAcceptedInput = stayAccepted.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const stayAcceptedInc = stayAccepted.getByTestId('increment');
    const stayAcceptedOutside = stayAccepted.getByTestId('outside');

    stayAcceptedInput.focus();
    stayAcceptedInc.focus();
    act(() => {
      stayAcceptedForm.reset();
    });
    expect(stayAcceptedInput.value).toBe('5');
    stayAcceptedOutside.focus();
    await act(async () => {
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(stayAcceptedInput.value).toBe('5');
    expect(new FormData(stayAcceptedForm).get('qty')).toBe('5');
    expect(onChangeSpy).not.toHaveBeenCalled();
    stayAccepted.unmount();

    // Canceled reset with focus staying on Increment still notifies once on exit
    onChangeSpy.mockClear();
    const stayCanceled = renderWithTheme(<ControlledForm />);
    const stayCanceledForm = stayCanceled.container.querySelector(
      'form'
    ) as HTMLFormElement;
    const stayCanceledInput = stayCanceled.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const stayCanceledInc = stayCanceled.getByTestId('increment');
    const stayCanceledOutside = stayCanceled.getByTestId('outside');
    const preventStayCancel = (event: Event) => {
      event.preventDefault();
    };
    stayCanceledForm.addEventListener('reset', preventStayCancel);
    stayCanceledInput.focus();
    stayCanceledInc.focus();
    act(() => {
      stayCanceledForm.reset();
    });
    act(() => {
      stayCanceledOutside.focus();
    });
    await act(async () => {
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
    });
    expect(stayCanceledInput.value).toBe('9');
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith(9);
    stayCanceledForm.removeEventListener('reset', preventStayCancel);
    stayCanceled.unmount();

    // Ordinary parent update 9 -> 5 (no reset) while focus stays on Increment still notifies 5 on exit
    onChangeSpy.mockClear();
    function OrdinaryParentUpdate() {
      const [val, setVal] = useState(9);
      return (
        <div>
          <NumberInput
            aria-label='Ordinary parent update'
            value={val}
            onChange={next => {
              onChangeSpy(next);
              setVal(next);
            }}
          />
          <button
            type='button'
            data-testid='set-five'
            onClick={() => setVal(5)}
          >
            Set 5
          </button>
          <button type='button' data-testid='outside-ordinary'>
            Outside
          </button>
        </div>
      );
    }
    const ordinary = renderWithTheme(<OrdinaryParentUpdate />);
    const ordinaryInput = ordinary.container.querySelector(
      'input'
    ) as HTMLInputElement;
    const ordinaryInc = ordinary.getByTestId('increment');
    const ordinaryOutside = ordinary.getByTestId('outside-ordinary');
    ordinaryInput.focus();
    ordinaryInc.focus();
    fireEvent.click(ordinary.getByTestId('set-five'));
    act(() => {
      ordinaryOutside.focus();
    });
    expect(ordinaryInput.value).toBe('5');
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith(5);
  });

  it.each(['input', 'increment', 'decrement'])(
    'reports the new controlled value when focus leaves %s before the parent renders',
    origin => {
      for (const reset of [false, true]) {
        const changes: number[] = [];
        function Parent() {
          const [value, setValue] = useState(9);
          return (
            <form
              onReset={event => {
                event.preventDefault();
                setValue(5);
              }}
            >
              <NumberInput
                name='qty'
                value={value}
                onChange={next => {
                  changes.push(next);
                  setValue(next);
                }}
              />
              <output>{value}</output>
              <button type='button' onClick={() => setValue(5)}>
                Outside
              </button>
            </form>
          );
        }
        const view = render(<Parent />);
        const form = view.container.querySelector('form') as HTMLFormElement;
        const input = view.getByRole('spinbutton') as HTMLInputElement;
        const outside = view.getByText('Outside');
        input.focus();
        if (origin !== 'input') view.getByTestId(origin).focus();
        act(() => {
          if (reset) form.reset();
          else outside.click();
          expect(input.value).toBe('9');
          outside.focus();
          expect(changes).toEqual([]);
        });
        expect(changes).toEqual([5]);
        expect(view.getByRole('status')).toHaveTextContent('5');
        expect(input.value).toBe('5');
        expect(new FormData(form).get('qty')).toBe('5');
        act(() => {
          view.getByTestId('increment').focus();
          outside.focus();
        });
        expect(changes).toEqual([5]);
        view.unmount();
      }
    }
  );

  it('discards a pending controlled exit on a step, reset or unmount', () => {
    for (const action of ['step', 'reset', 'unmount']) {
      const changes: number[] = [];
      const view = render(
        <form>
          <NumberInput value={9} onChange={next => changes.push(next)} />
        </form>
      );
      const input = view.getByRole('spinbutton');
      input.focus();
      act(() => {
        input.blur();
        if (action === 'step') view.getByTestId('increment').click();
        else if (action === 'reset')
          (view.container.firstChild as HTMLFormElement).reset();
        else view.unmount();
      });
      expect(changes).toEqual(action === 'step' ? [10] : []);
      view.unmount();
    }
  });

  it('uses the reset value for the first FormData read and submission before the timer', () => {
    for (const controlled of [false, true]) {
      const onChange = vi.fn();
      const submitted: FormDataEntryValue[] = [];
      const view = render(
        <form
          onSubmit={event => {
            event.preventDefault();
            submitted.push(...new FormData(event.currentTarget).getAll('qty'));
          }}
        >
          <NumberInput
            name='qty'
            {...(controlled ? { value: 5 } : { defaultValue: 5 })}
            onChange={onChange}
          />
          <input name='sku' defaultValue='AB' />
          <input name='qty' defaultValue='3' />
        </form>
      );
      const form = view.container.firstChild as HTMLFormElement;
      const input = view.getByRole('spinbutton') as HTMLInputElement;
      if (controlled) input.defaultValue = '2';
      else fireEvent.change(input, { target: { value: '9' } });

      form.reset();
      const formData = new FormData(form);
      // jsdom does not dispatch the browser's formdata event.
      form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
      expect(Array.from(formData)).toEqual([
        ['qty', '5'],
        ['sku', 'AB'],
        ['qty', '3']
      ]);
      form.reset();
      form.requestSubmit();
      expect(submitted).toEqual(['5', '3']);
      expect(onChange).not.toHaveBeenCalled();
      view.unmount();
    }
  });

  it.each([false, true])(
    'keeps an accepted reset when the next reset is canceled before the timer, controlled=%s',
    controlled => {
      const onChange = vi.fn();
      const view = render(
        <form>
          <NumberInput
            name='qty'
            {...(controlled ? { value: 5 } : { defaultValue: 5 })}
            onChange={onChange}
          />
        </form>
      );
      const form = view.container.firstChild as HTMLFormElement;
      const input = view.getByRole('spinbutton') as HTMLInputElement;
      if (controlled) input.defaultValue = '2';
      else fireEvent.click(view.getByTestId('increment'));
      onChange.mockClear();

      act(() => {
        form.reset();
        form.addEventListener('reset', event => event.preventDefault(), {
          once: true
        });
        form.reset();
        const formData = new FormData(form);
        form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
        expect(formData.get('qty')).toBe('5');
      });
      expect(input).toHaveValue(5);
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('accepts controlled edits and clears after reset without repeating them on blur', () => {
    const changes: number[] = [];
    function Parent() {
      const [value, setValue] = useState(9);
      return (
        <form>
          <NumberInput
            name='qty'
            value={value}
            onChange={next => {
              changes.push(next);
              setValue(next);
            }}
          />
        </form>
      );
    }
    const view = render(<Parent />);
    const form = view.container.firstChild as HTMLFormElement;
    const input = view.getByRole('spinbutton') as HTMLInputElement;

    input.focus();
    form.reset();
    fireEvent.input(input, { target: { value: '7' } });
    expect(input.value).toBe('7');
    expect(new FormData(form).get('qty')).toBe('7');
    act(() => input.blur());
    expect(changes).toEqual([7]);

    input.focus();
    fireEvent.input(input, { target: { value: '' } });
    expect(new FormData(form).get('qty')).toBe('');
    view.getByTestId('increment').focus();
    act(() => view.getByTestId('increment').blur());
    expect(changes).toEqual([7, Number.NaN]);
  });

  it('keeps an incomplete controlled number distinct from an intentional clear', () => {
    const changes: number[] = [];
    function Parent() {
      const [value, setValue] = useState(5);
      return (
        <NumberInput
          value={value}
          onChange={next => {
            changes.push(next);
            setValue(next);
          }}
        />
      );
    }
    const view = render(<Parent />);
    const input = view.getByRole('spinbutton') as HTMLInputElement;
    const badInput = vi.spyOn(input.validity, 'badInput', 'get');
    input.focus();
    badInput.mockReturnValue(true);
    fireEvent.input(input, { target: { value: '' } });
    expect(changes).toEqual([]);
    badInput.mockReturnValue(false);
    fireEvent.input(input, { target: { value: '-3' } });
    expect(input.value).toBe('-3');
    expect(changes).toEqual([-3]);

    badInput.mockReturnValue(true);
    fireEvent.input(input, { target: { value: '' } });
    badInput.mockReturnValue(false);
    fireEvent.input(input, { target: { value: '' } });
    act(() => input.blur());
    expect(input.value).toBe('');
    expect(changes).toEqual([-3, Number.NaN]);
    badInput.mockRestore();
  });

  it('discards an incomplete draft when a parent replaces the value', () => {
    const onChange = vi.fn();
    const view = render(<NumberInput value={3} onChange={onChange} />);
    const input = view.getByRole('spinbutton') as HTMLInputElement;
    const badInput = vi.spyOn(input.validity, 'badInput', 'get');
    badInput.mockReturnValue(true);
    fireEvent.input(input, { target: { value: '' } });
    badInput.mockRestore();
    view.rerender(<NumberInput value={5} onChange={onChange} />);
    expect(input.value).toBe('5');
    view.rerender(<NumberInput value={3} onChange={onChange} />);
    expect(input.value).toBe('3');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('supports ArrowUp and ArrowDown keyboard stepping in controlled mode', () => {
    const handleChange = vi.fn();
    const { container } = renderWithTheme(
      <NumberInput
        aria-label='Even count'
        value={4}
        min={0}
        max={5}
        step={2}
        onChange={handleChange}
      />
    );
    const input = container.querySelector('input') as HTMLInputElement;

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(handleChange).toHaveBeenCalledWith(4);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(handleChange).toHaveBeenCalledWith(2);
  });

  it('should reach max value', () => {
    const { getByTestId, container } = renderWithTheme(
      <NumberInput defaultValue={90} min={0} max={100} step={10} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const incrementButton = getByTestId('increment');
    fireEvent.click(incrementButton);

    expect(input.value).toBe('100');
  });

  it('should reach min value', () => {
    const { getByTestId, container } = renderWithTheme(
      <NumberInput defaultValue={10} min={0} max={100} step={10} />
    );
    const input = container.querySelector('input') as HTMLInputElement;
    const decrementButton = getByTestId('decrement');
    fireEvent.click(decrementButton);

    expect(input.value).toBe('0');
  });

  describe('prop: step', () => {
    it('should be 1 by default', () => {
      const { getByTestId, container } = renderWithTheme(
        <NumberInput defaultValue={0} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      fireEvent.click(incrementButton);

      expect(input.value).toBe('1');
    });

    it('should change value by specified step', () => {
      const { getByTestId, container } = renderWithTheme(
        <NumberInput defaultValue={10} step={3} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const decrementButton = getByTestId('decrement');
      fireEvent.click(decrementButton);

      expect(input.value).toBe('7');
    });

    it('should handle decimal step', () => {
      const { getByTestId, container } = renderWithTheme(
        <NumberInput defaultValue={10} step={0.3} />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const decrementButton = getByTestId('decrement');
      fireEvent.click(decrementButton);

      expect(input.value).toBe('9.7');
    });
  });

  describe('prop: disabled', () => {
    it('should render disabled', () => {
      const { getByTestId, container } = renderWithTheme(
        <NumberInput defaultValue={10} disabled />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      const decrementButton = getByTestId('decrement');

      expect(input).toHaveAttribute('disabled');
      expect(incrementButton).toHaveAttribute('disabled');
      expect(decrementButton).toHaveAttribute('disabled');
    });

    it('should not react to button clicks', () => {
      const { getByTestId, container } = renderWithTheme(
        <NumberInput defaultValue={10} disabled />
      );
      const input = container.querySelector('input') as HTMLInputElement;
      const incrementButton = getByTestId('increment');
      const decrementButton = getByTestId('decrement');

      incrementButton.click();
      expect(input.value).toBe('10');

      decrementButton.click();
      expect(input.value).toBe('10');
    });
  });

  describe('prop: readOnly', () => {
    it('disables spin buttons while keeping input readOnly', () => {
      const { getByTestId, container } = render(
        <NumberInput defaultValue={10} readOnly />
      );
      const wrapper = container.firstElementChild as HTMLElement;
      const input = container.querySelector('input') as HTMLInputElement;

      expect(wrapper).toHaveAttribute('data-readonly', '');
      expect(input).toHaveAttribute('readonly');
      expect(input).not.toBeDisabled();
      expect(getByTestId('increment')).toBeDisabled();
      expect(getByTestId('decrement')).toBeDisabled();
    });
  });

  describe('prop: width', () => {
    it('should render component of specified width', () => {
      const { container } = renderWithTheme(
        <NumberInput defaultValue={10} disabled width={93} />
      );
      expect(
        getComputedStyle(container.firstElementChild as HTMLInputElement).width
      ).toBe('93px');
    });

    it('should handle %', () => {
      const { container } = renderWithTheme(
        <NumberInput defaultValue={10} disabled width='93%' />
      );
      expect(
        getComputedStyle(container.firstElementChild as HTMLInputElement).width
      ).toBe('93%');
    });
  });

  describe('standalone React 19 and static CSS', () => {
    it('renders without ThemeProvider and forwards object and callback refs', () => {
      const objectRef = createRef<HTMLInputElement>();
      let callbackNode: HTMLInputElement | null = null;

      const { container, rerender } = render(
        <NumberInput
          className='custom-number-input'
          defaultValue={5}
          ref={objectRef}
          style={{ marginTop: 4 }}
          width={140}
        />
      );

      const root = container.firstElementChild as HTMLElement;
      const input = container.querySelector('input') as HTMLInputElement;
      expect(root).toHaveClass(NUMBER_INPUT_CLASS_NAME, 'custom-number-input');
      expect(root).toHaveAttribute('data-variant', 'default');
      expect(root.style.marginTop).toBe('4px');
      expect(root.style.width).toBe('140px');
      expect(objectRef.current).toBe(input);

      rerender(
        <NumberInput
          as='section'
          className={`${NUMBER_INPUT_CLASS_NAME} extra`}
          defaultValue={5}
          ref={node => {
            callbackNode = node;
          }}
          variant='flat'
        />
      );

      const sectionRoot = container.firstElementChild as HTMLElement;
      expect(sectionRoot.tagName).toBe('SECTION');
      expect(sectionRoot.className).toBe(`${NUMBER_INPUT_CLASS_NAME} extra`);
      expect(sectionRoot).toHaveAttribute('data-variant', 'flat');
      expect(callbackNode).toBe(container.querySelector('input'));
    });

    it('emits zero style tags during standalone SSR', () => {
      const html = renderToStaticMarkup(
        <NumberInput defaultValue={3} width={130} />
      );
      expect(html).toContain(NUMBER_INPUT_CLASS_NAME);
      expect(html).toContain('value="3"');
      expect(html).not.toContain('<style');
    });

    it('styles plain HTML markup with NumberInput.css and theme CSS variables', () => {
      const cleanup = injectStyle(
        `${themeToCss(themes.original)}\n${numberInputCss}`
      );
      try {
        const { container } = render(
          <div>
            <div
              className='kit95-number-input'
              data-testid='plain-default'
              style={{ width: '130px' }}
            >
              <div className='kit95-number-input__field'>
                <input
                  className='kit95-number-input__input'
                  type='number'
                  defaultValue='3'
                />
              </div>
              <div className='kit95-number-input__buttons'>
                <button
                  className='kit95-number-input__button'
                  type='button'
                  aria-label='Increment'
                >
                  <span className='kit95-number-input__icon kit95-number-input__icon--up' />
                </button>
                <button
                  className='kit95-number-input__button'
                  type='button'
                  aria-label='Decrement'
                >
                  <span className='kit95-number-input__icon kit95-number-input__icon--down' />
                </button>
              </div>
            </div>
            <div
              className='kit95-number-input'
              data-testid='plain-flat'
              data-variant='flat'
            >
              <div className='kit95-number-input__field'>
                <input
                  className='kit95-number-input__input'
                  type='number'
                  defaultValue='1.5'
                  disabled
                />
              </div>
              <div className='kit95-number-input__buttons'>
                <button
                  className='kit95-number-input__button'
                  type='button'
                  aria-label='Increment'
                  disabled
                >
                  <span className='kit95-number-input__icon kit95-number-input__icon--up' />
                </button>
              </div>
            </div>
          </div>
        );

        const defaultWrap = container.querySelector(
          '[data-testid="plain-default"]'
        ) as HTMLElement;
        const defaultField = defaultWrap.querySelector(
          '.kit95-number-input__field'
        ) as HTMLElement;
        const defaultBtn = defaultWrap.querySelector(
          '.kit95-number-input__button'
        ) as HTMLElement;
        expect(getComputedStyle(defaultWrap).display).toBe('inline-flex');
        expect(getComputedStyle(defaultField).minHeight).toBe('36px');
        expect(getComputedStyle(defaultBtn).width).toBe('30px');
        expect(getComputedStyle(defaultBtn).height).toBe('50%');

        const flatWrap = container.querySelector(
          '[data-testid="plain-flat"]'
        ) as HTMLElement;
        const flatBtn = flatWrap.querySelector(
          '.kit95-number-input__button'
        ) as HTMLElement;
        expect(getComputedStyle(flatBtn).height).toBe('calc(50% - 1px)');
      } finally {
        cleanup();
      }
    });
  });

  describe('root compatibility (NumberInputCompat)', () => {
    it('supports styled(NumberInput) overrides and ThemeProvider tokens', () => {
      const CustomNumberInput = styled(RootNumberInput)`
        margin-top: 12px;
      `;
      const { container } = render(
        <ThemeProvider theme={themes.tokyoDark}>
          <CustomNumberInput defaultValue={42} width={120} />
        </ThemeProvider>
      );

      const root = container.querySelector(
        `.${NUMBER_INPUT_CLASS_NAME}`
      ) as HTMLElement;
      expect(root).toBeTruthy();
      expect(getComputedStyle(root).marginTop).toBe('12px');
      expect(
        getComputedStyle(root).getPropertyValue('--kit95-canvas').trim()
      ).toBe(themes.tokyoDark.canvas);
      expect(
        getComputedStyle(root).getPropertyValue('--kit95-material').trim()
      ).toBe(themes.tokyoDark.material);
    });

    it('skips self-referential cssVarTheme vars while preserving shared-prefix and cross-token refs', () => {
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToString(
          sheet.collectStyles(
            <ThemeProvider
              theme={{
                ...cssVarTheme,
                borderDark: 'var(--kit95-border-darkest)',
                canvas: 'var(--kit95-canvas, #ffffff)',
                canvasText: 'var(--kit95-material-text, #00ff00)',
                flatDark: '#ff00ff'
              }}
            >
              <RootNumberInput defaultValue={7} />
            </ThemeProvider>
          )
        );
        const styleTags = sheet.getStyleTags();
        expect(html).not.toContain('<style');
        expect(styleTags).toContain('.kit95-number-input__field');
        expect(styleTags).not.toContain(
          '--kit95-material:var(--kit95-material)'
        );
        expect(styleTags).not.toContain('--kit95-canvas:var(--kit95-canvas');
        expect(styleTags).toContain(
          '--kit95-border-dark:var(--kit95-border-darkest);'
        );
        expect(styleTags).toContain(
          '--kit95-canvas-text:var(--kit95-material-text,#00ff00);'
        );
        expect(styleTags).toContain('--kit95-flat-dark:#ff00ff;');
      } finally {
        sheet.seal();
      }
    });

    it('emits deduplicated base CSS once across multiple ThemeProvider themes during ServerStyleSheet SSR', () => {
      const sheet = new ServerStyleSheet();
      try {
        const html = renderToString(
          sheet.collectStyles(
            <div>
              <ThemeProvider theme={themes.original}>
                <RootNumberInput defaultValue={1} width={130} />
              </ThemeProvider>
              <ThemeProvider theme={themes.tokyoDark}>
                <RootNumberInput defaultValue={2} width={130} />
              </ThemeProvider>
              <ThemeProvider theme={themes.highContrast}>
                <RootNumberInput defaultValue={1995} width={130} />
              </ThemeProvider>
            </div>
          )
        );
        const styleTags = sheet.getStyleTags();
        expect(html).toContain(NUMBER_INPUT_CLASS_NAME);
        expect(html).not.toContain('<style');
        expect(styleTags).toContain('.kit95-number-input__button');
        expect((styleTags.match(/min-height:\s*36px/g) ?? []).length).toBe(1);
        expect(styleTags).toContain(
          `--kit95-canvas:${themes.original.canvas};`
        );
        expect(styleTags).toContain(
          `--kit95-canvas:${themes.tokyoDark.canvas};`
        );
        expect(styleTags).toContain(
          `--kit95-canvas:${themes.highContrast.canvas};`
        );
        expect(styleTags).toContain(
          `--kit95-material:${themes.highContrast.material};`
        );
      } finally {
        sheet.seal();
      }
    });

    it('preserves styled(NumberInput) consumer overrides in ServerStyleSheet SSR before hydration', () => {
      const CustomNumberInput = styled(RootNumberInput)`
        display: flex;
        align-items: flex-start;
        margin-top: 12px;
      `;
      const sheet = new ServerStyleSheet();
      let styleEl: HTMLStyleElement | null = null;
      let host: HTMLDivElement | null = null;
      try {
        const html = renderToString(
          sheet.collectStyles(
            <ThemeProvider theme={themes.original}>
              <CustomNumberInput defaultValue={3} width={130} />
            </ThemeProvider>
          )
        );
        const styleTags = sheet.getStyleTags();
        expect(html).not.toContain('<style');
        expect(styleTags.indexOf('display:inline-flex')).toBeGreaterThan(-1);
        expect(styleTags.indexOf('display:flex')).toBeGreaterThan(
          styleTags.indexOf('display:inline-flex')
        );

        const cssContent = styleTags.replace(/<\/?style[^>]*>/g, '');
        styleEl = document.createElement('style');
        styleEl.textContent = cssContent;
        document.head.appendChild(styleEl);

        host = document.createElement('div');
        host.innerHTML = html;
        document.body.appendChild(host);

        const root = host.querySelector(
          `.${NUMBER_INPUT_CLASS_NAME}`
        ) as HTMLElement;
        expect(root).toBeTruthy();
        const computed = getComputedStyle(root);
        expect(computed.display).toBe('flex');
        expect(computed.alignItems).toBe('flex-start');
        expect(computed.marginTop).toBe('12px');
      } finally {
        styleEl?.remove();
        host?.remove();
        sheet.seal();
      }
    });

    it('preserves input and spin buttons when rendering root NumberInput with a custom as root', () => {
      const { container, getByRole, getByTestId } = render(
        <ThemeProvider theme={themes.original}>
          <RootNumberInput as='section' defaultValue={3} step={1.5} />
        </ThemeProvider>
      );

      const root = container.querySelector(
        `.${NUMBER_INPUT_CLASS_NAME}`
      ) as HTMLElement;
      expect(root).toBeTruthy();
      expect(root.tagName).toBe('SECTION');
      const input = getByRole('spinbutton') as HTMLInputElement;
      expect(input.value).toBe('3');
      fireEvent.click(getByTestId('increment'));
      expect(input.value).toBe('4.5');
      fireEvent.click(getByTestId('decrement'));
      expect(input.value).toBe('3');
    });

    it('exposes accessible names on step buttons, forwards input naming props, and passes min/max/step to the input', () => {
      for (const [label, Component] of [
        ['standalone', NumberInput],
        ['root', RootNumberInput]
      ] as const) {
        const { container, getAllByRole, getByLabelText, getByRole, unmount } =
          render(
            <ThemeProvider theme={themes.original}>
              <div>
                <label htmlFor={`qty-${label}`}>Quantity</label>
                <Component
                  aria-describedby={`qty-help-${label}`}
                  defaultValue={3}
                  id={`qty-${label}`}
                  min={0}
                  max={6}
                  step={1.5}
                />
                <span id={`qty-help-${label}`}>Units</span>
                <Component aria-label='Year' defaultValue={1995} />
              </div>
            </ThemeProvider>
          );

        const labelledInput = getByLabelText('Quantity') as HTMLInputElement;
        expect(labelledInput.tagName).toBe('INPUT');
        expect(labelledInput.getAttribute('aria-describedby')).toBe(
          `qty-help-${label}`
        );
        expect(labelledInput.getAttribute('min')).toBe('0');
        expect(labelledInput.getAttribute('max')).toBe('6');
        expect(labelledInput.getAttribute('step')).toBe('1.5');
        const firstRoot = container.querySelector(
          `.${NUMBER_INPUT_CLASS_NAME}`
        ) as HTMLElement;
        expect(firstRoot.getAttribute('id')).toBeNull();
        expect(firstRoot.getAttribute('aria-describedby')).toBeNull();

        const ariaLabelledInput = getByRole('spinbutton', {
          name: 'Year'
        }) as HTMLInputElement;
        expect(ariaLabelledInput.value).toBe('1995');

        const incrementButtons = getAllByRole('button', { name: 'Increment' });
        const decrementButtons = getAllByRole('button', { name: 'Decrement' });
        expect(incrementButtons).toHaveLength(2);
        expect(decrementButtons).toHaveLength(2);

        const [incrementButton] = incrementButtons;
        const [decrementButton] = decrementButtons;
        if (!incrementButton || !decrementButton) {
          throw new Error('Expected Increment and Decrement buttons');
        }

        fireEvent.click(incrementButton);
        expect(labelledInput.value).toBe('4.5');
        fireEvent.click(incrementButton);
        expect(labelledInput.value).toBe('6');
        fireEvent.click(incrementButton);
        expect(labelledInput.value).toBe('6');
        fireEvent.click(decrementButton);
        expect(labelledInput.value).toBe('4.5');

        labelledInput.stepUp();
        expect(labelledInput.value).toBe('6');
        labelledInput.stepUp();
        expect(labelledInput.value).toBe('6');
        labelledInput.stepDown();
        expect(labelledInput.value).toBe('4.5');
        unmount();
      }
    });

    it('follows native stepping rules for off-grid max, small fractional steps, and controlled values', () => {
      const offGridChange = vi.fn();
      const { getByRole, unmount } = render(
        <NumberInput
          aria-label='Even count'
          min={0}
          max={5}
          step={2}
          defaultValue={4}
          onChange={offGridChange}
        />
      );

      const offGridInput = getByRole('spinbutton', {
        name: 'Even count'
      }) as HTMLInputElement;
      const offGridIncrement = getByRole('button', { name: 'Increment' });
      const offGridDecrement = getByRole('button', { name: 'Decrement' });

      fireEvent.click(offGridIncrement);
      expect(offGridInput.value).toBe('4');
      expect(offGridInput.validity.valid).toBe(true);
      expect(offGridInput.validity.stepMismatch).toBe(false);
      expect(offGridChange).toHaveBeenLastCalledWith(4);

      fireEvent.click(offGridDecrement);
      expect(offGridInput.value).toBe('2');
      expect(offGridInput.validity.valid).toBe(true);
      expect(offGridChange).toHaveBeenLastCalledWith(2);
      unmount();

      const smallStepChange = vi.fn();
      const smallStep = render(
        <NumberInput
          aria-label='Precision'
          step={0.001}
          defaultValue={0}
          onChange={smallStepChange}
        />
      );
      const smallInput = smallStep.getByRole('spinbutton', {
        name: 'Precision'
      }) as HTMLInputElement;
      fireEvent.click(smallStep.getByRole('button', { name: 'Increment' }));
      expect(smallInput.value).toBe('0.001');
      expect(smallInput.validity.valid).toBe(true);
      expect(smallStepChange).toHaveBeenLastCalledWith(0.001);

      fireEvent.click(smallStep.getByRole('button', { name: 'Increment' }));
      expect(smallInput.value).toBe('0.002');
      expect(smallInput.validity.valid).toBe(true);
      expect(smallStepChange).toHaveBeenLastCalledWith(0.002);

      fireEvent.click(smallStep.getByRole('button', { name: 'Decrement' }));
      expect(smallInput.value).toBe('0.001');
      expect(smallInput.validity.valid).toBe(true);
      expect(smallStepChange).toHaveBeenLastCalledWith(0.001);
      smallStep.unmount();

      const controlledChange = vi.fn();
      const controlled = render(
        <NumberInput
          aria-label='Controlled'
          min={0}
          max={5}
          step={2}
          value={2}
          onChange={controlledChange}
        />
      );
      const controlledInput = controlled.getByRole('spinbutton', {
        name: 'Controlled'
      }) as HTMLInputElement;
      fireEvent.click(controlled.getByRole('button', { name: 'Increment' }));
      expect(controlledChange).toHaveBeenCalledWith(4);
      expect(controlledInput.value).toBe('2');
      expect(controlledInput.validity.valid).toBe(true);
      controlled.unmount();
    });

    it('preserves React 19 callback ref cleanups on ref swap, as change, and unmount without rerender churn', () => {
      for (const Component of [NumberInput, RootNumberInput]) {
        const cleanupA = vi.fn();
        const cleanupB = vi.fn();
        const refA = vi.fn((node: HTMLInputElement | null) => {
          expect(node).toBeInstanceOf(HTMLInputElement);
          return cleanupA;
        });
        const refB = vi.fn((node: HTMLInputElement | null) => {
          expect(node).toBeInstanceOf(HTMLInputElement);
          return cleanupB;
        });

        const renderWithTheme = (
          inputRef: React.Ref<HTMLInputElement> | undefined,
          asProp: 'div' | 'section' = 'div',
          width = 120
        ) => (
          <ThemeProvider theme={themes.original}>
            <Component
              as={asProp}
              defaultValue={1}
              ref={inputRef}
              width={width}
            />
          </ThemeProvider>
        );

        const { rerender, unmount } = render(renderWithTheme(refA, 'div', 120));
        expect(refA).toHaveBeenCalledTimes(1);
        expect(cleanupA).not.toHaveBeenCalled();

        // Ordinary rerender must not churn the ref
        rerender(renderWithTheme(refA, 'div', 140));
        expect(refA).toHaveBeenCalledTimes(1);
        expect(cleanupA).not.toHaveBeenCalled();

        // Swapping callback refs runs the previous cleanup once
        rerender(renderWithTheme(refB, 'div', 140));
        expect(cleanupA).toHaveBeenCalledTimes(1);
        expect(refA).toHaveBeenCalledTimes(1);
        expect(refB).toHaveBeenCalledTimes(1);
        expect(cleanupB).not.toHaveBeenCalled();

        // Changing `as` from div to section cleans up the old input and attaches the new connected input
        const firstSectionInput = refB.mock.calls[0]?.[0];
        rerender(renderWithTheme(refB, 'section', 140));
        expect(cleanupB).toHaveBeenCalledTimes(1);
        expect(refB).toHaveBeenCalledTimes(2);
        const secondSectionInput = refB.mock.calls[1]?.[0];
        expect(firstSectionInput?.isConnected).toBe(false);
        expect(secondSectionInput).toBeInstanceOf(HTMLInputElement);
        expect(secondSectionInput?.isConnected).toBe(true);
        expect(secondSectionInput).not.toBe(firstSectionInput);

        unmount();
        expect(cleanupB).toHaveBeenCalledTimes(2);
        expect(refB).toHaveBeenCalledTimes(2);

        // Object ref updates to the new connected input on `as` change and clears on unmount
        const objectRef = createRef<HTMLInputElement>();
        const objectView = render(renderWithTheme(objectRef, 'div', 120));
        const initialInput = objectRef.current;
        expect(initialInput).toBeInstanceOf(HTMLInputElement);
        expect(initialInput?.isConnected).toBe(true);

        objectView.rerender(renderWithTheme(objectRef, 'div', 150));
        expect(objectRef.current).toBe(initialInput);

        objectView.rerender(renderWithTheme(objectRef, 'section', 150));
        expect(initialInput?.isConnected).toBe(false);
        expect(objectRef.current).toBeInstanceOf(HTMLInputElement);
        expect(objectRef.current?.isConnected).toBe(true);
        expect(objectRef.current).not.toBe(initialInput);

        // Swapping to legacy callback ref calls it with input, then null on unmount
        const legacyCalls: Array<HTMLInputElement | null> = [];
        const legacyRef = (node: HTMLInputElement | null) => {
          legacyCalls.push(node);
        };
        objectView.rerender(renderWithTheme(legacyRef, 'section', 150));
        expect(objectRef.current).toBeNull();
        expect(legacyCalls).toHaveLength(1);
        expect(legacyCalls[0]).toBeInstanceOf(HTMLInputElement);

        objectView.unmount();
        expect(legacyCalls).toHaveLength(2);
        expect(legacyCalls[1]).toBeNull();
      }
    });

    it('keeps legacy NumberField alias pointing to root NumberInput', () => {
      expect(NumberField).toBe(RootNumberInput);
    });
  });
});
