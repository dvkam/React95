import type { MountedControl } from '../common/adapters/control';
import { mountChoice, type ChoiceOptions } from '../common/nativeChoice';

export type CheckboxOptions = ChoiceOptions & {
  indeterminate?: boolean;
  value?: number | string;
};

export function mountCheckbox(
  host: HTMLElement,
  options: CheckboxOptions = {}
): MountedControl<CheckboxOptions> {
  return mountChoice(host, options, 'checkbox');
}
