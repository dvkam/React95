import {
  getContrastRatio,
  getReadableSelectedColors,
  type Theme
} from '../themes';

export type FileRejection = {
  id: string;
  name: string;
  size: number;
  reason: string;
};

export type FileValidationOptions = {
  accept?: readonly string[];
  maxBytes?: number;
  multiple?: boolean;
  existingNames?: readonly string[];
  allowDuplicates?: boolean;
  validate?: (file: File) => string | null | undefined;
};

export type FilePickResult = {
  accepted: File[];
  rejected: FileRejection[];
  summary: string;
};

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

export type TransferItem = {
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
};

export type TransferAttemptEvent =
  | {
      type: 'progress';
      id: string;
      attemptId: number;
      sent: number;
      total?: number;
    }
  | {
      type: 'processing';
      id: string;
      attemptId: number;
      total?: number;
    }
  | {
      type: 'complete';
      id: string;
      attemptId: number;
      destinationLabel?: string;
    }
  | {
      type: 'failed';
      id: string;
      attemptId: number;
      error: string;
      sent?: number;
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

export type TransferThemeTokens = {
  shellBg: string;
  shellFg: string;
  wellBg: string;
  wellFg: string;
  selectedBg: string;
  selectedFg: string;
  selectedFocusOutline: string;
  focusOutline: string;
  progressFill: string;
  progressBorder: string;
  progressTrackBg: string;
  errorFg: string;
  mutedFg: string;
  borderLight: string;
  borderDark: string;
  borderLightest: string;
  borderDarkest: string;
};

export const DEFAULT_ACCEPT = [
  '.png',
  '.pdf',
  'image/png',
  'application/pdf'
] as const;

export const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;

const NUMBER_WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten'
] as const;

export function formatByteSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024);
    const formatted = Number.isInteger(mb)
      ? String(mb)
      : mb.toFixed(1).replace(/\.0$/, '');
    return `${formatted} MB`;
  }
  if (bytes >= 1024) {
    const kb = Math.round(bytes / 1024);
    return `${kb} KB`;
  }
  return `${bytes} B`;
}

function formatSpokenCount(count: number): string {
  return NUMBER_WORDS[count] ?? String(count);
}

export function formatPickSummary(
  acceptedCount: number,
  rejectedCount: number
): string {
  const parts: string[] = [];
  if (acceptedCount > 0) {
    parts.push(
      `${formatSpokenCount(acceptedCount)} ${acceptedCount === 1 ? 'file' : 'files'} added.`
    );
  }
  if (rejectedCount > 0) {
    parts.push(`${formatSpokenCount(rejectedCount)} rejected.`);
  }
  return parts.join(' ');
}

function getFileExtension(name: string): string {
  const dotIndex = name.lastIndexOf('.');
  if (dotIndex <= 0) return '';
  return name.slice(dotIndex).toLowerCase();
}

export function matchesAccept(
  file: Pick<File, 'name' | 'type'>,
  accept?: readonly string[]
): boolean {
  if (!accept || accept.length === 0) return true;
  const ext = getFileExtension(file.name);
  const mime = file.type.toLowerCase();

  for (const rawToken of accept) {
    const token = rawToken.trim().toLowerCase();
    if (!token) continue;
    if (token.startsWith('.')) {
      if (ext === token) return true;
    } else if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1);
      if (mime.startsWith(prefix)) return true;
    } else if (mime === token) {
      return true;
    }
  }
  return false;
}

function describeAcceptedFormats(accept?: readonly string[]): string {
  if (!accept || accept.length === 0) return 'file';
  const labels: string[] = [];
  for (const token of accept) {
    const normalized = token.trim().toLowerCase();
    if (normalized === '.png' || normalized === 'image/png') {
      if (!labels.includes('PNG')) labels.push('PNG');
    } else if (normalized === '.pdf' || normalized === 'application/pdf') {
      if (!labels.includes('PDF')) labels.push('PDF');
    } else if (normalized.startsWith('.')) {
      const upper = normalized.slice(1).toUpperCase();
      if (!labels.includes(upper)) labels.push(upper);
    }
  }
  if (labels.length === 0) return 'supported file';
  if (labels.length === 1) return labels[0] ?? 'file';
  return `${labels.slice(0, -1).join(', ')} or ${labels[labels.length - 1]}`;
}

function describeFileKind(file: Pick<File, 'name' | 'type'>): string | null {
  const ext = getFileExtension(file.name);
  if (ext === '.pdf' || file.type === 'application/pdf') return 'PDF';
  if (ext === '.png' || file.type === 'image/png') return 'PNG';
  if (ext.length > 1) return ext.slice(1).toUpperCase();
  return null;
}

let rejectionCounter = 0;

export function validateFiles(
  files: readonly File[],
  options: FileValidationOptions = {}
): FilePickResult {
  const {
    accept = DEFAULT_ACCEPT,
    maxBytes = DEFAULT_MAX_BYTES,
    multiple = true,
    existingNames = [],
    allowDuplicates = false,
    validate
  } = options;

  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  const seenNames = new Set(existingNames.map(name => name.toLowerCase()));
  const allowedLabel = describeAcceptedFormats(accept);

  for (const file of files) {
    const makeRejection = (reason: string): FileRejection => {
      rejectionCounter += 1;
      return {
        id: `rej-${rejectionCounter}-${file.name}`,
        name: file.name,
        size: file.size,
        reason
      };
    };

    if (!multiple && accepted.length >= 1) {
      rejected.push(makeRejection('Choose one file at a time.'));
      continue;
    }

    if (!matchesAccept(file, accept)) {
      rejected.push(
        makeRejection(
          `${file.name} is not a ${allowedLabel}. Choose a ${allowedLabel} file.`
        )
      );
      continue;
    }

    if (file.size > maxBytes) {
      const kind = describeFileKind(file) ?? allowedLabel;
      rejected.push(
        makeRejection(
          `${file.name} is ${formatByteSize(file.size)}. Choose a ${kind} of ${formatByteSize(maxBytes)} or less.`
        )
      );
      continue;
    }

    const lowerName = file.name.toLowerCase();
    if (!allowDuplicates && seenNames.has(lowerName)) {
      rejected.push(makeRejection(`${file.name} is already in the queue.`));
      continue;
    }

    const customError = validate?.(file);
    if (customError) {
      rejected.push(makeRejection(customError));
      continue;
    }

    seenNames.add(lowerName);
    accepted.push(file);
  }

  return {
    accepted,
    rejected,
    summary: formatPickSummary(accepted.length, rejected.length)
  };
}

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

export function createInitialTransferItems(): TransferItem[] {
  return [
    {
      id: 'tx-cover',
      attemptId: 1,
      name: 'cover.png',
      size: 2_400_000,
      phase: 'complete',
      sent: 2_400_000,
      total: 2_400_000,
      destinationLabel: 'Team / Artwork / cover.png'
    },
    {
      id: 'tx-proof',
      attemptId: 1,
      name: 'proof.pdf',
      size: 4_100_000,
      phase: 'complete',
      sent: 4_100_000,
      total: 4_100_000,
      destinationLabel: 'Team / Artwork / proof.pdf'
    },
    {
      id: 'tx-map',
      attemptId: 1,
      name: 'map.png',
      size: 6_000_000,
      phase: 'failed',
      sent: 2_280_000,
      total: 6_000_000,
      error: 'Connection lost. Check your connection.'
    }
  ];
}

export function enqueueTransferFiles(
  items: readonly TransferItem[],
  files: readonly File[],
  nextId: () => string
): { items: TransferItem[]; added: TransferItem[] } {
  const added: TransferItem[] = files.map(file => ({
    id: nextId(),
    attemptId: 1,
    name: file.name,
    size: file.size,
    phase: 'queued',
    sent: 0,
    ...(file.size > 0 && { total: file.size })
  }));
  return {
    items: [...items, ...added],
    added
  };
}

function withoutError(item: TransferItem): TransferItem {
  if (!('error' in item)) return item;
  const { error: _error, ...rest } = item;
  return rest;
}

export function startTransferAttempt(
  items: readonly TransferItem[],
  id: string,
  unknownTotal = false
): { items: TransferItem[]; started: TransferItem | null } {
  let started: TransferItem | null = null;
  const next = items.map(item => {
    if (item.id !== id) return item;
    if (item.phase !== 'queued' && item.phase !== 'failed') {
      return item;
    }
    const nextAttemptId =
      item.phase === 'failed' ? item.attemptId + 1 : item.attemptId;
    const updated: TransferItem = {
      ...withoutError(item),
      attemptId: nextAttemptId,
      phase: unknownTotal || !item.total ? 'sending-unknown' : 'sending',
      sent: 0
    };
    started = updated;
    return updated;
  });
  return { items: started ? next : [...items], started };
}

export function retryTransferItem(
  items: readonly TransferItem[],
  id: string,
  unknownTotal = false
): { items: TransferItem[]; retried: TransferItem | null } {
  let retried: TransferItem | null = null;
  const next = items.map(item => {
    if (item.id !== id || item.phase !== 'failed') return item;
    const updated: TransferItem = {
      ...withoutError(item),
      attemptId: item.attemptId + 1,
      phase: unknownTotal || !item.total ? 'sending-unknown' : 'sending',
      sent: 0
    };
    retried = updated;
    return updated;
  });
  return { items: retried ? next : [...items], retried };
}

export function pauseTransferItem(
  items: readonly TransferItem[],
  id: string
): TransferItem[] {
  return items.map(item =>
    item.id === id && item.phase === 'sending'
      ? { ...item, phase: 'paused' }
      : item
  );
}

export function resumeTransferItem(
  items: readonly TransferItem[],
  id: string
): { items: TransferItem[]; resumed: TransferItem | null } {
  let resumed: TransferItem | null = null;
  const next = items.map(item => {
    if (item.id !== id || item.phase !== 'paused') return item;
    const updated: TransferItem = {
      ...item,
      phase: item.total ? 'sending' : 'sending-unknown'
    };
    resumed = updated;
    return updated;
  });
  return { items: resumed ? next : [...items], resumed };
}

export function cancelTransferItem(
  items: readonly TransferItem[],
  id: string
): TransferItem[] {
  return items.map(item => {
    if (item.id !== id) return item;
    if (
      item.phase !== 'sending' &&
      item.phase !== 'sending-unknown' &&
      item.phase !== 'paused'
    ) {
      return item;
    }
    return {
      ...item,
      attemptId: item.attemptId + 1,
      phase: 'failed',
      error: 'Upload cancelled.'
    };
  });
}

export function removeTransferItem(
  items: readonly TransferItem[],
  id: string
): TransferItem[] {
  return items.filter(item => item.id !== id);
}

export function applyTransferEvent(
  items: readonly TransferItem[],
  event: TransferAttemptEvent
): { items: TransferItem[]; applied: boolean } {
  let applied = false;
  const next = items.map((item): TransferItem => {
    if (item.id !== event.id) return item;
    if (item.attemptId !== event.attemptId) {
      return item;
    }
    switch (event.type) {
      case 'progress': {
        if (
          item.phase !== 'sending' &&
          item.phase !== 'sending-unknown' &&
          item.phase !== 'queued'
        ) {
          return item;
        }
        applied = true;
        const nextTotal = event.total ?? item.total;
        return {
          ...withoutError(item),
          phase: nextTotal && nextTotal > 0 ? 'sending' : 'sending-unknown',
          sent: event.sent,
          ...(nextTotal !== undefined && { total: nextTotal })
        };
      }
      case 'processing': {
        if (item.phase !== 'sending' && item.phase !== 'sending-unknown') {
          return item;
        }
        applied = true;
        const finalTotal = event.total ?? item.total;
        return {
          ...withoutError(item),
          phase: 'processing',
          ...(finalTotal !== undefined && {
            sent: finalTotal,
            total: finalTotal
          })
        };
      }
      case 'complete': {
        if (
          item.phase !== 'sending' &&
          item.phase !== 'sending-unknown' &&
          item.phase !== 'processing'
        ) {
          return item;
        }
        applied = true;
        return {
          ...withoutError(item),
          phase: 'complete',
          ...(item.total !== undefined && { sent: item.total }),
          ...(event.destinationLabel !== undefined && {
            destinationLabel: event.destinationLabel
          })
        };
      }
      case 'failed': {
        if (
          item.phase !== 'sending' &&
          item.phase !== 'sending-unknown' &&
          item.phase !== 'processing' &&
          item.phase !== 'queued'
        ) {
          return item;
        }
        applied = true;
        return {
          ...item,
          phase: 'failed',
          ...(event.sent !== undefined && { sent: event.sent }),
          error: event.error
        };
      }
      default:
        return item;
    }
  });
  return { items: applied ? next : [...items], applied };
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
    secondaryText = `${failed} needs attention`;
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

function pickContrastingInk(
  bg: string,
  candidates: readonly string[],
  minRatio: number
): string {
  for (const candidate of candidates) {
    if (getContrastRatio(candidate, bg) >= minRatio) {
      return candidate;
    }
  }
  const whiteRatio = getContrastRatio('#ffffff', bg);
  const blackRatio = getContrastRatio('#000000', bg);
  return whiteRatio >= blackRatio ? '#ffffff' : '#000000';
}

export function getTransferThemeTokens(theme: Theme): TransferThemeTokens {
  const shellBg = theme.material;
  const shellFg = pickContrastingInk(
    shellBg,
    [theme.materialText, theme.canvasText, '#000000', '#ffffff'],
    4.5
  );

  const wellBg = theme.canvas;
  const wellFg = pickContrastingInk(
    wellBg,
    [theme.canvasText, theme.materialText, '#000000', '#ffffff'],
    4.5
  );

  const selected = getReadableSelectedColors(theme);
  const selectedFocusOutline = pickContrastingInk(
    selected.bg,
    [selected.fg, '#ffffff', '#000000'],
    3
  );
  const focusOutline = pickContrastingInk(
    wellBg,
    [theme.materialText, theme.canvasText, '#000000', '#ffffff'],
    3
  );

  const progressFill = pickContrastingInk(
    wellBg,
    [theme.progress, theme.focusSecondary, wellFg, '#ffffff', '#000000'],
    3
  );
  const progressBorder = pickContrastingInk(
    wellBg,
    [progressFill, wellFg, '#ffffff', '#000000'],
    3
  );

  const errorFg = pickContrastingInk(
    wellBg,
    ['#a60000', '#ff8a8a', wellFg],
    4.5
  );

  const mutedFg = pickContrastingInk(
    wellBg,
    [theme.materialTextDisabled, wellFg],
    4.5
  );

  return {
    shellBg,
    shellFg,
    wellBg,
    wellFg,
    selectedBg: selected.bg,
    selectedFg: selected.fg,
    selectedFocusOutline,
    focusOutline,
    progressFill,
    progressBorder,
    progressTrackBg: wellBg,
    errorFg,
    mutedFg,
    borderLight: theme.borderLight,
    borderDark: theme.borderDark,
    borderLightest: theme.borderLightest,
    borderDarkest: theme.borderDarkest
  };
}
