import { createEffect, onCleanup, type Accessor } from 'solid-js';

import type { MountControl, MountedControl } from './control';

export function solidControl<Options>(mount: MountControl<Options>) {
  return (options: Accessor<Options>) => (host: HTMLElement) => {
    let control: MountedControl<Options> | undefined;
    createEffect(options, snapshot => {
      if (control) control.update(snapshot);
      else control = mount(host, snapshot);
    });
    onCleanup(() => control?.destroy());
  };
}
