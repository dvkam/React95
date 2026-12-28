import { createControlElements } from '../common/controlElements';
import { attribute, frame } from '../common/native';
import type { PickerFieldOptions } from '../common/pickerFields';
import { getSize } from '../common/utils';
import type { SelectOption } from './core';

export type FrameOptions = PickerFieldOptions & {
  shadow?: boolean;
  width?: string | number;
};

export type SelectFieldOptions<T> = FrameOptions & {
  defaultValue?: T;
  value?: T;
  readOnly?: boolean;
  onChange?: (option: SelectOption<T>, event: Event) => void;
};

export function createSelectFrame(
  host: HTMLElement,
  native: boolean,
  existing?: HTMLDivElement
) {
  const { el } = createControlElements(host.ownerDocument);
  const root = existing ?? el('div');
  root.toggleAttribute('data-native', native);
  const arrow =
    existing?.querySelector<HTMLDivElement>(
      ':scope > .kit95-select__trigger > .kit95-select__button'
    ) ?? el('div', 'kit95-button kit95-select__button');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.dataset['size'] = 'md';
  if (!existing) arrow.append(el('span', 'kit95-select__icon'));

  function render(options: FrameOptions) {
    frame(root, 'kit95-select', options);
    if (options.width !== undefined) root.style.width = getSize(options.width);
    attribute(root, 'dir', options.dir);
    attribute(root, 'data-variant', options.variant ?? 'default');
    attribute(
      root,
      'data-shadow',
      (options.shadow ?? !native) ? undefined : false
    );
    root.toggleAttribute('data-disabled', Boolean(options.disabled));
    arrow.toggleAttribute('data-disabled', Boolean(options.disabled));
    arrow.dataset['variant'] = options.variant === 'flat' ? 'flat' : 'raised';
  }
  return { root, arrow, render };
}
