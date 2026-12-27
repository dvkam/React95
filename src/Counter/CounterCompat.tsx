import { createLayoutCompat } from '../common/layoutCompat';
import {
  COUNTER_CLASS_NAME,
  Counter as BaseCounter,
  type CounterProps
} from './Counter';

import counterCss from './Counter.css?raw';

const Counter = /* @__PURE__ */ createLayoutCompat<
  HTMLDivElement,
  CounterProps
>({
  Component: BaseCounter,
  rawCss: counterCss,
  className: COUNTER_CLASS_NAME,
  themeKeys: ['borderDark', 'borderLightest'],
  displayName: 'Counter'
});

export { COUNTER_CLASS_NAME, Counter, type CounterProps };
