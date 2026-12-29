import { angularControl } from '../common/adapters/angular';
import { mountTransferQueue } from './dom';

export type {
  TransferQueueOptions,
  TransferAction,
  TransferItem,
  TransferPhase,
  TransferAttempt,
  TransferAttemptEvent
} from './dom';
export const connectTransferQueue =
  /* @__PURE__ */ angularControl(mountTransferQueue);
