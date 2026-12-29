import { claimControl, type HydrateOptions } from '../common/hydration';
import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';
import { linkAttributes, type LinkOptions } from '../common/nativeLink';

export type ButtonOptions = HydrateOptions &
  ContainerOptions &
  LinkOptions & {
    active?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    primary?: boolean;
    size?: 'sm' | 'md' | 'lg';
    square?: boolean;
    variant?: 'default' | 'raised' | 'flat' | 'thin' | 'menu';
    name?: string;
    form?: string;
    value?: string | number;
    formAction?: string;
    formEncType?: string;
    formMethod?: string;
    formNoValidate?: boolean;
    formTarget?: string;
  } & ({ type?: 'button' | 'submit' | 'reset' } | { as: 'a'; type?: string });

export function mountButton(host: HTMLElement, options: ButtonOptions = {}) {
  const claimed = claimControl(
    host,
    options,
    options.as ?? 'button',
    'kit95-button',
    node => options.id === undefined || node.id === options.id
  );
  return mountContainer(
    host,
    options,
    'button',
    'kit95-button',
    (node, next) => {
      const root = node;
      const native = root.localName === 'button';
      root.toggleAttribute('data-active', Boolean(next.active));
      root.toggleAttribute('data-disabled', Boolean(next.disabled));
      root.toggleAttribute('data-full-width', Boolean(next.fullWidth));
      root.toggleAttribute('data-primary', Boolean(next.primary));
      root.toggleAttribute('data-square', Boolean(next.square));
      attribute(root, 'data-size', next.size ?? 'md');
      attribute(root, 'data-variant', next.variant ?? 'default');
      attribute(root, 'type', next.type ?? (native ? 'button' : undefined));
      attribute(root, 'name', next.name);
      attribute(root, 'form', next.form);
      attribute(root, 'value', next.value);
      attribute(root, 'formaction', next.formAction);
      attribute(root, 'formenctype', next.formEncType);
      attribute(root, 'formmethod', next.formMethod);
      root.toggleAttribute('formnovalidate', Boolean(next.formNoValidate));
      attribute(root, 'formtarget', next.formTarget);
      linkAttributes(root, next, next.disabled);
      root.toggleAttribute('disabled', native && Boolean(next.disabled));
      if (next.disabled) {
        if (!native) attribute(root, 'aria-disabled', true);
        root.onclick = event => event.preventDefault();
      }
      setChildren(root, next.children ?? claimed?.children);
    },
    claimed
  );
}
