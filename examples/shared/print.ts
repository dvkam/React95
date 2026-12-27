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
