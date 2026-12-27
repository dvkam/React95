import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from 'react95';

import {
  addPersonToken,
  type PersonRef,
  removePersonToken
} from './shareAccessModel';

export type TokenFieldProps = {
  value: readonly PersonRef[];
  query: string;
  suggestions: readonly PersonRef[];
  busy: boolean;
  error: string | null;
  onQueryChange: (nextQuery: string) => void;
  onChange: (nextValue: PersonRef[]) => void;
  onRetry?: () => void;
  existingIds?: ReadonlySet<string>;
  errorById?: Readonly<Record<string, string>>;
  searchLabel?: string;
  committedLabel?: string;
  placeholder?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
};

export function TokenField({
  value,
  query,
  suggestions,
  busy,
  error,
  onQueryChange,
  onChange,
  onRetry,
  existingIds,
  errorById,
  searchLabel = 'Find a person',
  committedLabel = 'People to add',
  placeholder = 'Search by name or address',
  inputRef: externalInputRef
}: TokenFieldProps) {
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listboxId = `${baseId}-listbox`;
  const committedHeadingId = `${baseId}-committed`;

  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalInputRef ?? internalInputRef;
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const removeBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const optionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isComposingRef = useRef(false);
  const pendingFocusAfterRemoveRef = useRef<number | null>(null);

  const [popupOpen, setPopupOpen] = useState(false);
  const [activeSelection, setActiveSelection] = useState<{
    id: string;
    suggestions: readonly PersonRef[];
  } | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const activeId =
    popupOpen && !busy && !error && activeSelection?.suggestions === suggestions
      ? activeSelection.id
      : null;

  const setActiveOptionId = (id: string | null) => {
    setActiveSelection(id ? { id, suggestions } : null);
  };

  const effectiveExistingIds = useMemo(
    () => existingIds ?? new Set<string>(),
    [existingIds]
  );

  const committedIds = useMemo(
    () => new Set(value.map(person => person.id)),
    [value]
  );

  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const person of value) {
      counts.set(person.name, (counts.get(person.name) ?? 0) + 1);
    }
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([name]) => name)
    );
  }, [value]);

  // Recover focus after removing a token
  useEffect(() => {
    const targetIndex = pendingFocusAfterRemoveRef.current;
    if (targetIndex === null) return;
    pendingFocusAfterRemoveRef.current = null;

    if (value.length === 0) {
      inputRef.current?.focus();
      return;
    }
    const nextPerson =
      value[targetIndex] ?? value[Math.max(0, targetIndex - 1)];
    if (nextPerson) {
      const btn = removeBtnRefs.current[nextPerson.id];
      if (btn) {
        btn.focus();
        return;
      }
    }
    inputRef.current?.focus();
  }, [value, inputRef]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (!popupOpen || !activeId) return;
    const optionEl = optionRefs.current[activeId];
    if (
      optionEl &&
      typeof (optionEl as { scrollIntoView?: unknown }).scrollIntoView ===
        'function'
    ) {
      optionEl.scrollIntoView({ block: 'nearest' });
    }
  }, [popupOpen, activeId]);

  const liveStatusMessage = error
    ? `Directory unavailable. ${error}`
    : popupOpen && !busy && query.trim().length > 0 && suggestions.length === 0
      ? `No matches for ${query.trim()}.`
      : announcement;

  const optionDomId = (personId: string) => `${baseId}-opt-${personId}`;

  const isOptionPresent =
    popupOpen &&
    !busy &&
    !error &&
    activeId !== null &&
    suggestions.some(person => person.id === activeId);

  const activeDescendantId =
    isOptionPresent && activeId ? optionDomId(activeId) : undefined;

  const isListboxVisible =
    popupOpen && !busy && !error && suggestions.length > 0;

  const commitPerson = (person: PersonRef) => {
    const result = addPersonToken(value, person, effectiveExistingIds);
    if (result.status === 'already-added') {
      setAnnouncement(`Already added: ${person.name}.`);
      return;
    }
    onChange(result.next);
    onQueryChange('');
    setPopupOpen(false);
    setActiveOptionId(null);
    const countLabel =
      result.next.length === 1
        ? '1 person to add'
        : `${result.next.length} people to add`;
    setAnnouncement(`Added ${person.name}. ${countLabel}.`);
  };

  const handleRemove = (person: PersonRef) => {
    const { next, removedIndex } = removePersonToken(value, person.id);
    if (removedIndex === -1) return;
    pendingFocusAfterRemoveRef.current = removedIndex;
    onChange(next);
    const countLabel =
      next.length === 1 ? '1 person to add' : `${next.length} people to add`;
    setAnnouncement(`Removed ${person.name}. ${countLabel}.`);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      e.nativeEvent.isComposing ||
      isComposingRef.current ||
      e.keyCode === 229
    ) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!popupOpen) {
        setPopupOpen(true);
        const first = suggestions[0];
        if (first) {
          setActiveOptionId(first.id);
        }
        return;
      }
      if (suggestions.length === 0) return;
      const idx = activeId
        ? suggestions.findIndex(item => item.id === activeId)
        : -1;
      const nextIdx = idx < suggestions.length - 1 ? idx + 1 : 0;
      const nextItem = suggestions[nextIdx];
      if (nextItem) {
        setActiveOptionId(nextItem.id);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!popupOpen) {
        setPopupOpen(true);
        const last = suggestions[suggestions.length - 1];
        if (last) {
          setActiveOptionId(last.id);
        }
        return;
      }
      if (suggestions.length === 0) return;
      const idx = activeId
        ? suggestions.findIndex(item => item.id === activeId)
        : 0;
      const prevIdx = idx > 0 ? idx - 1 : suggestions.length - 1;
      const prevItem = suggestions[prevIdx];
      if (prevItem) {
        setActiveOptionId(prevItem.id);
      }
      return;
    }

    if (e.key === 'Enter') {
      if (isOptionPresent && activeId) {
        const selected = suggestions.find(item => item.id === activeId);
        if (selected) {
          e.preventDefault();
          commitPerson(selected);
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      if (popupOpen) {
        e.preventDefault();
        e.stopPropagation();
        setPopupOpen(false);
        setActiveOptionId(null);
      }
      return;
    }

    if (e.key === 'Tab') {
      if (popupOpen) {
        setPopupOpen(false);
        setActiveOptionId(null);
      }
      return;
    }

    if (e.key === 'Backspace' && query.length === 0 && value.length > 0) {
      const lastPerson = value[value.length - 1];
      if (lastPerson) {
        e.preventDefault();
        setPopupOpen(false);
        setActiveOptionId(null);
        removeBtnRefs.current[lastPerson.id]?.focus();
      }
    }
  };

  const handleFieldBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = e.relatedTarget as Node | null;
    if (nextFocused && wrapperRef.current?.contains(nextFocused)) {
      return;
    }
    setPopupOpen(false);
    setActiveOptionId(null);
  };

  return (
    <div className='pg-token-field' ref={wrapperRef} onBlur={handleFieldBlur}>
      <div className='pg-token-labels'>
        <label className='pg-token-search-label' htmlFor={inputId}>
          {searchLabel}
        </label>
        <span className='pg-token-count pg-tabular' id={committedHeadingId}>
          {committedLabel} ({value.length})
        </span>
      </div>

      <div
        className='pg-token-well'
        role='presentation'
        onMouseDown={e => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            inputRef.current?.focus();
          }
        }}
      >
        {value.length > 0 && (
          <ul className='pg-token-list' aria-label={committedLabel}>
            {value.map(person => {
              const reason = errorById?.[person.id];
              const disambiguator = duplicateNames.has(person.name)
                ? ` (${person.team})`
                : '';
              return (
                <li
                  key={person.id}
                  className={
                    reason
                      ? 'pg-token-item pg-token-item-error'
                      : 'pg-token-item'
                  }
                >
                  <span className='pg-token-plate'>
                    <span className='pg-token-name'>
                      {person.name}
                      {disambiguator}
                    </span>
                    <button
                      ref={el => {
                        removeBtnRefs.current[person.id] = el;
                      }}
                      type='button'
                      className='pg-token-remove'
                      aria-label={`Remove ${person.name}${disambiguator}`}
                      onClick={() => handleRemove(person)}
                    >
                      <span aria-hidden='true'>×</span>
                    </button>
                  </span>
                  {reason && (
                    <span className='pg-token-item-reason' role='note'>
                      {reason}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <input
          ref={inputRef}
          id={inputId}
          type='text'
          className='pg-token-input'
          role='combobox'
          aria-autocomplete='list'
          aria-expanded={isListboxVisible}
          aria-controls={isListboxVisible ? listboxId : undefined}
          aria-activedescendant={activeDescendantId}
          aria-busy={busy ? 'true' : undefined}
          autoComplete='off'
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onFocus={() => {
            if (query.trim().length > 0 || suggestions.length > 0) {
              setPopupOpen(true);
            }
          }}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
          onChange={e => {
            setPopupOpen(true);
            setActiveOptionId(null);
            onQueryChange(e.target.value);
          }}
          onKeyDown={handleInputKeyDown}
        />
      </div>

      {popupOpen && busy && (
        <div className='pg-token-feedback'>Searching directory…</div>
      )}

      {error && (
        <div className='pg-token-error-panel'>
          <span>
            <strong>Directory unavailable.</strong> {error}
          </span>
          {onRetry && (
            <Button
              size='sm'
              type='button'
              onClick={() => {
                setPopupOpen(true);
                onRetry();
                inputRef.current?.focus();
              }}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {popupOpen && !busy && !error && suggestions.length === 0 && (
        <div className='pg-token-feedback'>
          No matches{query.trim() ? ` for “${query.trim()}”` : ''}.
        </div>
      )}

      {isListboxVisible && (
        <div
          id={listboxId}
          role='listbox'
          aria-label='Directory suggestions'
          className='pg-token-listbox'
        >
          {suggestions.map(person => {
            const isHighlighted = activeId === person.id;
            const isAlreadyAdded =
              committedIds.has(person.id) ||
              effectiveExistingIds.has(person.id);
            return (
              <div
                key={person.id}
                ref={el => {
                  optionRefs.current[person.id] = el;
                }}
                id={optionDomId(person.id)}
                role='option'
                tabIndex={-1}
                aria-selected={isHighlighted}
                aria-disabled={isAlreadyAdded ? 'true' : undefined}
                className={
                  isHighlighted
                    ? 'pg-token-option pg-token-option-active'
                    : isAlreadyAdded
                      ? 'pg-token-option pg-token-option-added'
                      : 'pg-token-option'
                }
                onMouseDown={e => {
                  e.preventDefault();
                }}
                onMouseEnter={() => setActiveOptionId(person.id)}
                onClick={() => commitPerson(person)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    commitPerson(person);
                  }
                }}
              >
                <span className='pg-token-option-marker' aria-hidden='true'>
                  {isHighlighted ? '▸' : ''}
                </span>
                <span className='pg-token-option-main'>
                  <span className='pg-token-option-name'>{person.name}</span>
                  <span className='pg-token-option-email'>{person.email}</span>
                </span>
                <span className='pg-token-option-meta'>
                  <span className='pg-token-option-team'>{person.team}</span>
                  {isAlreadyAdded && (
                    <span className='pg-token-option-badge'>Already added</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div
        className='pg-sr-only'
        role='status'
        aria-live='polite'
        aria-atomic='true'
      >
        {liveStatusMessage}
      </div>
    </div>
  );
}
