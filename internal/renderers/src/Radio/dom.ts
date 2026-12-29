import type { MountedControl } from '../common/adapters/control';
import { mountChoice, type ChoiceOptions } from '../common/nativeChoice';

export type RadioOptions = ChoiceOptions & {
  value?: number | string | boolean;
};

export function mountRadio(
  host: HTMLElement,
  options: RadioOptions = {}
): MountedControl<RadioOptions> {
  return mountChoice(host, options, 'radio');
}
