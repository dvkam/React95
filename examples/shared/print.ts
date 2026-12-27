export const printTabs = [
  { value: 'general', label: 'General', panel: 'Print ticket.svg in color.' },
  { value: 'print', label: 'Print', disabled: true, panel: 'Printer offline.' },
  { value: 'paper', label: 'Paper', panel: 'A4, portrait orientation.' }
];

export function printSettings(
  value: string,
  onChange: (value: string) => void
) {
  return { ariaLabel: 'Print settings', items: printTabs, value, onChange };
}

export const copies = {
  id: 'copies',
  name: 'copies',
  defaultValue: 2,
  min: 0,
  max: 5,
  step: 2,
  width: 120,
  required: true
};
