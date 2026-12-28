import { angularControl } from '../common/adapters/angular';
import { mountTransferQueue } from './dom';

export type { TransferQueueOptions } from './dom';
export const connectTransferQueue =
  /* @__PURE__ */ angularControl(mountTransferQueue);
