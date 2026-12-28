import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type Ref
} from 'react';

import { Button } from '../Button/Button';
import {
  getField,
  isSuggestionKey,
  scrollToActive,
  TOKEN_FIELD_CLASS_NAME,
  type FieldState,
  type TokenFieldOptions
} from './core';

export { TOKEN_FIELD_CLASS_NAME } from './core';
export type { PersonRef, TokenFieldOptions } from './core';

export type TokenFieldProps = TokenFieldOptions & {
  className?: string;
  style?: CSSProperties;
  inputRef?: Ref<HTMLInputElement>;
};

export function TokenField({
  className,
  style,
  inputRef,
  ...options
}: TokenFieldProps) {
  const root = useRef<HTMLDivElement>(null);
  const readRoot = () => root.current;
  const focused = useRef<{ button: HTMLElement; index: number } | null>(null);
  const composing = useRef(false);
  const [state, setState] = useState<FieldState>({ open: false });
  const field = getField(options, state, setState, useId());
  if (state.active && !field.activeId) setState({ open: state.open });

  useLayoutEffect(() => {
    if (field.activeId) scrollToActive(root.current);
  }, [field.activeId]);

  // A directory refresh can remove a focused token or Retry button.
  useLayoutEffect(() => {
    const saved = focused.current;
    const node = root.current;
    if (!saved || !node) return;
    if (saved.button.isConnected) {
      saved.index = Array.from(
        node.querySelectorAll<HTMLElement>('li button')
      ).indexOf(saved.button);
      return;
    }
    focused.current = null;
    if (node.ownerDocument.activeElement !== node.ownerDocument.body) return;
    const buttons = node.querySelectorAll<HTMLButtonElement>('li button');
    const target = buttons[Math.min(saved.index, buttons.length - 1)];
    if (target) target.focus();
    else field.focusInput(readRoot);
  });

  return (
    <div
      ref={root}
      onFocusCapture={event => {
        const button = event.target;
        const buttons =
          event.currentTarget.querySelectorAll<HTMLElement>('li button');
        focused.current = button.matches('button')
          ? { button, index: Array.from(buttons).indexOf(button) }
          : null;
      }}
      onBlurCapture={event => {
        if (event.relatedTarget) focused.current = null;
      }}
      className={[TOKEN_FIELD_CLASS_NAME, className].filter(Boolean).join(' ')}
      style={style}
    >
      <div className='kit95-token-field__labels'>
        <label htmlFor={field.inputId}>{field.searchLabel}</label>
        <span>{field.count}</span>
      </div>
      <div
        className='kit95-token-field__well'
        role='presentation'
        onMouseDown={event => {
          if (event.target === event.currentTarget) {
            event.preventDefault();
            field.focusInput(readRoot);
          }
        }}
      >
        {field.tokens.length > 0 && (
          <ul aria-label={field.committedLabel}>
            {field.tokens.map(({ id, label, reason }, index) => (
              <li key={id}>
                <span className='kit95-token-field__plate'>
                  <bdi>{label}</bdi>
                  <button
                    type='button'
                    aria-label={`Remove ${label}`}
                    onClick={() => field.remove(index, readRoot)}
                  >
                    <span aria-hidden='true'>×</span>
                  </button>
                </span>
                {reason && <span role='note'>{reason}</span>}
                {options.name && (
                  <input type='hidden' name={options.name} value={id} />
                )}
              </li>
            ))}
          </ul>
        )}
        <input
          ref={inputRef}
          id={field.inputId}
          type='text'
          role='combobox'
          aria-autocomplete='list'
          aria-expanded={field.visible}
          aria-controls={field.visible ? field.listId : undefined}
          aria-activedescendant={field.activeId}
          aria-busy={options.busy || undefined}
          autoComplete='off'
          spellCheck={false}
          value={options.query}
          placeholder={field.placeholder}
          onFocus={field.open}
          onBlur={field.close}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          onChange={event => field.change(event.target.value, readRoot)}
          onKeyDown={event => field.keyDown(event, composing.current, readRoot)}
        />
      </div>
      {field.feedback && (
        <div
          className='kit95-token-field__feedback'
          data-error={options.error ? '' : undefined}
        >
          <span>{field.feedback}</span>
          {options.error && options.onRetry && (
            <Button size='sm' onClick={() => field.retry(readRoot)}>
              Retry
            </Button>
          )}
        </div>
      )}
      {field.visible && (
        <div
          id={field.listId}
          role='listbox'
          aria-label='Directory suggestions'
          className='kit95-token-field__listbox'
        >
          {field.results.map(({ person, id, selected, disabled }, index) => (
            <div
              key={person.id}
              id={id}
              role='option'
              aria-selected={selected}
              aria-disabled={disabled || undefined}
              onMouseDown={event => event.preventDefault()}
              tabIndex={-1}
              onKeyDown={event => {
                if (isSuggestionKey(event, composing.current)) {
                  event.preventDefault();
                  field.commit(index, readRoot);
                }
              }}
              onClick={() => field.commit(index, readRoot)}
            >
              <span aria-hidden='true'>{selected ? '▸' : ''}</span>
              <bdi>{person.name}</bdi>
              <bdi>{person.email}</bdi>
              <bdi>{person.team}</bdi>
              {disabled && <span>Already added</span>}
            </div>
          ))}
        </div>
      )}
      <span role='status' aria-atomic='true'>
        {field.status}
      </span>
    </div>
  );
}
