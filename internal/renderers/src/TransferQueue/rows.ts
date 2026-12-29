import type { TransferItem } from './core';

// A caller can reuse a mutable actions array. Save the contents of the
// last render so an edit to that array cannot change both sides of the check.
export function rowSnapshot(item: TransferItem): TransferItem {
  // TransferItem is structural. Its properties can be prototype getters.
  const {
    id,
    attemptId,
    phase,
    name,
    size,
    sent,
    total,
    error,
    destinationLabel,
    actions
  } = item;
  return {
    id,
    attemptId,
    phase,
    name,
    ...(size !== undefined && { size }),
    ...(sent !== undefined && { sent }),
    ...(total !== undefined && { total }),
    ...(error !== undefined && { error }),
    ...(destinationLabel !== undefined && { destinationLabel }),
    ...(actions && { actions: actions.slice() })
  };
}

// Some upload services publish a fresh snapshot of every file on each tick.
// Compare the readonly data without assuming an action list keeps its identity.
export function sameTransfer(
  previous: TransferItem | undefined,
  item: TransferItem
) {
  if (!previous) return false;
  const actions = previous.actions;
  const next = item.actions;
  return (
    previous.id === item.id &&
    previous.attemptId === item.attemptId &&
    previous.phase === item.phase &&
    previous.sent === item.sent &&
    previous.total === item.total &&
    previous.name === item.name &&
    previous.size === item.size &&
    previous.error === item.error &&
    previous.destinationLabel === item.destinationLabel &&
    (actions === next ||
      (actions !== undefined &&
        next !== undefined &&
        actions.length === next.length &&
        actions.every((action, index) => action === next[index])))
  );
}

const fullMeter = Array<boolean>(8).fill(true);
const unknownMeter = [false, false, true, true, true];

// The grid reserves all eight columns. Omit empty cells after the last block.
export function meterSegments(percent: number | null): readonly boolean[] {
  return percent === null
    ? unknownMeter
    : fullMeter.slice(0, Math.round((percent * fullMeter.length) / 100));
}

// Progress updates have no outcomes to announce. Index prior attempts only
// when the snapshot contains a completed or failed transfer.
export function collectOutcomes(
  previous: readonly TransferItem[] | undefined,
  items: readonly TransferItem[],
  pending: Map<string, TransferItem>
) {
  if (!previous || previous === items) return;
  let old: Map<string, TransferItem> | undefined;
  for (const item of items) {
    if (item.phase !== 'complete' && item.phase !== 'failed') continue;
    old ??= new Map(previous.map(file => [file.id, file]));
    const last = old.get(item.id);
    if (last?.phase !== item.phase || last.attemptId !== item.attemptId)
      pending.set(item.id, item);
  }
}
