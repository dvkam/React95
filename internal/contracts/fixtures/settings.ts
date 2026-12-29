export const caption = { header: 'Print', children: 'Print settings' };
export const title = { name: 'title', defaultValue: 'Report' };
export const copies = {
  name: 'copies',
  defaultValue: 2,
  min: 0,
  max: 5,
  step: 2
};
export const paper = {
  name: 'paper',
  defaultValue: 'A4',
  options: [
    { label: 'ISO', options: [{ value: 'A4' }, { value: 'A5' }] },
    {
      label: 'US',
      options: [{ value: 'Letter' }, { value: 'Legal', disabled: true }]
    }
  ]
};
export const items = [
  { value: 'general', label: 'General', panel: 'Print in color.' },
  { value: 'ink', label: 'Ink', disabled: true, panel: 'Black ink.' },
  { value: 'layout', label: 'Layout', panel: 'Portrait.' }
];

export function tabs(value: string, onChange: (value: string) => void) {
  return { items, value, onChange, ariaLabel: 'Printer' };
}

export function submit(value: string) {
  return {
    type: 'submit' as const,
    children: value === 'general' ? 'Save' : 'Apply'
  };
}

export function host(form: HTMLElement) {
  const node = document.createElement('div');
  form.append(node);
  return node;
}
