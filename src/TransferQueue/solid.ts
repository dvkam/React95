import { solidControl } from '../common/adapters/solid';
import { mountTransferQueue } from './dom';

export type { TransferQueueOptions } from './dom';
export const createTransferQueue =
  /* @__PURE__ */ solidControl(mountTransferQueue);
