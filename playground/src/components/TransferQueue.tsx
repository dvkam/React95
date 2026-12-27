import React, { useLayoutEffect, useRef } from 'react';
import { Button } from 'react95';

import {
  getAvailableActions,
  getPercent,
  getPhaseStatusText,
  type TransferAction,
  type TransferItem
} from './transferCore';

export type TransferQueueProps = {
  items: readonly TransferItem[];
  onAction: (id: string, action: TransferAction) => void;
  selectedId?: string | null;
  onSelectItem?: (id: string) => void;
  supportsPause?: boolean;
  browseFocusRef?: React.RefObject<HTMLElement | null>;
  ariaLabel?: string;
};

const ACTION_LABELS: Record<TransferAction, string> = {
  retry: 'Retry',
  remove: 'Remove',
  cancel: 'Cancel',
  pause: 'Pause',
  resume: 'Resume',
  open: 'Open'
};

const METER_SEGMENTS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function TransferQueue({
  items,
  onAction,
  selectedId = null,
  onSelectItem,
  supportsPause = false,
  browseFocusRef,
  ariaLabel = 'Transfer queue'
}: TransferQueueProps) {
  const nameRefs = useRef<Map<string, HTMLElement>>(new Map());
  const actionRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const focusedActionRef = useRef<{
    rowId: string;
    action: TransferAction;
  } | null>(null);
  const pendingRemovalRef = useRef<{
    removedId: string;
    removedIndex: number;
  } | null>(null);

  const registerNameRef = (id: string, el: HTMLElement | null) => {
    if (el) {
      nameRefs.current.set(id, el);
    } else {
      nameRefs.current.delete(id);
    }
  };

  const registerActionRef = (
    id: string,
    action: TransferAction,
    el: HTMLButtonElement | null
  ) => {
    const key = `${id}:${action}`;
    if (el) {
      actionRefs.current.set(key, el);
    } else {
      actionRefs.current.delete(key);
    }
  };

  const findFirstActionForRow = (
    item: TransferItem
  ): HTMLButtonElement | null => {
    const actions = getAvailableActions(item, { supportsPause });
    for (const action of actions) {
      const btn = actionRefs.current.get(`${item.id}:${action}`);
      if (btn && btn.isConnected && !btn.disabled) {
        return btn;
      }
    }
    return null;
  };

  useLayoutEffect(() => {
    // 1. Focus recovery after removing a focused row
    const pendingRemoval = pendingRemovalRef.current;
    if (pendingRemoval) {
      const stillPresent = items.some(
        item => item.id === pendingRemoval.removedId
      );
      if (!stillPresent) {
        pendingRemovalRef.current = null;
        focusedActionRef.current = null;

        let target: HTMLElement | null = null;
        // Next available row action at or after removedIndex
        for (let i = pendingRemoval.removedIndex; i < items.length; i += 1) {
          const candidate = items[i];
          if (!candidate) continue;
          const btn = findFirstActionForRow(candidate);
          if (btn) {
            target = btn;
            break;
          }
        }
        // Otherwise previous available row action
        if (!target) {
          for (
            let i = Math.min(pendingRemoval.removedIndex - 1, items.length - 1);
            i >= 0;
            i -= 1
          ) {
            const candidate = items[i];
            if (!candidate) continue;
            const btn = findFirstActionForRow(candidate);
            if (btn) {
              target = btn;
              break;
            }
          }
        }
        // Otherwise Browse input
        if (!target) {
          target = browseFocusRef?.current ?? null;
        }
        target?.focus();
        return;
      }
    }

    // 2. Focus recovery when a focused action disappears during an automatic update
    const focused = focusedActionRef.current;
    if (focused) {
      const row = items.find(item => item.id === focused.rowId);
      if (!row) {
        focusedActionRef.current = null;
        return;
      }
      const actions = getAvailableActions(row, { supportsPause });
      const actionStillExists = actions.includes(focused.action);
      if (!actionStillExists) {
        const active = document.activeElement;
        const focusLost =
          !active ||
          active === document.body ||
          active === document.documentElement;
        focusedActionRef.current = null;
        if (focusLost) {
          const nameEl = nameRefs.current.get(row.id);
          nameEl?.focus();
        }
      }
    }
  });

  const handleActionClick = (
    item: TransferItem,
    index: number,
    action: TransferAction
  ) => {
    if (action === 'remove') {
      const active = document.activeElement;
      const removeBtn = actionRefs.current.get(`${item.id}:remove`);
      if (active === removeBtn || focusedActionRef.current?.rowId === item.id) {
        pendingRemovalRef.current = {
          removedId: item.id,
          removedIndex: index
        };
      }
    }
    onAction(item.id, action);
  };

  return (
    <div className='td-queue-section'>
      <div className='td-queue-well'>
        <div className='td-queue-header' aria-hidden='true'>
          <span>File</span>
          <span>Progress</span>
          <span>State</span>
          <span>Action</span>
        </div>

        {items.length === 0 ? (
          <div className='td-queue-empty'>
            No files in the transfer queue yet.
          </div>
        ) : (
          <ul className='td-queue-list' aria-label={ariaLabel}>
            {items.map((item, index) => {
              const percent = getPercent(item);
              const statusText = getPhaseStatusText(item);
              const actions = getAvailableActions(item, { supportsPause });
              const isSelected = selectedId === item.id;
              const filledSegments =
                percent === null
                  ? 0
                  : Math.round((percent / 100) * METER_SEGMENTS.length);

              return (
                <li
                  key={item.id}
                  className='td-queue-row'
                  data-selected={isSelected ? 'true' : undefined}
                  data-phase={item.phase}
                >
                  <div className='td-row-name-cell'>
                    {onSelectItem ? (
                      <button
                        type='button'
                        className='td-row-name-btn'
                        ref={el => registerNameRef(item.id, el)}
                        aria-pressed={isSelected}
                        onClick={() => onSelectItem(item.id)}
                      >
                        <span
                          className='td-selection-marker'
                          aria-hidden='true'
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                        <span>{item.name}</span>
                      </button>
                    ) : (
                      <span
                        className='td-row-name-static'
                        tabIndex={-1}
                        ref={el => registerNameRef(item.id, el)}
                      >
                        <span
                          className='td-selection-marker'
                          aria-hidden='true'
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                        <span>{item.name}</span>
                      </span>
                    )}
                  </div>

                  <div className='td-row-progress-cell'>
                    <progress
                      className='td-native-progress'
                      aria-label={`Upload progress for ${item.name}`}
                      max={100}
                      value={percent ?? undefined}
                    />
                    <div
                      className='td-meter'
                      aria-hidden='true'
                      data-indeterminate={percent === null ? 'true' : undefined}
                    >
                      {METER_SEGMENTS.map(seg => (
                        <span
                          key={seg}
                          className='td-meter-seg'
                          data-filled={
                            percent !== null && seg < filledSegments
                              ? 'true'
                              : undefined
                          }
                          data-pulse={
                            percent === null &&
                            (seg === 2 || seg === 3 || seg === 4)
                              ? 'true'
                              : undefined
                          }
                        />
                      ))}
                    </div>
                    <span className='td-percent pg-tabular'>
                      {percent !== null ? `${percent}%` : '—'}
                    </span>
                  </div>

                  <div className='td-row-state-cell'>{statusText}</div>

                  <div className='td-row-actions-cell'>
                    {actions.map(action => (
                      <Button
                        key={action}
                        type='button'
                        size='sm'
                        className='td-action-btn'
                        ref={(el: HTMLButtonElement | null) =>
                          registerActionRef(item.id, action, el)
                        }
                        aria-label={`${ACTION_LABELS[action]} ${item.name}`}
                        onFocus={() => {
                          focusedActionRef.current = {
                            rowId: item.id,
                            action
                          };
                        }}
                        onBlur={e => {
                          const nextTarget = e.relatedTarget as Node | null;
                          if (nextTarget && nextTarget !== document.body) {
                            focusedActionRef.current = null;
                          }
                        }}
                        onClick={() => handleActionClick(item, index, action)}
                      >
                        {ACTION_LABELS[action]}
                      </Button>
                    ))}
                  </div>

                  {item.phase === 'failed' && item.error && (
                    <div className='td-row-error'>
                      <span className='td-error-glyph' aria-hidden='true'>
                        !
                      </span>
                      <span>{item.error}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
