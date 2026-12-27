import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from 'react95';

export type FilterBarItem = {
  id: string;
  label: string;
  ariaLabel?: string;
};

export type FilterBarAddConfig = {
  fields: Array<{ value: string; label: string }>;
  operators: Array<{ value: string; label: string }>;
  getValueOptions: (field: string) => Array<{ value: string; label: string }>;
  onApply: (draft: { field: string; operator: string; value: string }) => void;
};

export type FilterBarProps = {
  filters: FilterBarItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
  resultCount: number;
  totalCount: number;
  singularUnit?: string;
  pluralUnit?: string;
  busy?: boolean;
  liveAnnouncement?: string;
  addFilterConfig?: FilterBarAddConfig;
  addTriggerSlot?: React.ReactNode;
};

export function FilterBar({
  filters,
  onRemove,
  onClear,
  resultCount,
  totalCount,
  singularUnit = 'file',
  pluralUnit = 'files',
  busy = false,
  liveAnnouncement = '',
  addFilterConfig,
  addTriggerSlot
}: FilterBarProps) {
  const baseId = useId();
  const panelId = `${baseId}-add-panel`;
  const fieldSelectId = `${baseId}-field`;
  const operatorSelectId = `${baseId}-operator`;
  const valueSelectId = `${baseId}-value`;

  const [addOpen, setAddOpen] = useState(false);
  const [openedBy, setOpenedBy] = useState<'pointer' | 'keyboard'>('keyboard');

  const initialField = addFilterConfig?.fields[0]?.value ?? '';
  const initialOperator = addFilterConfig?.operators[0]?.value ?? '';
  const initialValue =
    addFilterConfig?.getValueOptions(initialField)[0]?.value ?? '';

  const [draftField, setDraftField] = useState(initialField);
  const [draftOperator, setDraftOperator] = useState(initialOperator);
  const [draftValue, setDraftValue] = useState(initialValue);

  const chipRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const addBtnRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLFormElement | null>(null);
  const fieldSelectRef = useRef<HTMLSelectElement | null>(null);
  const addFilterConfigRef = useRef(addFilterConfig);
  const pendingFocusRef = useRef<
    { kind: 'index'; index: number } | { kind: 'add' } | null
  >(null);

  useEffect(() => {
    addFilterConfigRef.current = addFilterConfig;
  }, [addFilterConfig]);

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;

    if (pending.kind === 'add' || filters.length === 0) {
      addBtnRef.current?.focus();
      return;
    }

    const nextIndex = Math.min(pending.index, filters.length - 1);
    const targetId = filters[nextIndex]?.id;
    const targetBtn = targetId ? chipRefs.current.get(targetId) : null;
    if (targetBtn) {
      targetBtn.focus();
    } else {
      addBtnRef.current?.focus();
    }
  }, [filters]);

  useEffect(() => {
    if (!addOpen) return;
    fieldSelectRef.current?.focus();
    const form = popoverRef.current;
    if (!form) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setAddOpen(false);
        const cfg = addFilterConfigRef.current;
        const f = cfg?.fields[0]?.value ?? '';
        const op = cfg?.operators[0]?.value ?? '';
        const val = cfg?.getValueOptions(f)[0]?.value ?? '';
        setDraftField(f);
        setDraftOperator(op);
        setDraftValue(val);
        addBtnRef.current?.focus();
      }
    };
    form.addEventListener('keydown', onKeyDown);
    return () => form.removeEventListener('keydown', onKeyDown);
  }, [addOpen]);

  const valueOptions = addFilterConfig
    ? addFilterConfig.getValueOptions(draftField)
    : [];

  const handleFieldChange = (nextField: string) => {
    setDraftField(nextField);
    const nextOptions = addFilterConfig
      ? addFilterConfig.getValueOptions(nextField)
      : [];
    setDraftValue(nextOptions[0]?.value ?? '');
  };

  const resetDraft = () => {
    const f = addFilterConfig?.fields[0]?.value ?? '';
    const op = addFilterConfig?.operators[0]?.value ?? '';
    const val = addFilterConfig?.getValueOptions(f)[0]?.value ?? '';
    setDraftField(f);
    setDraftOperator(op);
    setDraftValue(val);
  };

  const closeAddPanel = (restoreFocus: boolean) => {
    setAddOpen(false);
    resetDraft();
    if (restoreFocus) {
      addBtnRef.current?.focus();
    }
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addFilterConfig || !draftField || !draftOperator || !draftValue) {
      return;
    }
    addFilterConfig.onApply({
      field: draftField,
      operator: draftOperator,
      value: draftValue
    });
    closeAddPanel(true);
  };

  const unit = totalCount === 1 ? singularUnit : pluralUnit;
  const countText =
    filters.length === 0
      ? `${totalCount} ${unit}`
      : `${resultCount} of ${totalCount} ${unit}`;

  return (
    <div className='pg-filterbar' aria-label='Filters'>
      <div className='pg-filterbar-row'>
        <span className='pg-filterbar-heading' id={`${baseId}-label`}>
          Filters
        </span>

        <ul className='pg-filterbar-list' aria-labelledby={`${baseId}-label`}>
          {filters.map((item, index) => (
            <li key={item.id} className='pg-filterbar-item'>
              <Button
                ref={el => {
                  if (el) {
                    chipRefs.current.set(item.id, el);
                  } else {
                    chipRefs.current.delete(item.id);
                  }
                }}
                type='button'
                size='sm'
                className='pg-filter-chip'
                aria-label={item.ariaLabel ?? `${item.label}, remove filter`}
                onClick={() => {
                  pendingFocusRef.current = { kind: 'index', index };
                  onRemove(item.id);
                }}
              >
                <span className='pg-filter-chip-text'>{item.label}</span>
                <span className='pg-filter-chip-x' aria-hidden='true'>
                  ×
                </span>
              </Button>
            </li>
          ))}
        </ul>

        {addFilterConfig ? (
          <Button
            ref={addBtnRef}
            type='button'
            size='sm'
            className='pg-filter-add-btn'
            aria-expanded={addOpen}
            aria-controls={panelId}
            onClick={e => {
              setOpenedBy(e.detail > 0 ? 'pointer' : 'keyboard');
              if (addOpen) {
                closeAddPanel(false);
              } else {
                setAddOpen(true);
              }
            }}
          >
            <bdi dir='ltr'>Add filter…</bdi>
          </Button>
        ) : (
          addTriggerSlot
        )}
      </div>

      {addOpen && addFilterConfig && (
        <form
          ref={popoverRef}
          id={panelId}
          className='pg-filter-popover'
          data-opened-by={openedBy}
          aria-label='Add filter'
          onSubmit={handleApplySubmit}
        >
          <div className='pg-filter-popover-fields'>
            <div className='pg-filter-field'>
              <label htmlFor={fieldSelectId}>Field</label>
              <select
                ref={fieldSelectRef}
                id={fieldSelectId}
                className='pg-native-select'
                value={draftField}
                onChange={e => handleFieldChange(e.target.value)}
              >
                {addFilterConfig.fields.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className='pg-filter-field'>
              <label htmlFor={operatorSelectId}>Operator</label>
              <select
                id={operatorSelectId}
                className='pg-native-select'
                value={draftOperator}
                onChange={e => setDraftOperator(e.target.value)}
              >
                {addFilterConfig.operators.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className='pg-filter-field'>
              <label htmlFor={valueSelectId}>Value</label>
              <select
                id={valueSelectId}
                className='pg-native-select'
                value={draftValue}
                onChange={e => setDraftValue(e.target.value)}
              >
                {valueOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className='pg-filter-popover-actions'>
            <Button type='submit' size='sm' primary>
              Apply
            </Button>
            <Button type='button' size='sm' onClick={() => closeAddPanel(true)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className='pg-filterbar-meta'>
        <div>
          {filters.length > 0 && (
            <Button
              type='button'
              size='sm'
              className='pg-filter-clear-btn'
              onClick={() => {
                pendingFocusRef.current = { kind: 'add' };
                onClear();
              }}
            >
              Clear all
            </Button>
          )}
        </div>

        <div className='pg-filterbar-count pg-tabular'>
          {busy && (
            <bdi dir='ltr' className='pg-filterbar-updating'>
              Updating… ·{' '}
            </bdi>
          )}
          <bdi dir='ltr'>{countText}</bdi>
        </div>
      </div>

      <div
        className='pg-sr-only'
        role='status'
        aria-live='polite'
        aria-atomic='true'
      >
        {liveAnnouncement}
      </div>
    </div>
  );
}
