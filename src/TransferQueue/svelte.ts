import { fromAction } from 'svelte/attachments';

import { mountTransferQueue, type TransferQueueOptions } from './dom';

export type { TransferQueueOptions } from './dom';

export function attachTransferQueue(options: () => TransferQueueOptions) {
  return fromAction(mountTransferQueue, options);
}
