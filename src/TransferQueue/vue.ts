import { vueControl } from '../common/adapters/vue';
import { mountTransferQueue } from './dom';

export type {
  TransferQueueOptions,
  TransferAction,
  TransferItem,
  TransferPhase,
  TransferAttempt,
  TransferAttemptEvent
} from './dom';
export const TransferQueue = /* @__PURE__ */ vueControl(
  'TransferQueue',
  mountTransferQueue
);
