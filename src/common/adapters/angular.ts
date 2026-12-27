import {
  afterRenderEffect,
  DestroyRef,
  inject,
  untracked,
  type ElementRef,
  type Signal
} from '@angular/core';

import type { MountControl, MountedControl } from './control';

export type ControlHost = Signal<ElementRef<HTMLElement> | undefined>;

// A conditional view can replace its element without destroying its component.
export function angularControl<Options>(mount: MountControl<Options>) {
  return (host: ControlHost, options: () => Options): void => {
    let element: HTMLElement | undefined;
    let control: MountedControl<Options> | undefined;
    inject(DestroyRef).onDestroy(() => control?.destroy());
    afterRenderEffect(() => {
      const next = host()?.nativeElement;
      if (next !== element) {
        untracked(() => control?.destroy());
        control = undefined;
        element = next;
      }
      if (!next) return;
      const snapshot = options();
      untracked(() => {
        if (control) control.update(snapshot);
        else control = mount(next, snapshot);
      });
    });
  };
}
