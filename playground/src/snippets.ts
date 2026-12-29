import type { ThemeKey } from './themes';
import type { StressMode, WorkbenchComponentId } from './types';

export type SelectOptionItem = {
  value: string;
  label: string;
};

export type TabPanelItem = {
  label: string;
  body: string;
};

export const SELECT_ARIA_LABEL = 'Workbench select';
export const SELECT_WIDTH = 240;
export const SELECT_MENU_MAX_HEIGHT = 160;
export const MANY_OPTIONS_COUNT = 1000;
export const TEXT_INPUT_ARIA_LABEL = 'Workbench text input';
export const TEXT_INPUT_MULTILINE_ARIA_LABEL = 'Workbench multiline input';
export const TEXT_INPUT_PLACEHOLDER = 'Type text...';
export const TEXT_INPUT_MULTILINE_ROWS = 4;

export const DEMO_OPTIONS: SelectOptionItem[] = [
  { value: 'win95', label: 'Windows 95' },
  { value: 'win98', label: 'Windows 98' },
  { value: 'winme', label: 'Windows Me' },
  { value: 'winnt', label: 'Windows NT 4.0' }
];

export const WORST_OPTIONS: SelectOptionItem[] = [
  {
    value: 'long-1',
    label:
      'Enterprise Configuration Profile for Multi-Region Failover Clusters (Rev 4.2)'
  },
  {
    value: 'long-2',
    label:
      'UnbrokenIdentifierWithoutSpaces_2026_Production_Build_Artifact_Checksum'
  }
];

export function buildManyOptions(): SelectOptionItem[] {
  return Array.from({ length: MANY_OPTIONS_COUNT }, (_, i) => ({
    value: `item-${i + 1}`,
    label: `Option ${i + 1}`
  }));
}

export function getSelectOptions(
  stress: StressMode,
  manyOptions: SelectOptionItem[]
): SelectOptionItem[] {
  if (stress === 'empty') return [];
  if (stress === 'worst') return WORST_OPTIONS;
  if (stress === 'many') return manyOptions;
  return DEMO_OPTIONS;
}

export function getEffectiveSelectValue(
  options: SelectOptionItem[],
  selectedValue: string
): string {
  if (options.some(o => o.value === selectedValue)) {
    return selectedValue;
  }
  return options[0]?.value ?? '';
}

export const DEMO_TABS: TabPanelItem[] = [
  {
    label: 'General',
    body: 'Configure workstation name, startup tasks, and regional settings.'
  },
  {
    label: 'Display',
    body: 'The display uses 1024 × 768 and 256 colors. CSS variables set the theme.'
  },
  {
    label: 'Network',
    body: 'Primary adapter: TCP/IP enabled. DNS and gateway settings active.'
  },
  {
    label: 'Sounds',
    body: 'System audio scheme: Windows Default. Startup chime enabled.'
  }
];

export const WORST_TABS: TabPanelItem[] = [
  {
    label: 'General workstation settings',
    body: 'Long worst-case configuration panel: workstation hostname WORKSTATION-95-CORP-ALPHA, regional locale overrides, startup scripts, and legacy environment variables.'
  },
  {
    label: 'Display & color calibration',
    body: 'The display uses 1024 × 768, a fallback palette with 256 colors, 200% zoom and custom colors for the selected theme.'
  },
  {
    label: 'Network & TCP/IP adapters',
    body: 'Long worst-case network configuration: Primary adapter TCP/IP v4/v6 enabled, corporate DNS search suffixes, WINS fallback, and gateway routing table.'
  },
  {
    label: 'System audio & alert schemes',
    body: 'Long worst-case audio configuration: Windows Default scheme, startup chime, critical alert bell, and accessibility visual flash fallback.'
  }
];

export function getTabPanels(stress: StressMode): TabPanelItem[] {
  return stress === 'worst' ? WORST_TABS : DEMO_TABS;
}

export function getButtonLabel(stress: StressMode, clicks: number): string {
  if (stress === 'empty') return 'OK';
  if (stress === 'worst') {
    return 'Apply network configuration and restart workstation service';
  }
  if (stress === 'many') return `Apply changes (${clicks} clicks)`;
  return 'Save settings';
}

export function getCheckboxLabel(stress: StressMode): string {
  return stress === 'worst'
    ? 'Synchronize all local environment variables across workstation profiles'
    : 'Enable startup sound';
}

function formatJsxText(text: string): string {
  if (/[{}<>\r\n]/.test(text) || /^\s|\s$/.test(text)) {
    return `{${JSON.stringify(text)}}`;
  }
  return text;
}

function formatJsxAttrValue(text: string): string {
  if (/["\\\r\n]/.test(text)) {
    return `{${JSON.stringify(text)}}`;
  }
  return JSON.stringify(text);
}

function formatOptionItems(options: SelectOptionItem[]): string {
  const entries = options.map(opt => {
    const val = JSON.stringify(opt.value);
    const lbl = JSON.stringify(opt.label);
    if (val.length + lbl.length <= 52) {
      return `  { value: ${val}, label: ${lbl} }`;
    }
    return `  {\n    value: ${val},\n    label: ${lbl}\n  }`;
  });
  return `const options = [\n${entries.join(',\n')}\n];`;
}

function formatTabPanels(panels: TabPanelItem[]): string {
  const entries = panels.map(
    panel =>
      `  {\n    label: ${JSON.stringify(panel.label)},\n    body: ${JSON.stringify(panel.body)}\n  }`
  );
  return `const tabPanels = [\n${entries.join(',\n')}\n];`;
}

export type WorkbenchSnippetState =
  | {
      activeComponent: 'button';
      variant: 'default' | 'raised' | 'flat' | 'thin';
      size: 'sm' | 'md' | 'lg';
      primary: boolean;
      active: boolean;
      disabled: boolean;
      fullWidth: boolean;
      label: string;
      stress?: StressMode;
      clicks?: number;
    }
  | {
      activeComponent: 'textInput';
      variant: 'default' | 'flat';
      multiline: boolean;
      fullWidth: boolean;
      disabled: boolean;
      value: string;
    }
  | {
      activeComponent: 'select';
      variant: 'default' | 'flat';
      disabled: boolean;
      stress: StressMode;
      options: SelectOptionItem[];
      value: string;
      width?: number;
      menuMaxHeight?: number;
    }
  | {
      activeComponent: 'progressBar';
      variant: 'default' | 'tile';
      value: number;
      hideValue: boolean;
    }
  | {
      activeComponent: 'tabs';
      rows: 1 | 2;
      activeTab: number;
      stress: StressMode;
    }
  | {
      activeComponent: 'choice';
      variant: 'default' | 'flat';
      disabled: boolean;
      checked: boolean;
      indeterminate: boolean;
      radioValue: string;
      checkboxLabel: string;
    };

export function buildComponentJsxSnippet(state: WorkbenchSnippetState): string {
  switch (state.activeComponent) {
    case 'button': {
      const props: string[] = [];
      if (state.variant !== 'default') {
        props.push(`variant=${JSON.stringify(state.variant)}`);
      }
      if (state.size !== 'md') {
        props.push(`size=${JSON.stringify(state.size)}`);
      }
      if (state.primary) props.push('primary');
      if (state.active) props.push('active');
      if (state.disabled) props.push('disabled');
      if (state.fullWidth) props.push('fullWidth');
      if (state.stress === 'many') {
        const initialClicks = state.clicks ?? 0;
        props.push('onClick={() => setClicks(c => c + 1)}');
        const propStr = props.length ? ` ${props.join(' ')}` : '';
        return `import { useState } from 'react';\nimport { Button } from 'kit95';\n\nexport function Example() {\n  const [clicks, setClicks] = useState(${initialClicks});\n  return (\n    <Button${propStr}>\n      Apply changes ({clicks} clicks)\n    </Button>\n  );\n}`;
      }
      const propStr = props.length ? ` ${props.join(' ')}` : '';
      return `import { Button } from 'kit95';\n\nexport function Example() {\n  return (\n    <Button${propStr}>\n      ${formatJsxText(state.label)}\n    </Button>\n  );\n}`;
    }
    case 'textInput': {
      const ariaLabel = state.multiline
        ? TEXT_INPUT_MULTILINE_ARIA_LABEL
        : TEXT_INPUT_ARIA_LABEL;
      const props: string[] = [];
      if (state.variant !== 'default') {
        props.push(`variant=${JSON.stringify(state.variant)}`);
      }
      if (state.multiline) {
        props.push(`multiline rows={${TEXT_INPUT_MULTILINE_ROWS}}`);
      }
      if (state.fullWidth) props.push('fullWidth');
      if (state.disabled) props.push('disabled');
      props.push('value={value}');
      props.push(`placeholder=${formatJsxAttrValue(TEXT_INPUT_PLACEHOLDER)}`);
      props.push(`aria-label=${formatJsxAttrValue(ariaLabel)}`);
      props.push(
        state.multiline
          ? 'onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setValue(e.target.value)}'
          : 'onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}'
      );
      return `import { type ChangeEvent, useState } from 'react';\nimport { TextInput } from 'kit95';\n\nexport function Example() {\n  const [value, setValue] = useState(${JSON.stringify(state.value)});\n  return (\n    <TextInput\n      ${props.join('\n      ')}\n    />\n  );\n}`;
    }
    case 'select': {
      const width = state.width ?? SELECT_WIDTH;
      const menuMaxHeight = state.menuMaxHeight ?? SELECT_MENU_MAX_HEIGHT;
      const isDisabled = state.disabled || state.options.length === 0;
      const props: string[] = [
        `aria-label=${formatJsxAttrValue(SELECT_ARIA_LABEL)}`
      ];
      if (state.variant !== 'default') {
        props.push(`variant=${JSON.stringify(state.variant)}`);
      }
      if (isDisabled) props.push('disabled');
      props.push('options={options}');
      props.push('value={value}');
      props.push('onChange={option => setValue(String(option.value))}');
      props.push(`menuMaxHeight={${menuMaxHeight}}`);
      props.push(`width={${width}}`);

      let optionsDecl: string;
      if (state.stress === 'empty' || state.options.length === 0) {
        optionsDecl =
          'const options: Array<{ value: string; label: string }> = [];';
      } else if (state.stress === 'many') {
        optionsDecl = `const options = Array.from({ length: ${state.options.length} }, (_, i) => ({\n  value: \`item-\${i + 1}\`,\n  label: \`Option \${i + 1}\`\n}));`;
      } else {
        optionsDecl = formatOptionItems(state.options);
      }

      return `import { useState } from 'react';\nimport { Select } from 'kit95';\n\n${optionsDecl}\n\nexport function Example() {\n  const [value, setValue] = useState<string>(${JSON.stringify(state.value)});\n  return (\n    <Select\n      ${props.join('\n      ')}\n    />\n  );\n}`;
    }
    case 'progressBar': {
      const props: string[] = [];
      if (state.variant !== 'default') {
        props.push(`variant=${JSON.stringify(state.variant)}`);
      }
      props.push(`value={${state.value}}`);
      if (state.hideValue) props.push('hideValue');
      return `import { ProgressBar } from 'kit95';\n\nexport function Example() {\n  return <ProgressBar aria-label="Copying files" ${props.join(' ')} />;\n}`;
    }
    case 'tabs': {
      const panels = getTabPanels(state.stress);
      const rowProp = state.rows === 2 ? '\n        rows={2}' : '';
      return `import { useState } from 'react';\nimport { Tabs, Tab, TabBody } from 'kit95';\n\n${formatTabPanels(panels)}\n\nexport function Example() {\n  const [activeTab, setActiveTab] = useState<number>(${state.activeTab});\n  return (\n    <div>\n      <Tabs\n        value={activeTab}\n        onChange={(value: number) => setActiveTab(value)}${rowProp}\n      >\n        {tabPanels.map((panel, index) => (\n          <Tab key={panel.label} value={index} title={panel.label}>\n            {panel.label}\n          </Tab>\n        ))}\n      </Tabs>\n      <TabBody>{tabPanels[activeTab]?.body}</TabBody>\n    </div>\n  );\n}`;
    }
    case 'choice': {
      const common: string[] = [];
      if (state.variant !== 'default') {
        common.push(`variant=${JSON.stringify(state.variant)}`);
      }
      if (state.disabled) common.push('disabled');
      const commonStr = common.length ? ` ${common.join(' ')}` : '';
      const indetStr = state.indeterminate ? ' indeterminate' : '';
      return `import { type ChangeEvent, useState } from 'react';\nimport { Checkbox, Radio } from 'kit95';\n\nexport function Example() {\n  const [checked, setChecked] = useState(${state.checked});\n  const [mode, setMode] = useState(${JSON.stringify(state.radioValue)});\n  return (\n    <div>\n      <Checkbox${commonStr}${indetStr}\n        checked={checked}\n        onChange={(e: ChangeEvent<HTMLInputElement>) => setChecked(e.target.checked)}\n        label=${formatJsxAttrValue(state.checkboxLabel)}\n      />\n      <Radio${commonStr}\n        checked={mode === 'standard'}\n        value="standard"\n        onChange={(e: ChangeEvent<HTMLInputElement>) => setMode(e.target.value)}\n        label="Standard"\n        name="mode"\n      />\n      <Radio${commonStr}\n        checked={mode === 'compact'}\n        value="compact"\n        onChange={(e: ChangeEvent<HTMLInputElement>) => setMode(e.target.value)}\n        label="Compact"\n        name="mode"\n      />\n    </div>\n  );\n}`;
    }
  }
}

const COMP_IMPORT_MAP: Record<WorkbenchComponentId, string> = {
  button: 'Button',
  textInput: 'TextInput',
  select: 'Select',
  progressBar: 'ProgressBar',
  tabs: 'Tabs, Tab, TabBody',
  choice: 'Checkbox, Radio'
};

export function buildAppSetupSnippet(
  activeComponent: WorkbenchComponentId,
  themeKey: ThemeKey
): string {
  const imports = COMP_IMPORT_MAP[activeComponent];
  return `// Save the ${imports} code from Component JSX in Example.tsx.
import { Example } from './Example';
${buildStyleImports(themeKey)}

export function App() {
  return <Example />;
}`;
}

export function buildDocsSetupSnippet(themeKey: ThemeKey) {
  return `import { Button, Window, WindowHeader, WindowContent } from 'kit95';
${buildStyleImports(themeKey)}

export function App() {
  return (
    <Window>
      <WindowHeader>Hello Kit95</WindowHeader>
      <WindowContent>
        <Button primary>Continue</Button>
      </WindowContent>
    </Window>
  );
}`;
}

function buildStyleImports(themeKey: ThemeKey) {
  return `import 'kit95/reset.css';
import 'kit95/themes/${themeKey}.css';
import 'kit95/controls.css';`;
}
