import {
  forwardRef,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties
} from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { observeReset } from '../common/observeReset';
import {
  attachFileDropField,
  getFileHint,
  type FilePickResult,
  type FileRejection,
  type FileValidationOptions
} from './core';

export type {
  FilePickResult,
  FileRejection,
  FileValidationOptions
} from './core';
export const FILE_DROP_FIELD_CLASS_NAME = 'kit95-file-drop-field';

export type FileDropFieldProps = FileValidationOptions & {
  className?: string;
  style?: CSSProperties;
  label?: string;
  hint?: string;
  disabled?: boolean;
  onPick: (result: FilePickResult) => void;
  rejections?: readonly FileRejection[];
  onDismissRejection?: (id: string) => void;
  announceInternally?: boolean;
};

export const FileDropField = forwardRef<HTMLInputElement, FileDropFieldProps>(
  function FileDropField(
    {
      className,
      style,
      label = 'Files to upload',
      hint,
      disabled = false,
      accept,
      multiple = true,
      onPick,
      rejections: controlled,
      onDismissRejection,
      announceInternally = true,
      ...validation
    },
    ref
  ) {
    const id = useId();
    const input = useRef<HTMLInputElement>(null);
    const inputRef = useForkRef(ref, input);
    const well = useRef<HTMLDivElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const pending = useRef<{ index: number; button: HTMLButtonElement } | null>(
      null
    );
    const [dragging, setDragging] = useState(false);
    const [errors, setErrors] = useState<readonly FileRejection[]>([]);
    const [message, setMessage] = useState({ key: 0, text: '' });
    const rejections = controlled ?? errors;
    const local = controlled === undefined;
    const reset = useRef<ReturnType<typeof observeReset> | null>(null);

    useLayoutEffect(() => {
      const field = input.current;
      if (!field) return;
      const observer = observeReset(field, () => {
        const button =
          list.current?.querySelector<HTMLButtonElement>('button:focus');
        if (local && button) pending.current = { index: 0, button };
        setErrors([]);
        setMessage({ key: 0, text: '' });
      });
      reset.current = observer;
      return () => {
        reset.current = null;
        observer.destroy();
      };
    }, [local]);

    function picked(result: FilePickResult) {
      // A new pick can arrive before the browser finishes reporting reset.
      reset.current?.flush();
      if (!controlled && result.rejected.length)
        setErrors(previous => [...previous, ...result.rejected]);
      if (announceInternally)
        setMessage(previous => ({
          key: previous.key + 1,
          text: result.summary
        }));
      onPick(result);
    }

    // Keep the native drag depth intact across parent renders.
    const options = {
      ...validation,
      onPick: picked,
      onDragChange: setDragging
    };
    const latest = useRef(options);
    useLayoutEffect(() => {
      latest.current = options;
    });
    useLayoutEffect(() => {
      if (!well.current || !input.current) return;
      return attachFileDropField(
        well.current,
        input.current,
        () => latest.current
      );
    }, [disabled]);

    useLayoutEffect(() => {
      const previous = pending.current;
      if (!previous || previous.button.isConnected) return;
      pending.current = null;
      const doc = previous.button.ownerDocument;
      if (doc.activeElement !== doc.body) return;
      const buttons = list.current?.querySelectorAll('button');
      (
        buttons?.[previous.index] ??
        buttons?.[previous.index - 1] ??
        input.current
      )?.focus();
    }, [rejections]);

    return (
      <div
        className={
          className
            ? `${FILE_DROP_FIELD_CLASS_NAME} ${className}`
            : FILE_DROP_FIELD_CLASS_NAME
        }
        style={style}
      >
        <label id={id + '-label'} htmlFor={id}>
          {label}
        </label>
        <div ref={well} className='kit95-file-drop-field__well'>
          <div className='kit95-file-drop-field__inner'>
            <div className='kit95-file-drop-field__copy'>
              <strong>
                {dragging ? 'Release to add files' : 'Drop files here'}
              </strong>
              <span id={id + '-hint'}>
                {hint ??
                  getFileHint({ ...validation, ...(accept && { accept }) })}
              </span>
            </div>
            <div className='kit95-file-drop-field__picker'>
              <input
                ref={inputRef}
                id={id}
                type='file'
                accept={accept?.join(',')}
                multiple={multiple}
                disabled={disabled}
                aria-labelledby={id + '-label ' + id + '-browse'}
                aria-describedby={id + '-hint'}
              />
              <span id={id + '-browse'} aria-hidden='true'>
                Browse files…
              </span>
            </div>
          </div>
        </div>
        {rejections.length > 0 && (
          <ul ref={list} aria-label='Rejected files'>
            {rejections.map((error, index) => (
              <li key={error.id}>
                <bdi>{error.reason}</bdi>
                <button
                  type='button'
                  aria-label={`Dismiss ${error.name}`}
                  onClick={event => {
                    const button = event.currentTarget;
                    if (button === button.ownerDocument.activeElement)
                      pending.current = { index, button };
                    if (!controlled)
                      setErrors(previous =>
                        previous.filter(item => item.id !== error.id)
                      );
                    onDismissRejection?.(error.id);
                  }}
                >
                  Dismiss
                </button>
              </li>
            ))}
          </ul>
        )}
        {announceInternally && (
          <div role='status' aria-atomic='true'>
            <span key={message.key}>{message.text}</span>
          </div>
        )}
      </div>
    );
  }
);
