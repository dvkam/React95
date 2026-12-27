import { createLayoutCompat } from '../common/layoutCompat';
import {
  MONITOR_CLASS_NAME,
  Monitor as BaseMonitor,
  type MonitorProps
} from './Monitor';

import monitorCss from './Monitor.css?raw';

const Monitor = /* @__PURE__ */ createLayoutCompat<
  HTMLDivElement,
  MonitorProps
>({
  Component: BaseMonitor,
  rawCss: monitorCss,
  className: MONITOR_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'material'
  ],
  displayName: 'Monitor'
});

export { MONITOR_CLASS_NAME, Monitor, type MonitorProps };
