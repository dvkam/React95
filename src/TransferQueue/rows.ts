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
