import { createControlElements, setText } from '../common/controlElements';
import {
  createRefBinding,
  frame,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import {
  coalesceBatchAnnouncement,
  getAvailableActions,
  getBatchSummary,
  getPercent,
  getPhaseStatusText,
  type TransferAction,
  type TransferItem
} from './core';
import { rowSnapshot, sameTransfer } from './rows';

export type {
  TransferAction,
  TransferItem,
  TransferPhase,
  TransferAttempt,
  TransferAttemptEvent
} from './core';

export type TransferQueueOptions = {
  className?: string;
  style?: NativeStyle;
  ref?: ElementRef<HTMLDivElement>;
  items?: readonly TransferItem[];
  onAction: (id: string, action: TransferAction) => void;
  selectedId?: string | null;
  onSelectItem?: (id: string) => void;
  supportsPause?: boolean;
  browseFocus?: HTMLElement;
  browseFocusRef?: Readonly<{ current: HTMLElement | null }>;
  ariaLabel?: string;
  announceInternally?: boolean;
};

const labels: Record<TransferAction, string> = {
  retry: 'Retry',
  remove: 'Remove',
  pause: 'Pause',
  resume: 'Resume',
  cancel: 'Cancel',
  open: 'Open'
};

function batchStatus(status: HTMLElement) {
  let previous: readonly TransferItem[] | undefined;
  const pending = new Map<string, TransferItem>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function announce() {
    timer = undefined;
    const items = previous ?? [];
    const outcomes = items
      .filter(item => {
        const outcome = pending.get(item.id);
        return (
          outcome?.attemptId === item.attemptId && outcome.phase === item.phase
        );
      })
      .map(item => ({
        name: item.name,
        outcome:
          item.phase === 'complete'
            ? ('uploaded' as const)
            : ('failed' as const)
      }));
    pending.clear();
    if (outcomes.length)
      status.replaceChildren(
        coalesceBatchAnnouncement(outcomes, getBatchSummary(items))
      );
  }

  return {
    update(items: readonly TransferItem[]) {
      const prior = previous;
      previous = items;
      if (!prior) return;
      let old: Map<string, TransferItem> | undefined;
      for (const item of items) {
        if (item.phase !== 'complete' && item.phase !== 'failed') continue;
        old ??= new Map(prior.map(file => [file.id, file]));
        const last = old.get(item.id);
        if (last?.phase !== item.phase || last.attemptId !== item.attemptId)
          pending.set(item.id, item);
      }
      if (pending.size && timer === undefined) timer = setTimeout(announce, 80);
    },
    clear() {
      clearTimeout(timer);
      timer = undefined;
      previous = undefined;
      pending.clear();
      status.replaceChildren();
      status.remove();
    }
  };
}

export function mountTransferQueue(
  host: HTMLElement,
  options: TransferQueueOptions
) {
  const { el } = createControlElements(host.ownerDocument);
  const bindRef = createRefBinding<HTMLDivElement>();
  const root = el('div');
  const header = el('div', 'kit95-transfer-queue__header');
  header.setAttribute('aria-hidden', 'true');
  for (const name of ['File', 'Progress', 'State', 'Action'])
    header.append(el('span', '', name));
  const empty = el(
    'div',
    'kit95-transfer-queue__empty',
    'No files in the transfer queue yet.'
  );
  const list = el('ul');
  list.tabIndex = -1;
  root.append(header, list);
  const status = el('div');
  status.role = 'status';
  status.setAttribute('aria-atomic', 'true');
  const batch = batchStatus(status);
  let current = options;
  let destroyed = false;

  function createRow(id: string) {
    const row = el('li');
    const select = el('button');
    select.type = 'button';
    select.onclick = () => current.onSelectItem?.(id);
    select.dataset['name'] = '';
    const check = el('span');
    check.setAttribute('aria-hidden', 'true');
    select.append(check);
    const plain = el('span');
    plain.dataset['name'] = '';
    plain.tabIndex = -1;
    const filename = el('bdi');
    const track = el('div', 'kit95-transfer-queue__progress');
    const progress = el('progress');
    progress.max = 100;
    const meter = el('div', 'kit95-transfer-queue__meter');
    meter.setAttribute('aria-hidden', 'true');
    const segments = Array.from({ length: 8 }, () => el('span'));
    meter.append(...segments);
    const amount = el('span');
    amount.setAttribute('aria-hidden', 'true');
    track.append(progress, meter, amount);
    const state = el('span');
    const actions = el('div', 'kit95-transfer-queue__actions');
    const buttons = new Map<TransferAction, HTMLButtonElement>();
    const error = el('div', 'kit95-transfer-queue__error');
    const alert = el('span', '', '!');
    alert.setAttribute('aria-hidden', 'true');
    const reason = el('bdi');
    error.append(alert, reason);
    row.append(plain, track, state, actions);

    let previous: TransferItem | undefined;
    let previousPause: boolean | undefined;
    function render(item: TransferItem) {
      const selected = current.selectedId === id;
      const name = current.onSelectItem ? select : plain;
      // Queue snapshots keep unaffected rows when a single upload advances.
      if (
        sameTransfer(previous, item) &&
        previousPause === current.supportsPause &&
        selected === row.hasAttribute('data-selected') &&
        row.firstChild === name
      )
        return;
      previous = rowSnapshot(item);
      previousPause = current.supportsPause;
      row.dataset['phase'] = item.phase;
      if (selected) row.dataset['selected'] = 'true';
      else row.removeAttribute('data-selected');
      if (row.firstChild !== name) row.firstChild?.replaceWith(name);
      if (filename.parentNode !== name) name.append(filename);
      setText(filename, item.name);
      select.setAttribute('aria-pressed', String(selected));
      setText(check, selected ? '✓' : '');
      setText(state, getPhaseStatusText(item));
      const percent = getPercent(item);
      progress.setAttribute('aria-label', 'Upload progress for ' + item.name);
      if (percent === null) progress.removeAttribute('value');
      else progress.value = percent;
      setText(amount, percent === null ? '…' : percent + '%');
      segments.forEach((segment, index) => {
        const filled =
          percent === null
            ? index >= 2 && index <= 4
            : index < Math.round((percent * segments.length) / 100);
        if (filled) segment.setAttribute('data-filled', 'true');
        else segment.removeAttribute('data-filled');
      });

      const available = getAvailableActions(item, {
        supportsPause: current.supportsPause ?? false
      });
      for (const [action, button] of buttons) {
        if (available.includes(action)) continue;
        button.onclick = null;
        button.remove();
        buttons.delete(action);
      }
      available.forEach((action, index) => {
        let button = buttons.get(action);
        if (!button) {
          button = el('button', '', labels[action]);
          button.type = 'button';
          button.dataset['action'] = action;
          button.onclick = () => current.onAction(id, action);
          buttons.set(action, button);
        }
        button.setAttribute('aria-label', labels[action] + ' ' + item.name);
        const before = actions.children.item(index);
        if (before !== button) actions.insertBefore(button, before);
      });
      if (item.phase === 'failed' && item.error) {
        setText(reason, item.error);
        if (!error.parentNode) row.append(error);
      } else error.remove();
    }

    return {
      row,
      render,
      destroy() {
        select.onclick = null;
        for (const button of buttons.values()) button.onclick = null;
        row.remove();
      }
    };
  }
  const rows = new Map<string, ReturnType<typeof createRow>>();

  function renderOptions(next: TransferQueueOptions) {
    if (destroyed) return;
    const items = next.items ?? [];
    const retained = new Set(items.map(item => item.id));
    if (retained.size !== items.length)
      throw new Error('Each transfer needs a unique id.');
    current = next;
    const active = list.querySelector<HTMLElement>(':focus');
    const focusedRow = active?.closest('li');
    const index = focusedRow
      ? Array.from(list.children).indexOf(focusedRow)
      : -1;
    frame(root, 'kit95-transfer-queue', next);
    list.setAttribute('aria-label', next.ariaLabel ?? 'Transfer queue');
    if (!items.length && !empty.parentNode) list.before(empty);
    if (items.length) empty.remove();

    for (const [id, record] of rows) {
      if (retained.has(id)) continue;
      record.destroy();
      rows.delete(id);
    }
    let before = list.firstElementChild;
    for (const item of items) {
      const record = rows.get(item.id) ?? createRow(item.id);
      rows.set(item.id, record);
      record.render(item);
      if (before === record.row) before = record.row.nextElementSibling;
      else list.insertBefore(record.row, before);
    }
    if (next.announceInternally === false) batch.clear();
    else {
      if (!status.parentNode) root.append(status);
      batch.update(items);
    }
    if (!active || active.matches(':focus')) return;
    if (list.contains(active)) active.focus();
    else if (focusedRow && list.contains(focusedRow)) {
      focusedRow.querySelector<HTMLElement>('[data-name]')?.focus();
    } else {
      const remaining = Array.from(list.children);
      const candidates = [
        ...remaining.slice(index),
        ...remaining.slice(0, index).reverse()
      ];
      for (const row of candidates) {
        const action = row.querySelector<HTMLButtonElement>('[data-action]');
        if (action) {
          action.focus();
          return;
        }
      }
      const picker = next.browseFocusRef?.current ?? next.browseFocus;
      if (picker?.isConnected && !picker.matches(':disabled')) picker.focus();
      else list.focus();
    }
  }

  function update(next: TransferQueueOptions) {
    renderOptions(next);
    if (!destroyed && current === next) bindRef(next.ref, root);
  }

  renderOptions(options);
  host.append(root);
  bindRef(options.ref, root);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      bindRef();
      batch.clear();
      for (const record of rows.values()) record.destroy();
      rows.clear();
      root.remove();
    }
  };
}
