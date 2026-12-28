export type PickerFieldOptions = {
  id?: string;
  name?: string;
  form?: string;
  disabled?: boolean;
  dir?: 'ltr' | 'rtl' | 'auto';
  variant?: 'default' | 'flat';
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
};

export function attribute(node: HTMLElement, name: string, value?: string) {
  if (value === undefined) node.removeAttribute(name);
  else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

export function updateField(
  root: HTMLElement,
  input: HTMLInputElement,
  options: PickerFieldOptions,
  control: HTMLElement = input
) {
  attribute(root, 'dir', options.dir);
  root.setAttribute('data-variant', options.variant ?? 'default');
  root.toggleAttribute('data-disabled', Boolean(options.disabled));
  input.toggleAttribute('disabled', Boolean(options.disabled));
  attribute(input, 'form', options.form);
  attribute(input, 'name', options.name);
  attribute(control, 'id', options.id);
  attribute(control, 'aria-label', options.ariaLabel);
  attribute(control, 'aria-labelledby', options.ariaLabelledBy);
  attribute(control, 'aria-describedby', options.ariaDescribedBy);
}
