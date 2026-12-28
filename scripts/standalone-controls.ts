import { resolve } from 'node:path';

export type PackageExportTarget =
  | string
  | {
      readonly types: string;
      readonly node?: string;
      readonly import?: string;
    };

export type StandaloneExtraEntry = {
  readonly exportPath: string;
  readonly source: string;
  readonly nodeSource?: string;
  readonly frameworkNeutral?: boolean;
  readonly namedExports?: readonly string[];
};

export type StandaloneCssSpec =
  | {
      readonly kind: 'static';
      readonly source: string;
    }
  | {
      readonly kind: 'generated';
      readonly distPath: string;
    };

type SmokeCheckValue =
  | boolean
  | number
  | string
  | null
  | readonly SmokeCheckValue[]
  | { readonly [key: string]: SmokeCheckValue };

export type StandaloneSmokeCheck = {
  readonly component: string;
  readonly props?: Readonly<Record<string, SmokeCheckValue>>;
  readonly children?: string;
  readonly expectedHtml: readonly string[];
};

export type StandaloneControl = {
  readonly slug: string;
  readonly source: string;
  readonly css: StandaloneCssSpec;
  readonly extraEntries?: readonly StandaloneExtraEntry[];
  readonly components: readonly string[];
  readonly aliases?: readonly (readonly [string, string])[];
  readonly classNames?: Readonly<Record<string, string>>;
  readonly propTypes?: readonly string[];
  readonly cssMarkers: readonly string[];
  readonly smokeCheck?: StandaloneSmokeCheck;
};

const adapterParts: Record<string, readonly string[]> = {
  DatePicker: ['WithNativeMonth'],
  Window: ['Header', 'Content'],
  Select: ['Native'],
  MenuList: ['Item']
};

function controlAdapters(
  slug: string,
  name: string,
  vueNodeSource?: string
): StandaloneExtraEntry[] {
  const parts = adapterParts[name] ?? [];
  return [
    { framework: 'dom', binding: 'mount' + name },
    { framework: 'angular', binding: 'connect' + name },
    { framework: 'solid', binding: 'create' + name },
    { framework: 'svelte', binding: 'attach' + name },
    { framework: 'vue', binding: name }
  ].map(({ framework, binding }) => ({
    exportPath: `./${slug}/${framework}`,
    source: `${name}/${framework}.ts`,
    ...(framework === 'vue' && vueNodeSource && { nodeSource: vueNodeSource }),
    frameworkNeutral: framework === 'dom',
    namedExports: [binding, ...parts.map(part => binding + part)]
  }));
}

// Keep entries sorted alphabetically by slug so parallel migrations touch
// distinct positions in this inventory instead of appending to shared lists.
export const STANDALONE_CONTROLS: readonly StandaloneControl[] = [
  {
    slug: 'anchor',
    source: 'Anchor/Anchor.tsx',
    css: { kind: 'static', source: 'Anchor/Anchor.css' },
    extraEntries: controlAdapters('anchor', 'Anchor'),
    components: ['Anchor'],
    classNames: { ANCHOR_CLASS_NAME: 'kit95-anchor' },
    propTypes: ['AnchorProps'],
    cssMarkers: ['.kit95-anchor'],
    smokeCheck: {
      component: 'Anchor',
      props: { href: 'https://example.com', underline: false },
      children: 'Standalone link',
      expectedHtml: [
        'class="kit95-anchor"',
        'data-underline="false"',
        'href="https://example.com"',
        'Standalone link'
      ]
    }
  },
  {
    slug: 'app-bar',
    source: 'AppBar/AppBar.tsx',
    css: { kind: 'static', source: 'AppBar/AppBar.css' },
    extraEntries: controlAdapters('app-bar', 'AppBar'),
    components: ['AppBar'],
    classNames: { APP_BAR_CLASS_NAME: 'kit95-app-bar' },
    propTypes: ['AppBarProps'],
    cssMarkers: ['.kit95-app-bar'],
    smokeCheck: {
      component: 'AppBar',
      props: { position: 'sticky' },
      children: 'Tools',
      expectedHtml: [
        '<header',
        'class="kit95-app-bar"',
        'data-position="sticky"',
        'Tools'
      ]
    }
  },
  {
    slug: 'avatar',
    source: 'Avatar/Avatar.tsx',
    css: { kind: 'static', source: 'Avatar/Avatar.css' },
    extraEntries: controlAdapters('avatar', 'Avatar'),
    components: ['Avatar'],
    classNames: { AVATAR_CLASS_NAME: 'kit95-avatar' },
    propTypes: ['AvatarProps'],
    cssMarkers: ['.kit95-avatar'],
    smokeCheck: {
      component: 'Avatar',
      props: { size: 40, square: true },
      children: 'MK',
      expectedHtml: [
        'class="kit95-avatar"',
        'data-square=""',
        '--kit95-avatar-size:40px',
        'MK'
      ]
    }
  },
  {
    slug: 'button',
    source: 'Button/Button.tsx',
    css: { kind: 'static', source: 'Button/Button.css' },
    extraEntries: controlAdapters('button', 'Button'),
    components: ['Button', 'StyledButton'],
    aliases: [['StyledButton', 'Button']],
    classNames: { BUTTON_CLASS_NAME: 'kit95-button' },
    propTypes: ['ButtonProps'],
    cssMarkers: ['.kit95-button'],
    smokeCheck: {
      component: 'Button',
      props: { active: true, variant: 'raised' },
      children: 'Standalone',
      expectedHtml: [
        'class="kit95-button"',
        'data-active=""',
        'data-variant="raised"',
        'Standalone'
      ]
    }
  },
  {
    slug: 'checkbox',
    source: 'Checkbox/Checkbox.tsx',
    css: { kind: 'static', source: 'Checkbox/Checkbox.css' },
    extraEntries: controlAdapters('checkbox', 'Checkbox'),
    components: ['Checkbox'],
    classNames: { CHECKBOX_CLASS_NAME: 'kit95-checkbox' },
    propTypes: ['CheckboxProps'],
    cssMarkers: ['.kit95-checkbox'],
    smokeCheck: {
      component: 'Checkbox',
      props: {
        defaultChecked: true,
        label: 'Standalone check',
        value: 'yes'
      },
      expectedHtml: [
        'class="kit95-checkbox"',
        'type="checkbox"',
        'checked=""',
        'Standalone check'
      ]
    }
  },
  {
    slug: 'color-input',
    source: 'ColorInput/ColorInput.tsx',
    css: { kind: 'static', source: 'ColorInput/ColorInput.css' },
    extraEntries: controlAdapters('color-input', 'ColorInput'),
    components: ['ColorInput'],
    classNames: { COLOR_INPUT_CLASS_NAME: 'kit95-color-input' },
    propTypes: ['ColorInputProps'],
    cssMarkers: ['.kit95-color-input', '.kit95-color-input__preview'],
    smokeCheck: {
      component: 'ColorInput',
      props: {
        'aria-label': 'Accent color',
        defaultValue: '#135790',
        name: 'accent'
      },
      expectedHtml: [
        'kit95-color-input',
        'type="color"',
        'value="#135790"',
        'data-kit95-native-preview',
        'kit95-separator'
      ]
    }
  },
  {
    slug: 'counter',
    source: 'Counter/Counter.tsx',
    css: { kind: 'static', source: 'Counter/Counter.css' },
    extraEntries: controlAdapters('counter', 'Counter'),
    components: ['Counter'],
    classNames: { COUNTER_CLASS_NAME: 'kit95-counter' },
    propTypes: ['CounterProps'],
    cssMarkers: ['.kit95-counter'],
    smokeCheck: {
      component: 'Counter',
      props: { value: 42, size: 'sm' },
      expectedHtml: [
        'class="kit95-counter"',
        'data-size="sm"',
        'data-digit="0"',
        'data-digit="4"',
        'data-digit="2"'
      ]
    }
  },
  {
    slug: 'date-picker',
    source: 'DatePicker/DatePickerStandalone.tsx',
    css: { kind: 'static', source: 'DatePicker/DatePicker.css' },
    extraEntries: [
      ...controlAdapters('date-picker', 'DatePicker'),
      {
        exportPath: './date-picker/core',
        source: 'DatePicker/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'changeDatePickerMonth',
          'formatDatePickerDate',
          'getDatePickerWeeks',
          'moveDatePickerDate',
          'parseDatePickerDate'
        ]
      }
    ],
    components: ['DatePicker', 'DatePickerWithNativeMonth'],
    classNames: { DATE_PICKER_CLASS_NAME: 'kit95-date-picker' },
    propTypes: ['DatePickerProps'],
    cssMarkers: ['.kit95-date-picker', '.kit95-date-picker__day'],
    smokeCheck: {
      component: 'DatePicker',
      props: { date: '1995-08-24' },
      expectedHtml: [
        'kit95-date-picker',
        'role="grid"',
        'aria-label="August 1995"',
        'aria-label="Year"',
        'value="1995"',
        'Thursday, August 24, 1995'
      ]
    }
  },
  {
    slug: 'file-drop-field',
    source: 'FileDropField/FileDropField.tsx',
    css: { kind: 'static', source: 'FileDropField/FileDropField.css' },
    extraEntries: [
      ...controlAdapters('file-drop-field', 'FileDropField'),
      {
        exportPath: './file-drop-field/core',
        source: 'FileDropField/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'attachFileDropField',
          'getFileHint',
          'validateFiles',
          'formatByteSize'
        ]
      }
    ],
    components: ['FileDropField'],
    classNames: { FILE_DROP_FIELD_CLASS_NAME: 'kit95-file-drop-field' },
    propTypes: [
      'FileDropFieldProps',
      'FilePickResult',
      'FileRejection',
      'FileValidationOptions'
    ],
    cssMarkers: ['.kit95-file-drop-field'],
    smokeCheck: {
      component: 'FileDropField',
      expectedHtml: ['type="file"', 'Files to upload', 'Browse files']
    }
  },
  {
    slug: 'filter-bar',
    source: 'FilterBar/FilterBar.tsx',
    css: { kind: 'static', source: 'FilterBar/FilterBar.css' },
    extraEntries: controlAdapters('filter-bar', 'FilterBar'),
    components: ['FilterBar'],
    propTypes: ['FilterBarProps'],
    cssMarkers: ['.kit95-filter-bar'],
    smokeCheck: {
      component: 'FilterBar',
      props: {
        filters: [{ id: 'owner', label: 'Owner, Me' }],
        resultCount: 1,
        totalCount: 3
      },
      expectedHtml: ['Owner, Me, remove filter', '1 of 3 files']
    }
  },
  {
    slug: 'frame',
    source: 'Frame/Frame.tsx',
    css: { kind: 'static', source: 'Frame/Frame.css' },
    extraEntries: controlAdapters('frame', 'Frame'),
    components: ['Frame'],
    classNames: { FRAME_CLASS_NAME: 'kit95-frame' },
    propTypes: ['FrameProps'],
    cssMarkers: ['.kit95-frame'],
    smokeCheck: {
      component: 'Frame',
      props: { variant: 'field', shadow: true },
      children: 'Ready',
      expectedHtml: [
        'class="kit95-frame"',
        'data-variant="field"',
        'data-shadow="true"',
        'Ready'
      ]
    }
  },
  {
    slug: 'groupbox',
    source: 'GroupBox/GroupBox.standalone.tsx',
    css: { kind: 'static', source: 'GroupBox/GroupBox.css' },
    extraEntries: controlAdapters('groupbox', 'GroupBox'),
    components: ['GroupBox'],
    classNames: {
      GROUP_BOX_CLASS_NAME: 'kit95-groupbox',
      GROUP_BOX_LEGEND_CLASS_NAME: 'kit95-groupbox-legend'
    },
    propTypes: ['GroupBoxProps'],
    cssMarkers: ['.kit95-groupbox'],
    smokeCheck: {
      component: 'GroupBox',
      props: {
        label: 'Standalone Box',
        variant: 'flat',
        'aria-disabled': 'true'
      },
      children: 'Body',
      expectedHtml: [
        'class="kit95-groupbox"',
        'class="kit95-groupbox-legend"',
        'data-variant="flat"',
        'aria-disabled="true"',
        'Standalone Box',
        'Body'
      ]
    }
  },
  {
    slug: 'handle',
    source: 'Handle/Handle.tsx',
    css: { kind: 'static', source: 'Handle/Handle.css' },
    extraEntries: controlAdapters('handle', 'Handle'),
    components: ['Handle'],
    classNames: { HANDLE_CLASS_NAME: 'kit95-handle' },
    propTypes: ['HandleProps'],
    cssMarkers: ['.kit95-handle'],
    smokeCheck: {
      component: 'Handle',
      props: { size: 25 },
      expectedHtml: ['class="kit95-handle"', '--kit95-handle-size:25px']
    }
  },
  {
    slug: 'hourglass',
    source: 'Hourglass/Hourglass.tsx',
    css: { kind: 'static', source: 'Hourglass/Hourglass.css' },
    extraEntries: controlAdapters('hourglass', 'Hourglass'),
    components: ['Hourglass'],
    classNames: { HOURGLASS_CLASS_NAME: 'kit95-hourglass' },
    propTypes: ['HourglassProps'],
    cssMarkers: ['.kit95-hourglass'],
    smokeCheck: {
      component: 'Hourglass',
      props: { size: '2rem' },
      expectedHtml: ['class="kit95-hourglass"', '--kit95-hourglass-size:2rem']
    }
  },
  {
    slug: 'menu-list',
    source: 'MenuList/MenuList.tsx',
    css: { kind: 'static', source: 'MenuList/MenuList.css' },
    components: ['MenuList', 'MenuListItem'],
    extraEntries: [
      ...controlAdapters('menu-list', 'MenuList'),
      {
        exportPath: './menu-list/core',
        source: 'MenuList/core.ts',
        frameworkNeutral: true,
        namedExports: ['createMenuController']
      }
    ],
    classNames: {
      MENU_LIST_CLASS_NAME: 'kit95-menu-list',
      MENU_LIST_ITEM_CLASS_NAME: 'kit95-menu-item'
    },
    propTypes: ['MenuListProps', 'MenuListItemProps'],
    cssMarkers: ['.kit95-menu-list', '.kit95-menu-item'],
    smokeCheck: {
      component: 'MenuList',
      props: { inline: true, 'aria-label': 'Edit' },
      expectedHtml: [
        'kit95-menu-list',
        'role="menu"',
        'aria-orientation="horizontal"'
      ]
    }
  },
  {
    slug: 'monitor',
    source: 'Monitor/Monitor.tsx',
    css: { kind: 'static', source: 'Monitor/Monitor.css' },
    extraEntries: controlAdapters('monitor', 'Monitor'),
    components: ['Monitor'],
    classNames: { MONITOR_CLASS_NAME: 'kit95-monitor' },
    propTypes: ['MonitorProps'],
    cssMarkers: ['.kit95-monitor'],
    smokeCheck: {
      component: 'Monitor',
      children: 'Ready',
      expectedHtml: ['class="kit95-monitor"', 'kit95-monitor-screen', 'Ready']
    }
  },
  {
    slug: 'number-input',
    source: 'NumberInput/NumberInput.tsx',
    css: { kind: 'static', source: 'NumberInput/NumberInput.css' },
    extraEntries: [
      {
        exportPath: './number-input/angular',
        source: 'NumberInput/angular.ts',
        namedExports: [
          'connectClientNumberInput',
          'connectNumberInput',
          'createAngularNumberInput'
        ]
      },
      {
        exportPath: './number-input/core',
        source: 'NumberInput/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'createNumberInputController',
          'createNumberInputState',
          'formatNumberInputValue',
          'getNumberInputButtonAttributes',
          'getNumberInputFieldAttributes',
          'getNumberInputInputAttributes',
          'getNumberInputRootAttributes',
          'parseNumberInputValue',
          'stepNumberInputElement',
          'stepNumberValue'
        ]
      },
      {
        exportPath: './number-input/dom',
        source: 'NumberInput/dom.ts',
        frameworkNeutral: true,
        namedExports: [
          'mountClientNumberInput',
          'mountNativeNumberInput',
          'mountNumberInput'
        ]
      },
      {
        exportPath: './number-input/solid',
        source: 'NumberInput/solid.ts',
        namedExports: [
          'createNumberInput',
          'createClientNumberInputRef',
          'createNumberInputRef',
          'formatNumberInputValue',
          'parseNumberInputValue',
          'stepNumberInputElement',
          'stepNumberValue'
        ]
      },
      {
        exportPath: './number-input/svelte',
        source: 'NumberInput/svelte.ts',
        frameworkNeutral: true,
        namedExports: [
          'attachSvelteNumberInput',
          'createSvelteNumberInput',
          'stepNumberValue',
          'svelteNumberInput'
        ]
      },
      {
        exportPath: './number-input/svelte/attachment',
        source: 'NumberInput/styledSvelte.ts',
        namedExports: ['attachClientNumberInput', 'attachNumberInput']
      },
      {
        exportPath: './number-input/vue',
        source: 'NumberInput/vue.ts',
        namedExports: ['NumberInput', 'useNumberInput']
      }
    ],
    components: ['NumberInput'],
    classNames: { NUMBER_INPUT_CLASS_NAME: 'kit95-number-input' },
    propTypes: ['NumberInputProps'],
    cssMarkers: ['.kit95-number-input', '.kit95-number-input__field'],
    smokeCheck: {
      component: 'NumberInput',
      props: { 'aria-label': 'Copies', defaultValue: 3, width: 130 },
      expectedHtml: [
        'kit95-number-input',
        'aria-label="Increment"',
        'aria-label="Decrement"'
      ]
    }
  },
  {
    slug: 'presence-group',
    source: 'PresenceGroup/PresenceGroup.tsx',
    css: { kind: 'static', source: 'PresenceGroup/PresenceGroup.css' },
    extraEntries: controlAdapters('presence-group', 'PresenceGroup'),
    components: ['PresenceGroup'],
    propTypes: ['PresenceGroupProps'],
    cssMarkers: ['.kit95-presence-group'],
    smokeCheck: {
      component: 'PresenceGroup',
      props: {
        people: [{ id: 'jo', name: 'Jo Lin', state: 'Editing' }],
        connection: 'connected',
        lastUpdated: '12:00'
      },
      expectedHtml: ['Working here', 'Jo Lin', 'Editing']
    }
  },
  {
    slug: 'progress-bar',
    source: 'ProgressBar/ProgressBar.tsx',
    css: { kind: 'static', source: 'ProgressBar/ProgressBar.css' },
    extraEntries: controlAdapters('progress-bar', 'ProgressBar'),
    components: ['ProgressBar'],
    classNames: { PROGRESS_BAR_CLASS_NAME: 'kit95-progress-bar' },
    propTypes: ['ProgressBarProps'],
    cssMarkers: ['.kit95-progress-bar', '.kit95-progress-bar__track'],
    smokeCheck: {
      component: 'ProgressBar',
      props: { value: 45, variant: 'tile', 'aria-label': 'Copying files' },
      expectedHtml: [
        'kit95-progress-bar',
        'role="progressbar"',
        'aria-valuenow="45"'
      ]
    }
  },
  {
    slug: 'radio',
    source: 'Radio/Radio.tsx',
    css: { kind: 'static', source: 'Radio/Radio.css' },
    extraEntries: controlAdapters('radio', 'Radio'),
    components: ['Radio'],
    classNames: { RADIO_CLASS_NAME: 'kit95-radio' },
    propTypes: ['RadioProps'],
    cssMarkers: ['.kit95-radio', '.kit95-radio__box'],
    smokeCheck: {
      component: 'Radio',
      props: { label: 'Enable', defaultChecked: true, value: false },
      expectedHtml: [
        'kit95-radio',
        'type="radio"',
        'value="false"',
        'checked=""',
        'Enable'
      ]
    }
  },
  {
    slug: 'scrollview',
    source: 'ScrollView/ScrollView.tsx',
    css: { kind: 'static', source: 'ScrollView/ScrollView.css' },
    extraEntries: controlAdapters('scrollview', 'ScrollView'),
    components: ['ScrollView'],
    classNames: {
      SCROLL_VIEW_CLASS_NAME: 'kit95-scrollview',
      SCROLL_VIEW_CONTENT_CLASS_NAME: 'kit95-scrollview-content'
    },
    propTypes: ['ScrollViewProps'],
    cssMarkers: ['.kit95-scrollview', '.kit95-scrollview-content'],
    smokeCheck: {
      component: 'ScrollView',
      props: { shadow: false },
      children: 'Standalone Scroll',
      expectedHtml: [
        'class="kit95-scrollview"',
        'class="kit95-scrollview-content"',
        'data-shadow="false"',
        'Standalone Scroll'
      ]
    }
  },
  {
    slug: 'select',
    source: 'Select/SelectStandalone.tsx',
    css: { kind: 'static', source: 'Select/Select.css' },
    extraEntries: [
      ...controlAdapters('select', 'Select', 'Select/vueServer.ts'),
      {
        exportPath: './select/core',
        source: 'Select/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'getSelectKeyAction',
          'getSelectState',
          'moveSelectIndex',
          'searchSelectOptions'
        ]
      }
    ],
    components: ['Select', 'SelectNative'],
    classNames: { SELECT_CLASS_NAME: 'kit95-select' },
    propTypes: ['SelectProps', 'SelectNativeProps', 'SelectRef'],
    cssMarkers: [
      '.kit95-select',
      '.kit95-select__menu',
      '.kit95-select__native'
    ],
    smokeCheck: {
      component: 'Select',
      props: { name: 'month', defaultValue: '3', 'aria-label': 'Month' },
      expectedHtml: [
        'kit95-select',
        'type="hidden"',
        'value="3"',
        'role="button"',
        'aria-label="Month"',
        'aria-haspopup="listbox"'
      ]
    }
  },
  {
    slug: 'separator',
    source: 'Separator/Separator.tsx',
    css: { kind: 'static', source: 'Separator/Separator.css' },
    extraEntries: controlAdapters('separator', 'Separator'),
    components: ['Separator'],
    classNames: { SEPARATOR_CLASS_NAME: 'kit95-separator' },
    propTypes: ['SeparatorProps'],
    cssMarkers: ['.kit95-separator'],
    smokeCheck: {
      component: 'Separator',
      props: { orientation: 'vertical', size: '2rem' },
      expectedHtml: [
        'class="kit95-separator"',
        'data-orientation="vertical"',
        '--kit95-separator-size:2rem'
      ]
    }
  },
  {
    slug: 'slider',
    source: 'Slider/Slider.tsx',
    css: { kind: 'static', source: 'Slider/Slider.css' },
    extraEntries: [
      ...controlAdapters('slider', 'Slider'),
      {
        exportPath: './slider/core',
        source: 'Slider/core.ts',
        frameworkNeutral: true,
        namedExports: ['createSliderController', 'createSliderScale']
      }
    ],
    components: ['Slider'],
    classNames: { SLIDER_CLASS_NAME: 'kit95-slider' },
    propTypes: ['SliderProps', 'SliderOnChangeHandler'],
    cssMarkers: ['.kit95-slider', '.kit95-slider-thumb'],
    smokeCheck: {
      component: 'Slider',
      props: {
        'aria-label': 'Volume',
        defaultValue: 25,
        size: 120,
        name: 'volume'
      },
      expectedHtml: [
        'class="kit95-slider"',
        '--kit95-slider-size:120px',
        'type="range"',
        'data-kit95-native-preview',
        'value="25"',
        'name="volume"'
      ]
    }
  },
  {
    slug: 'table',
    source: 'Table/Table.tsx',
    css: { kind: 'static', source: 'Table/Table.css' },
    components: [
      'Table',
      'TableBody',
      'TableHead',
      'TableRow',
      'TableDataCell',
      'TableHeadCell'
    ],
    extraEntries: [
      ...controlAdapters('table', 'Table'),
      {
        exportPath: './table/core',
        source: 'Table/core.ts',
        frameworkNeutral: true,
        namedExports: ['nextTableSort', 'getTableSortAttributes']
      },
      {
        exportPath: './table/server',
        source: 'Table/server.ts',
        frameworkNeutral: true,
        namedExports: ['renderTable']
      }
    ],
    classNames: { TABLE_CLASS_NAME: 'kit95-table' },
    propTypes: [
      'TableProps',
      'TableBodyProps',
      'TableHeadProps',
      'TableRowProps',
      'TableDataCellProps',
      'TableHeadCellProps'
    ],
    cssMarkers: [
      '.kit95-table-frame',
      '.kit95-table-row',
      '.kit95-table-heading'
    ],
    smokeCheck: {
      component: 'Table',
      props: { 'aria-label': 'Documents' },
      expectedHtml: ['kit95-table-frame', '<table', 'aria-label="Documents"']
    }
  },
  {
    slug: 'tabs',
    source: 'Tabs/Tabs.tsx',
    css: { kind: 'generated', distPath: 'dist/tabs.css' },
    extraEntries: [
      {
        exportPath: './tabs/angular',
        source: 'Tabs/angular.ts',
        namedExports: ['connectTabs', 'createAngularTabs']
      },
      {
        exportPath: './tabs/core',
        source: 'Tabs/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'createTabsController',
          'createTabsState',
          'getTabAttributes',
          'getTabPanelAttributes',
          'getTabRowAttributes',
          'getTabsListAttributes',
          'handleTabKeyDown',
          'isTabDisabled',
          'isTabEnabled',
          'preserveTabFocus',
          'resolveNextTab'
        ]
      },
      {
        exportPath: './tabs/keyboard',
        source: 'Tabs/keyboard.ts',
        frameworkNeutral: true,
        namedExports: ['handleTabKeyDown']
      },
      {
        exportPath: './tabs/dom',
        source: 'Tabs/dom.ts',
        frameworkNeutral: true,
        namedExports: ['mountTabs']
      },
      {
        exportPath: './tabs/enhance',
        source: 'Tabs/enhance.ts',
        frameworkNeutral: true,
        namedExports: ['enhanceTabs']
      },
      {
        exportPath: './tabs/server',
        source: 'Tabs/server.ts',
        frameworkNeutral: true,
        namedExports: ['renderTabLinks', 'renderTabs']
      },
      {
        exportPath: './tabs/solid',
        source: 'Tabs/solid.ts',
        namedExports: [
          'createTabs',
          'createTabsRef',
          'handleTabKeyDown',
          'isTabDisabled',
          'isTabEnabled',
          'preserveTabFocus',
          'resolveNextTab'
        ]
      },
      {
        exportPath: './tabs/svelte',
        source: 'Tabs/svelte.ts',
        frameworkNeutral: true,
        namedExports: [
          'attachSvelteTabs',
          'createSvelteTabs',
          'handleTabKeyDown',
          'svelteTabs'
        ]
      },
      {
        exportPath: './tabs/svelte/attachment',
        source: 'Tabs/styledSvelte.ts',
        namedExports: ['attachTabs']
      },
      {
        exportPath: './tabs/vue',
        source: 'Tabs/vue.ts',
        namedExports: ['Tab', 'TabBody', 'Tabs', 'useTabs']
      }
    ],
    components: ['Tab', 'TabBody', 'Tabs'],
    propTypes: ['TabProps', 'TabBodyProps', 'TabsProps'],
    cssMarkers: [
      '.kit95-tab-body',
      '.kit95-tab[hidden]',
      '.kit95-tab-body[hidden]'
    ],
    smokeCheck: {
      component: 'TabBody',
      children: 'Settings',
      expectedHtml: ['kit95-tab-body', 'Settings']
    }
  },
  {
    slug: 'text-input',
    source: 'TextInput/TextInput.tsx',
    css: { kind: 'static', source: 'TextInput/TextInput.css' },
    extraEntries: controlAdapters('text-input', 'TextInput'),
    components: ['TextInput'],
    classNames: { TEXT_INPUT_CLASS_NAME: 'kit95-text-input' },
    propTypes: ['TextInputProps'],
    cssMarkers: ['.kit95-text-input', '.kit95-text-input__field'],
    smokeCheck: {
      component: 'TextInput',
      props: {
        'aria-label': 'Comments',
        multiline: true,
        rows: 3,
        defaultValue: 'Notes'
      },
      expectedHtml: ['kit95-text-input', '<textarea', 'rows="3"', 'Notes']
    }
  },
  {
    slug: 'token-field',
    source: 'TokenField/TokenField.tsx',
    css: { kind: 'static', source: 'TokenField/TokenField.css' },
    extraEntries: controlAdapters('token-field', 'TokenField'),
    components: ['TokenField'],
    propTypes: ['TokenFieldProps'],
    cssMarkers: ['.kit95-token-field'],
    smokeCheck: {
      component: 'TokenField',
      props: { value: [], query: '', suggestions: [] },
      expectedHtml: ['Find a person', 'role="combobox"']
    }
  },
  {
    slug: 'toolbar',
    source: 'Toolbar/Toolbar.tsx',
    css: { kind: 'static', source: 'Toolbar/Toolbar.css' },
    extraEntries: controlAdapters('toolbar', 'Toolbar'),
    components: ['Toolbar'],
    classNames: { TOOLBAR_CLASS_NAME: 'kit95-toolbar' },
    propTypes: ['ToolbarProps'],
    cssMarkers: ['.kit95-toolbar'],
    smokeCheck: {
      component: 'Toolbar',
      props: { noPadding: true },
      children: 'Settings',
      expectedHtml: ['class="kit95-toolbar"', 'data-no-padding=""', 'Settings']
    }
  },
  {
    slug: 'tooltip',
    source: 'Tooltip/Tooltip.tsx',
    css: { kind: 'static', source: 'Tooltip/Tooltip.css' },
    components: ['Tooltip'],
    extraEntries: [
      ...controlAdapters('tooltip', 'Tooltip'),
      {
        exportPath: './tooltip/core',
        source: 'Tooltip/core.ts',
        frameworkNeutral: true,
        namedExports: ['createTooltipController', 'getTooltipPlacement']
      }
    ],
    classNames: {
      TOOLTIP_CLASS_NAME: 'kit95-tooltip',
      TOOLTIP_TRIGGER_CLASS_NAME: 'kit95-tooltip-trigger'
    },
    propTypes: ['TooltipProps'],
    cssMarkers: ['.kit95-tooltip-trigger', '.kit95-tooltip'],
    smokeCheck: {
      component: 'Tooltip',
      props: { text: 'Save the document' },
      children: 'Save',
      expectedHtml: [
        'class="kit95-tooltip-trigger"',
        'role="tooltip"',
        'Save the document',
        'hidden'
      ]
    }
  },
  {
    slug: 'transfer-queue',
    source: 'TransferQueue/TransferQueue.tsx',
    css: { kind: 'static', source: 'TransferQueue/TransferQueue.css' },
    extraEntries: [
      ...controlAdapters('transfer-queue', 'TransferQueue'),
      {
        exportPath: './transfer-queue/core',
        source: 'TransferQueue/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'createTransferQueue',
          'getBatchSummary',
          'getAvailableActions',
          'getPercent',
          'getPhaseStatusText',
          'coalesceBatchAnnouncement'
        ]
      }
    ],
    components: ['TransferQueue'],
    classNames: { TRANSFER_QUEUE_CLASS_NAME: 'kit95-transfer-queue' },
    propTypes: [
      'TransferQueueProps',
      'TransferItem',
      'TransferAction',
      'TransferAttempt',
      'TransferAttemptEvent',
      'TransferPhase'
    ],
    cssMarkers: ['.kit95-transfer-queue'],
    smokeCheck: {
      component: 'TransferQueue',
      expectedHtml: [
        'aria-label="Transfer queue"',
        'No files in the transfer queue yet.'
      ]
    }
  },
  {
    slug: 'tree-view',
    source: 'TreeView/TreeView.tsx',
    css: { kind: 'static', source: 'TreeView/TreeView.css' },
    extraEntries: [
      ...controlAdapters('tree-view', 'TreeView'),
      {
        exportPath: './tree-view/core',
        source: 'TreeView/core.ts',
        frameworkNeutral: true,
        namedExports: [
          'createTreeViewController',
          'getTreeViewTabStop',
          'toggleTreeNode'
        ]
      }
    ],
    components: ['TreeView'],
    classNames: { TREE_VIEW_CLASS_NAME: 'kit95-tree-view' },
    propTypes: ['TreeViewProps', 'TreeLeaf'],
    cssMarkers: ['.kit95-tree-view', '.kit95-tree-item'],
    smokeCheck: {
      component: 'TreeView',
      props: {
        tree: [
          { id: 1, label: 'Files', items: [{ id: 2, label: 'Letter.txt' }] }
        ],
        defaultExpanded: [1],
        defaultSelected: 2
      },
      expectedHtml: [
        'class="kit95-tree-view"',
        'role="tree"',
        'aria-expanded="true"',
        'role="group"',
        'aria-selected="true"',
        'Letter.txt'
      ]
    }
  },
  {
    slug: 'version-compare',
    source: 'VersionCompare/VersionCompare.tsx',
    css: { kind: 'static', source: 'VersionCompare/VersionCompare.css' },
    extraEntries: controlAdapters('version-compare', 'VersionCompare'),
    components: ['VersionCompare'],
    propTypes: ['VersionCompareProps'],
    cssMarkers: ['.kit95-version-compare'],
    smokeCheck: {
      component: 'VersionCompare',
      props: {
        before: {
          label: 'Local',
          src: 'local.png',
          alt: 'Old ticket',
          width: 200,
          height: 100
        },
        after: {
          label: 'Shared',
          src: 'shared.png',
          alt: 'New ticket',
          width: 200,
          height: 100
        },
        description: 'The price changed.',
        reveal: 30
      },
      expectedHtml: ['type="range"', '30% local, 70% shared']
    }
  },
  {
    slug: 'window',
    source: 'Window/Window.tsx',
    css: { kind: 'static', source: 'Window/Window.css' },
    extraEntries: controlAdapters('window', 'Window'),
    components: ['Window', 'WindowContent', 'WindowHeader'],
    classNames: {
      WINDOW_CLASS_NAME: 'kit95-window',
      WINDOW_CONTENT_CLASS_NAME: 'kit95-window-content',
      WINDOW_HEADER_CLASS_NAME: 'kit95-window-header',
      WINDOW_RESIZE_HANDLE_CLASS_NAME: 'kit95-window-resize-handle'
    },
    propTypes: ['WindowContentProps', 'WindowHeaderProps', 'WindowProps'],
    cssMarkers: [
      '.kit95-window',
      '.kit95-window-header',
      '.kit95-window-content'
    ],
    smokeCheck: {
      component: 'Window',
      props: { resizable: true, shadow: false },
      children: 'Body',
      expectedHtml: [
        'class="kit95-window"',
        'data-shadow="false"',
        'class="kit95-window-resize-handle"',
        'Body'
      ]
    }
  }
];

function assertPosixRelativePath(value: string, label: string): void {
  if (
    !value ||
    value.startsWith('/') ||
    value.startsWith('./') ||
    value.includes('\\') ||
    value.includes('..')
  ) {
    throw new Error(
      `Invalid ${label} "${value}": expected a normalized relative POSIX path`
    );
  }
}

export function stripSourceExtension(sourcePath: string): string {
  assertPosixRelativePath(sourcePath, 'source path');
  return sourcePath.replace(/\.(?:[cm]?tsx?|[cm]?jsx?)$/, '');
}

export function toDistModulePaths(sourcePath: string): {
  readonly entryKey: string;
  readonly js: string;
  readonly dts: string;
} {
  const entryKey = stripSourceExtension(sourcePath);
  return {
    entryKey,
    js: `./dist/${entryKey}.js`,
    dts: `./dist/${entryKey}.d.ts`
  };
}

export function resolvePosixPath(rootDir: string, posixPath: string): string {
  assertPosixRelativePath(posixPath, 'path');
  return resolve(rootDir, ...posixPath.split('/'));
}

function* moduleSources(control: StandaloneControl) {
  yield control.source;
  for (const extra of control.extraEntries ?? []) {
    yield extra.source;
    if (extra.nodeSource) yield extra.nodeSource;
  }
}

export function getStandaloneViteEntries(
  rootDir: string,
  controls: readonly StandaloneControl[] = STANDALONE_CONTROLS
): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const control of controls) {
    for (const source of moduleSources(control)) {
      const { entryKey } = toDistModulePaths(source);
      entries[entryKey] = resolvePosixPath(rootDir, `src/${source}`);
    }
  }
  return entries;
}

export function getStandaloneCssCopies(
  rootDir: string,
  controls: readonly StandaloneControl[] = STANDALONE_CONTROLS
): readonly { readonly src: string; readonly dest: string }[] {
  const copies: { readonly src: string; readonly dest: string }[] = [];
  for (const control of controls) {
    if (control.css.kind === 'static') {
      assertPosixRelativePath(control.css.source, 'CSS source path');
      copies.push({
        src: resolvePosixPath(rootDir, `src/${control.css.source}`),
        dest: resolvePosixPath(rootDir, `dist/${control.css.source}`)
      });
    }
  }
  return copies;
}

export function getControlCssExports(
  control: StandaloneControl
): Record<string, string> {
  if (control.css.kind === 'static') {
    assertPosixRelativePath(control.css.source, 'CSS source path');
    const distTarget = `./dist/${control.css.source}`;
    return {
      [`./${control.slug}.css`]: distTarget,
      [`./${control.css.source}`]: distTarget,
      [`./dist/${control.css.source}`]: distTarget
    };
  }
  assertPosixRelativePath(control.css.distPath, 'CSS dist path');
  return {
    [`./${control.slug}.css`]: `./${control.css.distPath}`
  };
}

export function getControlPackageExports(
  control: StandaloneControl
): Record<string, PackageExportTarget> {
  const mainDist = toDistModulePaths(control.source);
  const react = { types: mainDist.dts, import: mainDist.js };
  const exportsMap: Record<string, PackageExportTarget> = {
    [`./${control.slug}`]: react,
    [`./${control.slug}/react`]: react
  };
  for (const extra of control.extraEntries ?? []) {
    const extraDist = toDistModulePaths(extra.source);
    exportsMap[extra.exportPath] = {
      types: extraDist.dts,
      ...(extra.nodeSource && { node: toDistModulePaths(extra.nodeSource).js }),
      import: extraDist.js
    };
  }
  return {
    ...exportsMap,
    ...getControlCssExports(control)
  };
}

export function buildStandalonePackageExports(
  controls: readonly StandaloneControl[] = STANDALONE_CONTROLS
): Record<string, PackageExportTarget> {
  const exportsMap: Record<string, PackageExportTarget> = {};
  for (const control of controls) {
    Object.assign(exportsMap, getControlPackageExports(control));
  }
  return exportsMap;
}

export function buildPackageExports(
  controls: readonly StandaloneControl[] = STANDALONE_CONTROLS
): Record<string, PackageExportTarget> {
  return {
    '.': {
      types: './dist/index.d.ts',
      import: './dist/index.js'
    },
    './react': {
      types: './dist/react.d.ts',
      import: './dist/react.js'
    },
    './server': {
      types: './dist/server.d.ts',
      import: './dist/server.js'
    },
    './hydrate': {
      types: './dist/hydrate.d.ts',
      import: './dist/hydrate.js'
    },
    './hydrate/angular': {
      types: './dist/hydrate/angular.d.ts',
      import: './dist/hydrate/angular.js'
    },
    './hydrate/solid': {
      types: './dist/hydrate/solid.d.ts',
      import: './dist/hydrate/solid.js'
    },
    './hydrate/svelte': {
      types: './dist/hydrate/svelte.d.ts',
      import: './dist/hydrate/svelte.js'
    },
    './hydrate/vue': {
      types: './dist/hydrate/vue.d.ts',
      import: './dist/hydrate/vue.js'
    },
    './fields/server': {
      types: './dist/fields/server.d.ts',
      import: './dist/fields/server.js'
    },
    './controls.css': './dist/controls.css',
    './button-default.css': './dist/Button/Default.css',
    './date-field.css': './dist/DatePicker/Field.css',
    './reset.css': './dist/reset.css',
    './dist/reset.css': './dist/reset.css',
    './common.css': './dist/common.css',
    './dist/common.css': './dist/common.css',
    './types': {
      types: './dist/types.d.ts'
    },
    './dist/types': {
      types: './dist/types.d.ts'
    },
    ...buildStandalonePackageExports(controls),
    './themes': {
      types: './dist/themes/index.d.ts',
      import: './dist/themes/index.js'
    },
    './themes/*.css': './dist/themes/*.css',
    './themes/*.js': {
      types: './dist/themes/*.d.ts',
      import: './dist/themes/*.js'
    },
    './themes/*': {
      types: './dist/themes/*.d.ts',
      import: './dist/themes/*.js'
    },
    './dist/themes': {
      types: './dist/themes/index.d.ts',
      import: './dist/themes/index.js'
    },
    './dist/themes/*.css': './dist/themes/*.css',
    './dist/themes/*.js': {
      types: './dist/themes/*.d.ts',
      import: './dist/themes/*.js'
    },
    './dist/themes/*': {
      types: './dist/themes/*.d.ts',
      import: './dist/themes/*.js'
    },
    './fonts/*': './dist/fonts/*',
    './dist/fonts/*': './dist/fonts/*',
    './images/*': './dist/images/*',
    './dist/images/*': './dist/images/*',
    './package.json': './package.json'
  };
}

export function collectStaticExportTargets(
  exportsField: Readonly<Record<string, PackageExportTarget>>
): readonly {
  readonly subpath: string;
  readonly condition: string;
  readonly target: string;
}[] {
  const targets: {
    readonly subpath: string;
    readonly condition: string;
    readonly target: string;
  }[] = [];
  for (const [subpath, value] of Object.entries(exportsField)) {
    if (subpath.includes('*')) {
      continue;
    }
    if (typeof value === 'string') {
      targets.push({ subpath, condition: 'default', target: value });
      continue;
    }
    for (const [condition, target] of Object.entries(value)) {
      if (typeof target === 'string' && !target.includes('*')) {
        targets.push({ subpath, condition, target });
      }
    }
  }
  return targets;
}

export function findRemovedExportSubpaths(
  currentExports: Readonly<Record<string, unknown>>,
  nextExports: Readonly<Record<string, unknown>>
): readonly string[] {
  return Object.keys(currentExports).filter(key => !(key in nextExports));
}

export function validateStandaloneControls(
  controls: readonly StandaloneControl[] = STANDALONE_CONTROLS
): void {
  const slugs = new Set<string>();
  const entryKeys = new Set<string>();
  const exportKeys = new Set<string>();
  let previousSlug = '';

  for (const control of controls) {
    if (!/^[a-z0-9-]+$/.test(control.slug)) {
      throw new Error(
        `Invalid standalone control slug "${control.slug}": use lowercase kebab-case`
      );
    }
    if (slugs.has(control.slug)) {
      throw new Error(`Duplicate standalone control slug "${control.slug}"`);
    }
    if (previousSlug && previousSlug.localeCompare(control.slug) > 0) {
      throw new Error(
        `Standalone controls must stay sorted alphabetically by slug ("${control.slug}" appears after "${previousSlug}")`
      );
    }
    slugs.add(control.slug);
    previousSlug = control.slug;

    for (const source of moduleSources(control)) {
      const { entryKey } = toDistModulePaths(source);
      if (entryKeys.has(entryKey)) {
        throw new Error(`Duplicate standalone Vite entry "${entryKey}"`);
      }
      entryKeys.add(entryKey);
    }

    for (const key of Object.keys(getControlPackageExports(control))) {
      if (exportKeys.has(key)) {
        throw new Error(`Duplicate standalone package export "${key}"`);
      }
      exportKeys.add(key);
    }
  }
}
