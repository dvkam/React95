import { Component } from '@angular/core';
import {
  provideClientHydration,
  withNoHttpTransferCache,
  withNoIncrementalHydration
} from '@angular/platform-browser';
import { createAngularTabs } from 'kit95/tabs/angular';

import { departments } from './departments.js';

export const hydration = provideClientHydration(
  withNoHttpTransferCache(),
  withNoIncrementalHydration()
);

@Component({
  selector: '[data-departments]',
  host: {
    class: 'kit95-tabs',
    role: 'tablist',
    'aria-label': 'Departments',
    '(keydown)': 'tabs.onKeyDown($event)'
  },
  template: `
    <div class="kit95-tab-row">
      @for (tab of tabs.tabs(); track tab.value) {
        @let attrs = tabs.getTabAttributes(tab);
        <button
          type="button"
          role="tab"
          [class]="attrs.class"
          [id]="attrs.id"
          [attr.aria-controls]="attrs['aria-controls']"
          [attr.aria-selected]="attrs['aria-selected']"
          [attr.tabindex]="attrs.tabindex"
          (click)="tabs.onTabClick(tab, $event)"
        >
          {{ tab.item.label }}
        </button>
      }
    </div>
  `
})
export class Departments {
  readonly tabs = createAngularTabs({
    items: departments,
    defaultValue: 'shoes',
    onChange(value) {
      for (const department of departments) {
        const panel = document.getElementById(department.panelId);
        if (panel) panel.hidden = value !== department.value;
      }
    }
  });
}
