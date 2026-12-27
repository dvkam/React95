import { createTabs } from 'kit95/tabs/solid';
import { For } from 'solid-js';

import { departments } from './departments.js';

export function Store() {
  const tabs = createTabs({
    items: departments,
    defaultValue: 'shoes',
    styled: true
  });
  return (
    <div class='kit95-window'>
      <h1 class='kit95-window-header'>store.exe</h1>
      <div class='kit95-window-content'>
        <div {...tabs.getListProps()} aria-label='Departments'>
          <For each={tabs.orderedRows()} keyed={row => row.index}>
            {row => (
              <div {...tabs.getRowProps(row())}>
                <For each={row().tabs} keyed={tab => tab.value}>
                  {tab => (
                    <button {...tabs.getTabProps(tab())}>
                      {tab().item.label}
                    </button>
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
        {/* Keep the native form mounted when the selected tab changes. */}
        <For each={departments}>
          {(department, index) => (
            <div
              {...tabs.getPanelProps(tabs.tabs()[index()])}
              role='tabpanel'
              tabindex={department.text ? 0 : undefined}
            >
              {department.text || <form></form>}
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
