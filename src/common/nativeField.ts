import type { HydrateOptions } from './hydration';
import { attribute, nativeAttributes, type NativeOptions } from './native';

export type FieldOptions = HydrateOptions &
  NativeOptions & {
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

export function matchesField(field: Element, options: FieldOptions) {
  return (
    (options.id === undefined || field.id === options.id) &&
    (options.name === undefined ||
      field.getAttribute('name') === options.name) &&
    (options.form === undefined || field.getAttribute('form') === options.form)
  );
}

// Hydrating a field with just its callbacks must not remove it from FormData.
export function fieldIdentity(
  input?: HTMLInputElement | HTMLTextAreaElement | null
) {
  const identity: FieldOptions = {};
  if (!input) return identity;
  if (input.name) identity.name = input.name;
  if (input.id) identity.id = input.id;
  const form = input.getAttribute('form');
  if (form !== null) identity.form = form;
  return identity;
}
