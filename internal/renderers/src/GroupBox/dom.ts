import {
  asChildren,
  attribute,
  mountContainer,
  setChildren,
  type ContainerOptions
} from '../common/native';

export type GroupBoxOptions = ContainerOptions & {
  label?: ContainerOptions['children'] | false | null;
  variant?: 'default' | 'flat';
  disabled?: boolean;
  form?: string;
  name?: string;
};

export function mountGroupBox(
  host: HTMLElement,
  options: GroupBoxOptions = {}
) {
  const legend = host.ownerDocument.createElement('legend');
  legend.className = 'kit95-groupbox-legend';
  return mountContainer(
    host,
    options,
    'fieldset',
    'kit95-groupbox',
    (root, next) => {
      const { label, disabled = false } = next;
      attribute(root, 'data-variant', next.variant ?? 'default');
      attribute(root, 'aria-disabled', next['aria-disabled'] ?? disabled);
      attribute(root, 'name', next.name);
      attribute(root, 'form', next.form);
      root.toggleAttribute('data-disabled', disabled);
      root.toggleAttribute(
        'disabled',
        disabled && root.localName === 'fieldset'
      );
      if (label == null || label === '' || label === false) {
        legend.remove();
        setChildren(root, next.children);
      } else {
        setChildren(legend, label);
        setChildren(root, [legend, ...asChildren(next.children)]);
      }
    }
  );
}
