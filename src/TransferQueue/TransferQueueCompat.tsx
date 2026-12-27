import { forwardRef } from 'react';

import { createScopedCompat } from '../common/compat';
import {
  TRANSFER_QUEUE_CLASS_NAME,
  TransferQueue as BaseTransferQueue,
  type TransferQueueProps
} from './TransferQueue';

import rawCss from './TransferQueue.css?raw';

export * from './TransferQueue';
const ThemedQueue = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  TransferQueueProps
>({
  Component: BaseTransferQueue,
  className: TRANSFER_QUEUE_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'material',
    'materialText',
    'canvas',
    'canvasText',
    'materialTextInvert',
    'hoverBackground',
    'progress'
  ],
  displayName: 'TransferQueue'
});

// Stylis in styled-components 5 strips @container rules. React 19 hoists and
// deduplicates this static sheet while the wrapper scopes theme variables.
export const TransferQueue = forwardRef<HTMLDivElement, TransferQueueProps>(
  function TransferQueue(props, ref) {
    return (
      <>
        <style href='kit95-transfer-queue' precedence='kit95'>
          {rawCss}
        </style>
        <ThemedQueue {...props} ref={ref} />
      </>
    );
  }
);
