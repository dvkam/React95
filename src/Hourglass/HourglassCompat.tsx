import { createLayoutCompat } from '../common/layoutCompat';
import {
  HOURGLASS_CLASS_NAME,
  Hourglass as BaseHourglass,
  type HourglassProps
} from './Hourglass';

import hourglassCss from './Hourglass.css?raw';

// Keep the original root ref type for callers that pass a span ref.
const Hourglass = /* @__PURE__ */ createLayoutCompat<
  HTMLSpanElement,
  HourglassProps
>({
  Component: BaseHourglass,
  rawCss: hourglassCss,
  className: HOURGLASS_CLASS_NAME,
  displayName: 'Hourglass'
});

export { HOURGLASS_CLASS_NAME, Hourglass, type HourglassProps };
