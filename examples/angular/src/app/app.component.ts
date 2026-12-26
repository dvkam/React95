import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal
} from '@angular/core';
import { handleTabKeyDown } from 'react95/tabs/keyboard';

type TabId = 'display' | 'mouse' | 'sound' | 'printer';

interface TabItem {
  id: TabId;
  label: string;
  disabled?: boolean;
}

interface TabRow {
  index: number;
  tabs: readonly TabItem[];
}

const TAB_ROWS: readonly TabRow[] = [
  {
    index: 0,
    tabs: [
      { id: 'display', label: 'Display' },
      { id: 'mouse', label: 'Mouse' }
    ]
  },
  {
    index: 1,
    tabs: [
      { id: 'sound', label: 'Sound' },
      { id: 'printer', label: 'Printer', disabled: true }
    ]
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
  readonly activeTab = signal<TabId>('display');
  readonly pressed = signal(false);
  readonly pointerTrails = signal(true);
  readonly clickCount = signal(0);
  readonly options = signal({
    grid: true,
    sound: false,
    tooltips: true
  });

  readonly orderedRows = computed(() => {
    const selected = this.activeTab();
    const activeRow = TAB_ROWS.find(row =>
      row.tabs.some(tab => tab.id === selected)
    );
    if (!activeRow) return TAB_ROWS;
    return [...TAB_ROWS.filter(row => row !== activeRow), activeRow];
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

  selectTab(tabId: TabId): void {
    this.activeTab.set(tabId);
  }

  onTabKeyDown(event: KeyboardEvent): void {
    handleTabKeyDown(event);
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
