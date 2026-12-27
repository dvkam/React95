import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal
} from '@angular/core';
import { createAngularTabs } from 'react95/tabs/angular';

type TabId = 'display' | 'mouse' | 'sound' | 'printer';

interface TabItem {
  readonly value: TabId;
  readonly label: string;
  readonly id: string;
  readonly panelId: string;
  readonly disabled?: boolean;
}

const TAB_ITEMS: readonly TabItem[] = [
  {
    value: 'display',
    label: 'Display',
    id: 'tab-display',
    panelId: 'settings-panel'
  },
  {
    value: 'mouse',
    label: 'Mouse',
    id: 'tab-mouse',
    panelId: 'settings-panel'
  },
  {
    value: 'sound',
    label: 'Sound',
    id: 'tab-sound',
    panelId: 'settings-panel'
  },
  {
    value: 'printer',
    label: 'Printer',
    id: 'tab-printer',
    panelId: 'settings-panel',
    disabled: true
  }
];

const THEMES = [
  { id: 'original', label: 'Original' },
  { id: 'tokyoDark', label: 'Tokyo Dark' },
  { id: 'rose', label: 'Rose' },
  { id: 'vaporTeal', label: 'Vapor Teal' },
  { id: 'highContrast', label: 'High Contrast' }
] as const;

type ThemeId = (typeof THEMES)[number]['id'];

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly themes = THEMES;
  readonly theme = signal<ThemeId>('original');
  readonly tabs = createAngularTabs({
    items: TAB_ITEMS,
    defaultValue: 'display',
    rows: 2,
    styled: true
  });
  readonly activeTab = this.tabs.value;
  readonly pressed = signal(false);
  readonly pointerTrails = signal(true);
  readonly clickCount = signal(0);
  readonly options = signal({
    grid: true,
    sound: false,
    tooltips: true
  });

  readonly allChecked = computed(() => {
    const current = this.options();
    return current.grid && current.sound && current.tooltips;
  });

  readonly someChecked = computed(() => {
    const current = this.options();
    const count =
      Number(current.grid) + Number(current.sound) + Number(current.tooltips);
    return count > 0 && count < 3;
  });

  setTheme(nextTheme: ThemeId): void {
    this.theme.set(nextTheme);
  }

  incrementClicks(): void {
    this.clickCount.update(count => count + 1);
  }

  togglePressed(): void {
    this.pressed.update(value => !value);
  }

  toggleAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.options.set({
      grid: checked,
      sound: checked,
      tooltips: checked
    });
  }

  toggleOption(key: 'grid' | 'sound' | 'tooltips', event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.options.update(current => ({ ...current, [key]: checked }));
  }

  togglePointerTrails(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.pointerTrails.set(checked);
  }
}
