export type TransferPhase =
  | 'queued'
  | 'sending-unknown'
  | 'sending'
  | 'paused'
  | 'processing'
  | 'failed'
  | 'complete';

export type TransferAction =
  | 'remove'
  | 'cancel'
  | 'pause'
  | 'resume'
  | 'retry'
  | 'open';

export type TransferItem = Readonly<{
  id: string;
  attemptId: number;
  name: string;
  size?: number;
  phase: TransferPhase;
  sent?: number;
  total?: number;
  error?: string;
  destinationLabel?: string;
  actions?: readonly TransferAction[];
}>;

export type TransferAttemptEvent =
  | {
      type: 'progress';
      sent: number;
      total?: number;
    }
  | {
      type: 'processing';
      total?: number;
    }
  | {
      type: 'complete';
      destinationLabel?: string;
    }
  | {
      type: 'failed';
      error: string;
    };

export type BatchSummary = {
  total: number;
  uploaded: number;
  failed: number;
  active: number;
  queued: number;
  primaryText: string;
  secondaryText: string;
};

export function getAvailableActions(
  item: TransferItem,
  options?: { supportsPause?: boolean }
): readonly TransferAction[] {
  if (item.actions) return item.actions;
  switch (item.phase) {
    case 'queued':
      return ['remove'];
    case 'sending-unknown':
      return ['cancel'];
    case 'sending':
      return options?.supportsPause ? ['pause', 'cancel'] : ['cancel'];
    case 'paused':
      return ['resume', 'cancel'];
    case 'processing':
      return [];
    case 'failed':
      return ['retry', 'remove'];
    case 'complete':
      return item.destinationLabel ? ['open'] : [];
  }
}

export function getPercent(item: TransferItem): number | null {
  if (item.phase === 'complete' || item.phase === 'processing') {
    return 100;
  }
  if (item.phase === 'sending-unknown') {
    return null;
  }
  if (
    typeof item.sent === 'number' &&
    typeof item.total === 'number' &&
    item.total > 0
  ) {
    return Math.max(
      0,
      Math.min(100, Math.round((item.sent / item.total) * 100))
    );
  }
  if (item.phase === 'queued') {
    return 0;
  }
  return null;
}

export function getPhaseStatusText(item: TransferItem): string {
  const percent = getPercent(item);
  switch (item.phase) {
    case 'queued':
      return 'Waiting to start';
    case 'sending-unknown':
      return 'Waiting for server';
    case 'sending':
      return percent !== null ? `${percent}% sent` : 'Sending…';
    case 'paused':
      return percent !== null ? `Paused at ${percent}%` : 'Paused';
    case 'processing':
      return 'Sent. Verifying file…';
    case 'failed':
      return 'Failed';
    case 'complete':
      return 'Uploaded';
  }
}

export function getBatchSummary(items: readonly TransferItem[]): BatchSummary {
  const total = items.length;
  let uploaded = 0;
  let failed = 0;
  let active = 0;
  let queued = 0;

  for (const item of items) {
    if (item.phase === 'complete') uploaded += 1;
    else if (item.phase === 'failed') failed += 1;
    else if (item.phase === 'queued') queued += 1;
    else active += 1;
  }

  const primaryText =
    total === 0 ? 'No files in queue' : `${uploaded} of ${total} uploaded`;

  let secondaryText: string;
  if (total === 0) {
    secondaryText = 'Ready for files';
  } else if (failed > 0) {
    secondaryText =
      failed === 1 ? '1 needs attention' : `${failed} need attention`;
  } else if (active > 0) {
    secondaryText = `${active} uploading`;
  } else if (queued > 0) {
    secondaryText = `${queued} waiting`;
  } else {
    secondaryText = 'All files uploaded';
  }

  return {
    total,
    uploaded,
    failed,
    active,
    queued,
    primaryText,
    secondaryText
  };
}

export function coalesceBatchAnnouncement(
  outcomes: readonly { name: string; outcome: 'uploaded' | 'failed' }[],
  summary: BatchSummary
): string {
  if (outcomes.length === 0) return '';
  const uploadedNames = outcomes
    .filter(o => o.outcome === 'uploaded')
    .map(o => o.name);
  const failedNames = outcomes
    .filter(o => o.outcome === 'failed')
    .map(o => o.name);

  const parts: string[] = [];
  if (uploadedNames.length === 1) {
    parts.push(`${uploadedNames[0]} uploaded.`);
  } else if (uploadedNames.length > 1) {
    parts.push(`${uploadedNames.length} files uploaded.`);
  }

  if (failedNames.length === 1) {
    parts.push(`${failedNames[0]} failed.`);
  } else if (failedNames.length > 1) {
    parts.push(`${failedNames.length} files failed.`);
  }

  parts.push(`${summary.primaryText}.`);
  if (summary.failed > 0) {
    parts.push(`${summary.secondaryText}.`);
  }
  return parts.join(' ');
}

export type TransferAttempt = {
  readonly item: TransferItem;
  readonly signal: AbortSignal;
  /** False means the attempt ended or the event cannot follow its current state. */
  readonly report: (event: TransferAttemptEvent) => boolean;
};

function update(
  item: TransferItem,
  event: TransferAttemptEvent
): TransferItem | null {
  switch (event.type) {
    case 'progress': {
      if (
        item.phase === 'processing' ||
        !Number.isFinite(event.sent) ||
        event.sent < (item.sent ?? 0)
      )
        return null;
      const total = event.total ?? item.total;
      if (
        total !== undefined &&
        (!Number.isFinite(total) || total < event.sent)
      )
        return null;
      return {
        ...item,
        phase: total ? 'sending' : 'sending-unknown',
        sent: event.sent,
        ...(total !== undefined && { total })
      };
    }
    case 'processing': {
      if (item.phase === 'processing') return null;
      const total = event.total ?? item.total;
      if (
        total !== undefined &&
        (!Number.isFinite(total) || total < (item.sent ?? 0))
      )
        return null;
      return {
        ...item,
        phase: 'processing',
        ...(total !== undefined && { total, sent: total })
      };
    }
    case 'failed':
      return { ...item, phase: 'failed', error: event.error };
    case 'complete':
      return {
        ...item,
        phase: 'complete',
        ...(item.total !== undefined && { sent: item.total }),
        ...(event.destinationLabel && {
          destinationLabel: event.destinationLabel
        })
      };
  }
}

/** The host keeps the files and starts its own transport with the returned signal. */
export function createTransferQueue(initial: readonly TransferItem[] = []) {
  function copyRows(rows: readonly TransferItem[]) {
    if (new Set(rows.map(item => item.id)).size !== rows.length)
      throw new Error('Each transfer needs a unique id.');
    return [...rows];
  }
  let items: readonly TransferItem[] = copyRows(initial);
  let nextId = 0;
  const listeners = new Set<() => void>();
  const active = new Map<
    string,
    { attempt: TransferAttempt; controller: AbortController }
  >();

  function publish(next: readonly TransferItem[]) {
    items = next;
    for (const listener of listeners) listener();
  }

  function replace(next: TransferItem) {
    publish(items.map(item => (item.id === next.id ? next : item)));
  }

  function enqueue(
    files: readonly Pick<File, 'name' | 'size'>[]
  ): TransferItem[] {
    const ids = new Set(items.map(item => item.id));
    const added = files.map(({ name, size }): TransferItem => {
      let id;
      do {
        id = `transfer-${++nextId}`;
      } while (ids.has(id));
      return {
        id,
        name,
        size,
        phase: 'queued',
        attemptId: 1,
        sent: 0,
        ...(size > 0 && { total: size })
      };
    });
    publish([...items, ...added]);
    return added;
  }

  function start(
    id: string,
    options?: { unknownTotal?: boolean }
  ): TransferAttempt | null {
    const row = items.find(item => item.id === id);
    if (!row || (row.phase !== 'queued' && row.phase !== 'failed')) return null;
    const total = options?.unknownTotal ? undefined : (row.total ?? row.size);
    const item: TransferItem = {
      id,
      name: row.name,
      attemptId: row.attemptId + (row.phase === 'failed' ? 1 : 0),
      phase: total ? 'sending' : 'sending-unknown',
      sent: 0,
      ...(row.size !== undefined && { size: row.size }),
      ...(total && { total })
    };
    const controller = new AbortController();
    const attempt: TransferAttempt = {
      item,
      signal: controller.signal,
      report(event) {
        // Identity also rejects a late response after a reset reuses the same IDs.
        if (active.get(id)?.attempt !== attempt) return false;
        const current = items.find(row => row.id === id);
        if (!current) return false;
        const next = update(current, event);
        if (!next) return false;
        if (event.type === 'complete' || event.type === 'failed')
          active.delete(id);
        replace(next);
        return true;
      }
    };
    active.set(id, { attempt, controller });
    replace(item);
    return attempt;
  }

  function cancel(id: string): boolean {
    const row = items.find(item => item.id === id);
    const entry = active.get(id);
    if (!row || !entry || row.phase === 'processing') return false;
    active.delete(id);
    replace({ ...row, phase: 'failed', error: 'Upload cancelled.' });
    entry.controller.abort();
    return true;
  }

  function remove(id: string) {
    const entry = active.get(id);
    active.delete(id);
    publish(items.filter(item => item.id !== id));
    entry?.controller.abort();
  }

  function reset(next: readonly TransferItem[] = []) {
    const replacement = copyRows(next);
    const pending = Array.from(active.values());
    active.clear();
    publish(replacement);
    for (const entry of pending) entry.controller.abort();
  }

  return {
    enqueue,
    start,
    cancel,
    remove,
    reset,
    activeAttempt: (id: string) => active.get(id)?.attempt,
    getSnapshot: () => items,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
