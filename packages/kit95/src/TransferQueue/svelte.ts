import { fromAction } from 'svelte/attachments';

import { mountTransferQueue, type TransferQueueOptions } from './dom';

export type {
  TransferQueueOptions,
  TransferAction,
  TransferItem,
  TransferPhase,
  TransferAttempt,
  TransferAttemptEvent
} from './dom';

export function attachTransferQueue(options: () => TransferQueueOptions) {
  return fromAction(mountTransferQueue, options);
}
