import { fromAction } from 'svelte/attachments';

import {
  mountWindow,
  mountWindowHeader,
  mountWindowContent,
  type WindowOptions,
  type WindowHeaderOptions,
  type WindowContentOptions
} from './dom';
export type {
  WindowOptions,
  WindowHeaderOptions,
  WindowContentOptions
} from './dom';
export function attachWindow(options: () => WindowOptions) {
  return fromAction(mountWindow, options);
}

export function attachWindowHeader(options: () => WindowHeaderOptions) {
  return fromAction(mountWindowHeader, options);
}

export function attachWindowContent(options: () => WindowContentOptions) {
  return fromAction(mountWindowContent, options);
}
