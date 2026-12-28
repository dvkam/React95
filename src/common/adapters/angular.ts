import {
  afterRenderEffect,
  computed,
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

// A second key can arrive before afterRenderEffect. Read the parent's accepted
// value after its callback, then skip the duplicate scheduled update.
export function angularEventControl<
  Key extends string,
  Options extends Partial<Record<Key, (...args: never[]) => void>>
>(
  mount: MountControl<Options>,
  event: Key | ((current: Options) => Key | undefined)
) {
  function bind(current: Options, refresh: () => void) {
    const key = typeof event === 'function' ? event(current) : event;
    if (key === undefined) return current;
    return {
      ...current,
      [key](...args: never[]) {
        current[key]?.(...args);
        refresh();
      }
    };
  }
  return (host: ControlHost, options: () => Options): void => {
    const read = () => ({ ...options() });
    let snapshot = computed(read);
    angularControl<Options>((element, initial) => {
      let current = initial;
      let destroyed = false;
      const control = mount(element, bind(initial, refresh));
      function update(next: Options) {
        if (current === next) return;
        current = next;
        control.update(bind(next, refresh));
      }
      function refresh() {
        untracked(() => {
          if (!destroyed && host()?.nativeElement === element)
            update(snapshot());
        });
      }
      return {
        update,
        destroy() {
          destroyed = true;
          control.destroy();
          snapshot = computed(read);
        }
      };
    })(host, () => snapshot());
  };
}
