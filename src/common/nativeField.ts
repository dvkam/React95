import { attribute, nativeAttributes, type NativeOptions } from './native';

export type FieldOptions = NativeOptions & {
  autoComplete?: string;
  disabled?: boolean;
  form?: string;
  name?: string;
  readOnly?: boolean;
  required?: boolean;
  variant?: 'default' | 'flat';
};

export function fieldAttributes(
  node: HTMLInputElement | HTMLTextAreaElement,
  next: FieldOptions
) {
  const input = node;
  nativeAttributes(input, next);
  attribute(input, 'autocomplete', next.autoComplete);
  attribute(input, 'form', next.form);
  attribute(input, 'name', next.name);
  input.disabled = Boolean(next.disabled);
  input.readOnly = next.readOnly ?? input.disabled;
  input.required = Boolean(next.required);
}
