import {
  forwardRef,
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type RefObject
} from 'react';

import {
  coalesceBatchAnnouncement,
  getAvailableActions,
  getBatchSummary,
  getPercent,
  getPhaseStatusText,
  type TransferAction,
  type TransferItem
} from './core';
import {
  collectOutcomes,
  meterSegments,
  rowSnapshot,
  sameTransfer
} from './rows';

export type {
  TransferAction,
  TransferItem,
  TransferPhase,
  TransferAttempt,
  TransferAttemptEvent
} from './core';
export const TRANSFER_QUEUE_CLASS_NAME = 'kit95-transfer-queue';

export type TransferQueueProps = {
  className?: string;
  style?: CSSProperties;
  items?: readonly TransferItem[];
  onAction: (id: string, action: TransferAction) => void;
  selectedId?: string | null;
  onSelectItem?: (id: string) => void;
  supportsPause?: boolean;
  browseFocusRef?: RefObject<HTMLElement | null>;
  ariaLabel?: string;
  announceInternally?: boolean;
};

const ACTION_LABELS: Record<TransferAction, string> = {
  retry: 'Retry',
  remove: 'Remove',
  pause: 'Pause',
  resume: 'Resume',
  cancel: 'Cancel',
  open: 'Open'
};

function BatchStatus({ items }: { items: readonly TransferItem[] }) {
  const [message, setMessage] = useState({ key: 0, text: '' });
  const previous = useRef(items);
  const pending = useRef(new Map<string, TransferItem>());
  const timer = useRef<number | null>(null);

  useEffect(() => {
    collectOutcomes(previous.current, items, pending.current);
    previous.current = items;
    if (!pending.current.size || timer.current !== null) return;
    timer.current = window.setTimeout(() => {
      timer.current = null;
      const latest = previous.current;
      const outcomes = latest
        .filter(item => {
          const outcome = pending.current.get(item.id);
          return (
            outcome?.attemptId === item.attemptId &&
            outcome.phase === item.phase
          );
        })
        .map(item => ({
          name: item.name,
          outcome:
            item.phase === 'complete'
              ? ('uploaded' as const)
              : ('failed' as const)
        }));
      pending.current.clear();
      if (outcomes.length) {
        const text = coalesceBatchAnnouncement(
          outcomes,
          getBatchSummary(latest)
        );
        setMessage(previous => ({ key: previous.key + 1, text }));
      }
    }, 80);
  }, [items]);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    []
  );
  return (
    <div role='status' aria-atomic='true'>
      <span key={message.key}>{message.text}</span>
    </div>
  );
}

type FocusedRow = { element: HTMLElement; id: string; index: number };
type RowProps = {
  selectable: boolean;
  supportsPause: boolean;
  item: TransferItem;
  selected: boolean;
};

const TransferRow = memo(
  function TransferRow({
    item,
    selected,
    selectable,
    supportsPause
  }: RowProps) {
    const percent = getPercent(item);
    const actions = getAvailableActions(item, { supportsPause });
    const name = (
      <>
        {selectable && <span aria-hidden='true'>{selected ? '✓' : ''}</span>}
        <bdi>{item.name}</bdi>
      </>
    );
    return (
      <li data-selected={selected ? 'true' : undefined} data-phase={item.phase}>
        {selectable ? (
          <button data-name='' type='button' aria-pressed={selected}>
            {name}
          </button>
        ) : (
          <span data-name='' tabIndex={-1}>
            {name}
          </span>
        )}
        <div className='kit95-transfer-queue__progress'>
          <progress
            aria-label={`Upload progress for ${item.name}`}
            max={100}
            value={percent ?? undefined}
          />
          <div className='kit95-transfer-queue__meter' aria-hidden='true'>
            {meterSegments(percent).map((filled, index) => (
              <span key={index} data-filled={filled ? 'true' : undefined} />
            ))}
          </div>
          <span aria-hidden='true'>
            {percent === null ? '…' : `${percent}%`}
          </span>
        </div>
        <span>{getPhaseStatusText(item)}</span>
        <div className='kit95-transfer-queue__actions'>
          {actions.map(action => (
            <button
              type='button'
              key={action}
              data-action={action}
              aria-label={`${ACTION_LABELS[action]} ${item.name}`}
            >
              {ACTION_LABELS[action]}
            </button>
          ))}
        </div>
        {item.phase === 'failed' && item.error && (
          <div className='kit95-transfer-queue__error'>
            <span aria-hidden='true'>!</span>
            <bdi>{item.error}</bdi>
          </div>
        )}
      </li>
    );
  },
  (previous, next) =>
    previous.selected === next.selected &&
    previous.selectable === next.selectable &&
    previous.supportsPause === next.supportsPause &&
    sameTransfer(previous.item, next.item)
);

function rowIndex(list: HTMLUListElement, target: Element) {
  return Array.prototype.indexOf.call(list.children, target.closest('li'));
}

export const TransferQueue = forwardRef<HTMLDivElement, TransferQueueProps>(
  function TransferQueue(
    {
      className,
      style,
      items = [],
      onAction,
      selectedId,
      onSelectItem,
      supportsPause = false,
      browseFocusRef,
      ariaLabel = 'Transfer queue',
      announceInternally = true
    },
    ref
  ) {
    const list = useRef<HTMLUListElement>(null);
    const focused = useRef<FocusedRow | null>(null);
    const snapshots = items.map(rowSnapshot);

    // Native buttons handle keyboard activation. React updates the list
    // handlers before refs run, even when it skips every row.
    const listEvents: HTMLAttributes<HTMLUListElement> = {
      onClick(event) {
        const button = (event.target as Element).closest('button');
        if (!button || button.matches(':disabled')) return;
        const item = snapshots[rowIndex(event.currentTarget, button)];
        if (!item) return;
        if (button.hasAttribute('data-name')) onSelectItem?.(item.id);
        else {
          const action = getAvailableActions(item, { supportsPause }).find(
            value => value === button.dataset['action']
          );
          if (action) onAction(item.id, action);
        }
      },
      onFocus(event) {
        const element = event.target;
        const index = rowIndex(event.currentTarget, element);
        const item = snapshots[index];
        if (item) focused.current = { element, id: item.id, index };
      },
      onBlur(event) {
        const prior = focused.current;
        if (event.relatedTarget) focused.current = null;
        // A browser may blur a button while React is removing it.
        // Keep its position until the layout effect restores focus.
        else
          queueMicrotask(() => {
            if (focused.current === prior && prior?.element.isConnected)
              focused.current = null;
          });
      }
    };

    useLayoutEffect(() => {
      const prior = focused.current;
      if (!prior || !list.current) return;
      // A keyed row can move without firing another focus event. Remember
      // its new position in case the next update removes it.
      if (prior.element.isConnected) {
        if (items[prior.index]?.id !== prior.id)
          prior.index = items.findIndex(item => item.id === prior.id);
        return;
      }
      focused.current = null;
      const doc = prior.element.ownerDocument;
      if (doc.activeElement !== doc.body) return;
      const rows = Array.from(list.current.children);
      const index = items.findIndex(item => item.id === prior.id);
      if (index >= 0) {
        rows[index]?.querySelector<HTMLElement>('[data-name]')?.focus();
        return;
      }
      const candidates = [
        ...rows.slice(prior.index),
        ...rows.slice(0, prior.index).reverse()
      ];
      for (const row of candidates) {
        const action = row.querySelector<HTMLButtonElement>('[data-action]');
        if (action) {
          action.focus();
          return;
        }
      }
      const picker = browseFocusRef?.current;
      if (picker?.isConnected && !picker.matches(':disabled')) picker.focus();
      else list.current.focus();
    });

    return (
      <div
        className={
          className
            ? `${TRANSFER_QUEUE_CLASS_NAME} ${className}`
            : TRANSFER_QUEUE_CLASS_NAME
        }
        style={style}
        ref={ref}
      >
        <div className='kit95-transfer-queue__header' aria-hidden='true'>
          <span>File</span>
          <span>Progress</span>
          <span>State</span>
          <span>Action</span>
        </div>
        {items.length === 0 && (
          <div className='kit95-transfer-queue__empty'>
            No files in the transfer queue yet.
          </div>
        )}
        <ul ref={list} aria-label={ariaLabel} tabIndex={-1} {...listEvents}>
          {snapshots.map(item => (
            <TransferRow
              key={item.id}
              item={item}
              selected={selectedId === item.id}
              selectable={!!onSelectItem}
              supportsPause={supportsPause}
            />
          ))}
        </ul>
        {announceInternally && <BatchStatus items={items} />}
      </div>
    );
  }
);
