import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from 'react95';
import {
  DEFAULT_ACCEPT,
  DEFAULT_MAX_BYTES,
  type FilePickResult,
  type FileRejection,
  validateFiles
} from './transferCore';

export type FileDropFieldProps = {
  accept?: readonly string[];
  multiple?: boolean;
  maxBytes?: number;
  existingNames?: readonly string[];
  allowDuplicates?: boolean;
  validate?: (file: File) => string | null | undefined;
  onPick: (result: FilePickResult) => void;
  rejections?: readonly FileRejection[];
  onDismissRejection?: (id: string) => void;
  browseInputRef?: React.RefObject<HTMLInputElement | null>;
  label?: string;
  hint?: string;
  disabled?: boolean;
  announceInternally?: boolean;
};

function hasDraggedFiles(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;
  if (dataTransfer.types) {
    for (let i = 0; i < dataTransfer.types.length; i += 1) {
      if (dataTransfer.types[i] === 'Files') return true;
    }
  }
  return Boolean(dataTransfer.files && dataTransfer.files.length > 0);
}

export function FileDropField({
  accept = DEFAULT_ACCEPT,
  multiple = true,
  maxBytes = DEFAULT_MAX_BYTES,
  existingNames,
  allowDuplicates = false,
  validate,
  onPick,
  rejections: controlledRejections,
  onDismissRejection,
  browseInputRef,
  label = 'Files to upload',
  hint = 'PNG or PDF · Up to 10 MB per file',
  disabled = false,
  announceInternally = true
}: FileDropFieldProps) {
  const inputId = useId();
  const hintId = useId();
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = browseInputRef ?? internalInputRef;

  const dragDepthRef = useRef(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [internalRejections, setInternalRejections] = useState<FileRejection[]>(
    []
  );
  const [announcement, setAnnouncement] = useState('');

  const rejections = controlledRejections ?? internalRejections;

  useEffect(() => {
    const resetDrag = () => {
      dragDepthRef.current = 0;
      setIsDragOver(false);
    };
    window.addEventListener('dragend', resetDrag);
    window.addEventListener('drop', resetDrag);
    return () => {
      window.removeEventListener('dragend', resetDrag);
      window.removeEventListener('drop', resetDrag);
    };
  }, []);

  const processFiles = (incoming: readonly File[]) => {
    if (disabled || incoming.length === 0) return;
    const result = validateFiles(incoming, {
      accept,
      maxBytes,
      multiple,
      existingNames,
      allowDuplicates,
      validate
    });
    if (!controlledRejections && result.rejected.length > 0) {
      setInternalRejections(prev => [...prev, ...result.rejected]);
    }
    if (announceInternally && result.summary) {
      setAnnouncement('');
      requestAnimationFrame(() => {
        setAnnouncement(result.summary);
      });
    }
    onPick(result);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const fileList = inputEl.files;
    const incoming = fileList ? Array.from(fileList) : [];
    inputEl.value = '';
    processFiles(incoming);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    const dt = e.dataTransfer;
    if (disabled || !hasDraggedFiles(dt)) return;
    e.preventDefault();
    dt.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (disabled || !hasDraggedFiles(e.dataTransfer)) return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    const incoming = e.dataTransfer.files
      ? Array.from(e.dataTransfer.files)
      : [];
    processFiles(incoming);
  };

  const handleDismiss = (id: string) => {
    if (onDismissRejection) {
      onDismissRejection(id);
    } else {
      setInternalRejections(prev => prev.filter(item => item.id !== id));
    }
  };

  const acceptAttr = accept.length > 0 ? accept.join(',') : undefined;

  return (
    <div className='td-drop-field'>
      <label className='td-drop-label' htmlFor={inputId}>
        {label}
      </label>

      <div
        className='td-dropwell'
        data-drag-over={isDragOver ? 'true' : undefined}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className='td-dropwell-inner'>
          <div className='td-drop-copy'>
            <span className='td-drop-instruction td-drop-instruction-desktop'>
              {isDragOver ? 'Release to add files' : 'Drop files here'}
            </span>
            <span id={hintId} className='td-drop-hint'>
              {hint}
            </span>
          </div>

          <div className='td-picker-trigger'>
            <input
              id={inputId}
              ref={inputRef}
              type='file'
              className='td-file-input'
              multiple={multiple}
              accept={acceptAttr}
              aria-describedby={hintId}
              disabled={disabled}
              onChange={handleInputChange}
            />
            <span className='td-browse-face' aria-hidden='true'>
              Browse files…
            </span>
          </div>
        </div>
      </div>

      {rejections.length > 0 && (
        <ul className='td-rejections' aria-label='Rejected files'>
          {rejections.map(rej => (
            <li key={rej.id} className='td-rejection-item'>
              <div className='td-rejection-text'>
                <span className='td-error-glyph' aria-hidden='true'>
                  !
                </span>
                <span>{rej.reason}</span>
              </div>
              <Button
                type='button'
                size='sm'
                className='td-action-btn'
                aria-label={`Dismiss ${rej.name}`}
                onClick={() => handleDismiss(rej.id)}
              >
                Dismiss
              </Button>
            </li>
          ))}
        </ul>
      )}

      {announceInternally && (
        <div
          className='pg-sr-only'
          role='status'
          aria-live='polite'
          aria-atomic='true'
        >
          {announcement}
        </div>
      )}
    </div>
  );
}
