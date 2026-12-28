type Text = string | number;
type Attribute = Text | boolean | undefined;

type Common = {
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

type Field = Common & {
  variant?: 'default' | 'flat';
  name?: string;
  form?: string;
  autoComplete?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
};

type Link = {
  href?: string;
  target?: string;
  rel?: string;
  hrefLang?: string;
  download?: boolean | string;
};

export type ServerButtonOptions = Common &
  Link & {
    as?: 'button' | 'a';
    children?: Text | readonly Text[];
    type?: 'button' | 'submit' | 'reset';
    active?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    primary?: boolean;
    size?: 'sm' | 'md' | 'lg';
    square?: boolean;
    variant?: 'default' | 'raised' | 'flat' | 'thin' | 'menu';
    name?: string;
    form?: string;
    value?: Text;
    formNoValidate?: boolean;
  };

export type ServerAnchorOptions = Common &
  Link & {
    children?: Text | readonly Text[];
    underline?: boolean;
    type?: string;
  };

export type ServerTextInputOptions = Field & {
  value?: Text;
  defaultValue?: Text;
  as?: 'input' | 'textarea';
  multiline?: boolean;
  type?: string;
  placeholder?: string;
  fullWidth?: boolean;
  shadow?: boolean;
  rows?: number;
  cols?: number;
  wrap?: string;
  autoCapitalize?: string;
  enterKeyHint?: string;
  spellCheck?: boolean;
  inputMode?: string;
  maxLength?: number;
  minLength?: number;
  accept?: string;
  capture?: boolean | 'user' | 'environment';
  list?: string;
  min?: Text;
  max?: Text;
  multiple?: boolean;
  pattern?: string;
  size?: number;
  step?: Text;
};

type Choice = Field & {
  label?: Text;
  checked?: boolean;
  defaultChecked?: boolean;
};
export type ServerCheckboxOptions = Choice & {
  value?: Text;
  indeterminate?: boolean;
};
export type ServerRadioOptions = Choice & { value?: Text | boolean };

function escape(value: Text) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Only internal objects with fixed HTML attribute names reach this function.
function attrs(values: Record<string, Attribute>) {
  let html = '';
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === false) continue;
    html += ' ' + name + '="' + (value === true ? '' : escape(value)) + '"';
  }
  return html;
}

function classes(base: string, extra?: string) {
  return [...new Set((base + ' ' + (extra ?? '')).trim().split(/\s+/))].join(
    ' '
  );
}

function common(props: Common) {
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

function field(props: Field) {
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

function checkedLink(value: unknown) {
  const href = String(value);
  const url = new URL(href, 'https://kit95.invalid/');
  if (!['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol))
    throw new TypeError(
      'Use a relative link or an HTTP, HTTPS, mailto or tel URL.'
    );
  return href;
}

function link(props: Link, disabled = false) {
  return {
    href:
      disabled || props.href === undefined
        ? undefined
        : checkedLink(props.href),
    target: props.target,
    rel: props.rel,
    hreflang: props.hrefLang,
    download: props.download
  };
}

function text(children?: Text | readonly Text[]) {
  return escape(
    typeof children === 'object' ? children.join('') : (children ?? '')
  );
}

export function renderButton(props: ServerButtonOptions = {}) {
  const anchor = props.as === 'a';
  const tag = anchor ? 'a' : 'button';
  const attributes = attrs({
    ...common(props),
    ...(anchor ? link(props, props.disabled) : {}),
    class: classes('kit95-button', props.className),
    type: props.type ?? (anchor ? undefined : 'button'),
    name: props.name,
    form: props.form,
    value: props.value,
    formnovalidate: props.formNoValidate,
    disabled: !anchor && props.disabled,
    'aria-disabled': anchor && props.disabled ? 'true' : undefined,
    'data-active': props.active,
    'data-disabled': props.disabled,
    'data-full-width': props.fullWidth,
    'data-primary': props.primary,
    'data-square': props.square,
    'data-size': props.size ?? 'md',
    'data-variant': props.variant ?? 'default'
  });
  return '<' + tag + attributes + '>' + text(props.children) + '</' + tag + '>';
}

export function renderAnchor(props: ServerAnchorOptions = {}) {
  const attributes = attrs({
    ...common(props),
    ...link(props),
    class: classes('kit95-anchor', props.className),
    type: props.type,
    'data-underline': props.underline === false ? 'false' : undefined
  });
  return '<a' + attributes + '>' + text(props.children) + '</a>';
}

export function renderTextInput(props: ServerTextInputOptions = {}) {
  const variant = props.variant ?? 'default';
  const multiline = props.as ? props.as === 'textarea' : props.multiline;
  const type = props.type ?? 'text';
  const value = props.value ?? props.defaultValue;
  const root = attrs({
    class: classes(
      variant === 'flat'
        ? 'kit95-text-input'
        : 'kit95-text-input kit95-scrollview',
      props.className
    ),
    'data-disabled': props.disabled,
    'data-full-width': props.fullWidth,
    'data-shadow': props.shadow === false ? 'false' : undefined,
    'data-variant': variant,
    'data-testid': 'variant-' + variant
  });
  const attributes = attrs({
    ...field(props),
    class: 'kit95-text-input__field',
    placeholder: props.placeholder,
    autocapitalize: props.autoCapitalize,
    enterkeyhint: props.enterKeyHint,
    spellcheck:
      props.spellCheck === undefined ? undefined : String(props.spellCheck),
    inputmode: props.inputMode,
    maxlength: props.maxLength,
    minlength: props.minLength,
    ...(multiline
      ? {
          'data-multiline': true,
          rows: props.rows,
          cols: props.cols,
          wrap: props.wrap
        }
      : {
          type,
          value: type.toLowerCase() === 'file' ? undefined : value,
          accept: props.accept,
          capture: props.capture,
          list: props.list,
          min: props.min,
          max: props.max,
          multiple: props.multiple,
          pattern: props.pattern,
          size: props.size,
          step: props.step
        })
  });
  // The HTML parser strips one leading newline from textarea content.
  const body = multiline
    ? '<textarea' + attributes + '>\n' + escape(value ?? '') + '</textarea>'
    : '<input' + attributes + '>';
  return '<div' + root + '>' + body + '</div>';
}

function choice(
  type: 'checkbox' | 'radio',
  props: ServerRadioOptions & { indeterminate?: boolean }
) {
  const radio = type === 'radio';
  const base = 'kit95-' + type;
  const prefix = radio ? 'kit95-switch' : base;
  const mixed = !radio && Boolean(props.indeterminate);
  const root = attrs({
    class: classes(radio ? 'kit95-switch kit95-radio' : base, props.className),
    'data-variant': props.variant ?? 'default',
    'data-disabled': props.disabled,
    'data-indeterminate': mixed
  });
  const input = attrs({
    ...field(props),
    class: prefix + '__input',
    type,
    value: props.value === undefined ? undefined : String(props.value),
    checked: props.checked ?? props.defaultChecked,
    'data-indeterminate': radio ? undefined : String(mixed),
    'aria-checked': mixed ? 'mixed' : undefined
  });
  const label =
    props.label === undefined || props.label === ''
      ? ''
      : '<span class="' +
        prefix +
        '__label">' +
        escape(props.label) +
        '</span>';
  return (
    '<label' +
    root +
    '><input' +
    input +
    '><span class="' +
    base +
    '__box" role="presentation"></span>' +
    label +
    '</label>'
  );
}

export function renderCheckbox(props: ServerCheckboxOptions = {}) {
  return choice('checkbox', props);
}

export function renderRadio(props: ServerRadioOptions = {}) {
  return choice('radio', props);
}
