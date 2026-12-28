import {
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type ButtonOptions = ContainerOptions & {
  active?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  primary?: boolean;
  size?: 'sm' | 'md' | 'lg';
  square?: boolean;
  variant?: 'default' | 'raised' | 'flat' | 'thin' | 'menu';
  type?: 'button' | 'submit' | 'reset';
  name?: string;
  form?: string;
  value?: string | number;
  href?: string;
  target?: string;
  rel?: string;
};

export function mountButton(host: HTMLElement, options: ButtonOptions = {}) {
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
      attribute(root, 'target', next.target);
      attribute(root, 'rel', next.rel);
      attribute(root, 'href', next.disabled ? undefined : next.href);
      root.toggleAttribute('disabled', native && Boolean(next.disabled));
      if (next.disabled) {
        if (!native) attribute(root, 'aria-disabled', true);
        root.onclick = event => event.preventDefault();
      }
      setChildren(root, next.children);
    }
  );
}
