import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal
} from '@angular/core';
import {
  NUMBER_INPUT_CLASS_NAMES,
  createAngularNumberInput
} from 'kit95/number-input/angular';
import { createAngularTabs } from 'kit95/tabs/angular';

type TabId = 'display' | 'mouse' | 'sound' | 'printer';

interface TabItem {
  readonly value: TabId;
  readonly label: string;
  readonly id: string;
  readonly disabled?: boolean;
}

const TAB_ITEMS: readonly TabItem[] = [
  {
    value: 'display',
    label: 'Display',
    id: 'tab-display'
  },
  {
    value: 'mouse',
    label: 'Mouse',
    id: 'tab-mouse'
  },
  {
    value: 'sound',
    label: 'Sound',
    id: 'tab-sound'
  },
  {
    value: 'printer',
    label: 'Printer',
    id: 'tab-printer',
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
    panelId: 'settings-panel',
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
  readonly numberInputStyled = signal(true);
  readonly numberInputChangeLog = signal<readonly string[]>([]);
  readonly submittedForm = signal<string | null>(null);
  readonly iconUpClass = `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconUp}`;
  readonly iconDownClass = `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconDown}`;

  readonly evenCount = createAngularNumberInput({
    defaultValue: 4,
    min: 0,
    max: 5,
    step: 2,
    id: 'even-count',
    name: 'evenCount',
    ariaLabel: 'Even count',
    styled: this.numberInputStyled,
    onChange: value => {
      this.recordNumberChange(`evenCount=${value}`);
    }
  });

  readonly precisionInput = createAngularNumberInput({
    defaultValue: 0,
    step: 0.001,
    id: 'precision-input',
    name: 'precision',
    ariaLabel: 'Precision',
    styled: this.numberInputStyled,
    onChange: value => {
      this.recordNumberChange(`precision=${value}`);
    }
  });

  readonly readOnlyInput = createAngularNumberInput({
    defaultValue: 10,
    readOnly: true,
    id: 'readonly-amount',
    name: 'lockedAmount',
    ariaLabel: 'Read-only amount',
    styled: this.numberInputStyled
  });

  readonly pointerSpeed = createAngularNumberInput({
    defaultValue: 3,
    min: 1,
    max: 10,
    step: 1,
    id: 'pointer-speed',
    name: 'pointerSpeed',
    ariaLabel: 'Pointer speed',
    variant: 'flat',
    styled: this.numberInputStyled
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

  toggleNumberInputStyled(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.numberInputStyled.set(checked);
  }

  recordNumberChange(entry: string): void {
    this.numberInputChangeLog.update(entries => [...entries.slice(-4), entry]);
  }

  submitNumbers(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const readField = (key: string): string => {
      const value = data.get(key);
      return typeof value === 'string' ? value : '';
    };
    const even = readField('evenCount');
    const precision = readField('precision');
    const locked = readField('lockedAmount');
    this.submittedForm.set(
      `evenCount=${even}, precision=${precision}, lockedAmount=${locked}, valid=${String(form.checkValidity())}`
    );
  }

  resetNumbers(event: Event): void {
    this.evenCount.onReset(event);
    this.precisionInput.onReset(event);
    this.readOnlyInput.onReset(event);
    queueMicrotask(() => {
      if (!event.defaultPrevented) {
        this.submittedForm.set(null);
      }
    });
  }
}
