export type Text = string | number;
type Attribute = Text | boolean | undefined;

export type Common = {
  id?: string;
  className?: string;
  title?: string;
  role?: string;
  tabIndex?: number;
  dir?: 'ltr' | 'rtl' | 'auto';
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
};

export type Field = Common & {
  variant?: 'default' | 'flat';
  name?: string;
  form?: string;
  autoComplete?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
};

export function escape(value: Text) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Only internal objects with fixed HTML attribute names reach this function.
export function attrs(values: Record<string, Attribute>) {
  let html = '';
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === false) continue;
    html += ' ' + name + '="' + (value === true ? '' : escape(value)) + '"';
  }
  return html;
}

export function classes(base: string, extra?: string) {
  return [...new Set((base + ' ' + (extra ?? '')).trim().split(/\s+/))].join(
    ' '
  );
}

export function common(props: Common) {
  return {
    id: props.id,
    title: props.title,
    role: props.role,
    tabindex: props.tabIndex,
    dir: props.dir,
    'aria-label': props['aria-label'] ?? props.ariaLabel,
    'aria-labelledby': props['aria-labelledby'] ?? props.ariaLabelledBy,
    'aria-describedby': props['aria-describedby'] ?? props.ariaDescribedBy
  };
}

export function field(props: Field) {
  return {
    ...common(props),
    name: props.name,
    form: props.form,
    autocomplete: props.autoComplete,
    disabled: props.disabled,
    readonly: props.readOnly ?? props.disabled,
    required: props.required
  };
}
