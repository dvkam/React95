import { createTabs } from 'kit95/tabs/solid';

import { departments } from './departments.js';

export function Departments() {
  const tabs = createTabs({
    items: departments,
    defaultValue: 'shoes',
    onChange(value) {
      for (const department of departments) {
        const panel = document.getElementById(department.panelId);
        if (panel) panel.hidden = value !== department.value;
      }
    }
  });

  // The department order is fixed. Read the selected state again on each change.
  function renderTab(department: (typeof departments)[number], index: number) {
    const props = () => tabs.getTabProps(tabs.tabs()[index]);
    return <button {...props()}>{department.label}</button>;
  }
  return (
    <div {...tabs.getListProps()} inert aria-label='Departments'>
      <div {...tabs.getRowProps({ index: 0 })}>
        {departments.map(renderTab)}
      </div>
    </div>
  );
}
