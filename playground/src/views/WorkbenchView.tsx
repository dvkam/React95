import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  Frame,
  GroupBox,
  ProgressBar,
  Radio,
  Select,
  Slider,
  Tab,
  TabBody,
  Tabs,
  TextInput
} from 'react95';
import type { ThemeKey } from '../themes';
import type { StressMode, WorkbenchComponentId } from '../types';

type CodeTab = 'jsx' | 'setup';

const COMPONENT_LIST: Array<{ id: WorkbenchComponentId; label: string }> = [
  { id: 'button', label: 'Button' },
  { id: 'textInput', label: 'TextInput' },
  { id: 'select', label: 'Select' },
  { id: 'progressBar', label: 'ProgressBar' },
  { id: 'tabs', label: 'Tabs' },
  { id: 'choice', label: 'Checkbox / Radio' }
];

const STRESS_MODES: Array<{ id: StressMode; label: string }> = [
  { id: 'demo', label: 'Demo' },
  { id: 'worst', label: 'Worst case' },
  { id: 'empty', label: 'Empty' },
  { id: 'many', label: '1,000 rows' }
];

const DEMO_OPTIONS = [
  { value: 'win95', label: 'Windows 95' },
  { value: 'win98', label: 'Windows 98' },
  { value: 'winme', label: 'Windows Me' },
  { value: 'winnt', label: 'Windows NT 4.0' }
];

const WORST_OPTIONS = [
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

function buildManyOptions() {
  return Array.from({ length: 1000 }, (_, i) => ({
    value: `item-${i + 1}`,
    label: `Option ${i + 1}`
  }));
}

const APPLICABLE_STRESS_MODES: Record<WorkbenchComponentId, StressMode[]> = {
  button: ['demo', 'worst'],
  textInput: ['demo', 'worst', 'empty'],
  select: ['demo', 'worst', 'empty', 'many'],
  progressBar: ['demo', 'empty'],
  tabs: ['demo', 'worst'],
  choice: ['demo', 'worst']
};

export function WorkbenchView({
  activeComponent,
  onSelectComponent,
  themeKey,
  stress,
  onChangeStress,
  rtl,
  onToggleRtl,
  zoom200,
  onToggleZoom200,
  onStatus
}: {
  activeComponent: WorkbenchComponentId;
  onSelectComponent: (id: WorkbenchComponentId) => void;
  themeKey: ThemeKey;
  stress: StressMode;
  onChangeStress: (mode: StressMode) => void;
  rtl: boolean;
  onToggleRtl: () => void;
  zoom200: boolean;
  onToggleZoom200: () => void;
  onStatus: (msg: string) => void;
}) {
  const [codeTab, setCodeTab] = useState<CodeTab>('jsx');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const applicableModes = APPLICABLE_STRESS_MODES[activeComponent];

  useEffect(() => {
    if (!applicableModes.includes(stress)) {
      onChangeStress('demo');
    }
  }, [activeComponent, applicableModes, stress, onChangeStress]);

  // Button props
  const [btnVariant, setBtnVariant] = useState<
    'default' | 'raised' | 'flat' | 'thin'
  >('default');
  const [btnSize, setBtnSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [btnPrimary, setBtnPrimary] = useState(false);
  const [btnActive, setBtnActive] = useState(false);
  const [btnDisabled, setBtnDisabled] = useState(false);
  const [btnFullWidth, setBtnFullWidth] = useState(false);
  const [btnClicks, setBtnClicks] = useState(0);

  // TextInput props
  const [inputVariant, setInputVariant] = useState<'default' | 'flat'>(
    'default'
  );
  const [inputMultiline, setInputMultiline] = useState(false);
  const [inputFullWidth, setInputFullWidth] = useState(true);
  const [inputDisabled, setInputDisabled] = useState(false);
  const [inputValue, setInputValue] = useState('C:\\WINDOWS\\SYSTEM32');

  // Select props
  const [selectVariant, setSelectVariant] = useState<'default' | 'flat'>(
    'default'
  );
  const [selectDisabled, setSelectDisabled] = useState(false);
  const [selectValue, setSelectValue] = useState<string>('win95');

  // ProgressBar props
  const [progressVariant, setProgressVariant] = useState<'default' | 'tile'>(
    'tile'
  );
  const [progressValue, setProgressValue] = useState(64);
  const [progressHideValue, setProgressHideValue] = useState(false);

  // Tabs props
  const [tabRows, setTabRows] = useState<1 | 2>(1);
  const [activeTab, setActiveTab] = useState<number>(0);

  // Checkbox / Radio props
  const [choiceVariant, setChoiceVariant] = useState<'default' | 'flat'>(
    'default'
  );
  const [choiceDisabled, setChoiceDisabled] = useState(false);
  const [checkedA, setCheckedA] = useState(true);
  const [indeterminate, setIndeterminate] = useState(false);
  const [radioValue, setRadioValue] = useState('standard');

  const manyOptions = useMemo(() => buildManyOptions(), []);

  const selectOptions = useMemo(() => {
    if (stress === 'empty') return [];
    if (stress === 'worst') return WORST_OPTIONS;
    if (stress === 'many') return manyOptions;
    return DEMO_OPTIONS;
  }, [stress, manyOptions]);

  const effectiveSelectValue = useMemo(() => {
    if (selectOptions.some(o => o.value === selectValue)) {
      return selectValue;
    }
    return selectOptions[0]?.value ?? '';
  }, [selectOptions, selectValue]);

  const buttonLabel = useMemo(() => {
    if (stress === 'empty') return 'OK';
    if (stress === 'worst') {
      return 'Apply network configuration and restart workstation service';
    }
    if (stress === 'many') return `Apply changes (${btnClicks} clicks)`;
    return 'Save settings';
  }, [stress, btnClicks]);

  const [prevStress, setPrevStress] = useState<StressMode>(stress);
  if (prevStress !== stress) {
    setPrevStress(stress);
    if (stress === 'empty') {
      setInputValue('');
      setProgressValue(0);
    } else if (stress === 'worst') {
      setInputValue(
        'Long input value without breaks: C:\\ProgramFiles\\React95\\Workstation\\Profiles\\DefaultUser\\Settings.ini'
      );
    } else {
      setInputValue('C:\\WINDOWS\\SYSTEM32');
      setProgressValue(64);
    }
  }

  const jsxSnippet = useMemo(() => {
    switch (activeComponent) {
      case 'button': {
        const props: string[] = [];
        if (btnVariant !== 'default') props.push(`variant="${btnVariant}"`);
        if (btnSize !== 'md') props.push(`size="${btnSize}"`);
        if (btnPrimary) props.push('primary');
        if (btnActive) props.push('active');
        if (btnDisabled) props.push('disabled');
        if (btnFullWidth) props.push('fullWidth');
        const propStr = props.length ? ` ${props.join(' ')}` : '';
        return `import { Button } from 'react95';\n\nexport function Example() {\n  return (\n    <Button${propStr}>\n      ${buttonLabel}\n    </Button>\n  );\n}`;
      }
      case 'textInput': {
        const props: string[] = [];
        if (inputVariant !== 'default') props.push(`variant="${inputVariant}"`);
        if (inputMultiline) props.push('multiline rows={4}');
        if (inputFullWidth) props.push('fullWidth');
        if (inputDisabled) props.push('disabled');
        props.push('value={value}');
        props.push(
          inputMultiline
            ? 'onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setValue(e.target.value)}'
            : 'onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}'
        );
        return `import { type ChangeEvent, useState } from 'react';\nimport { TextInput } from 'react95';\n\nexport function Example() {\n  const [value, setValue] = useState(${JSON.stringify(inputValue)});\n  return (\n    <TextInput\n      ${props.join('\n      ')}\n    />\n  );\n}`;
      }
      case 'select': {
        const props: string[] = [];
        if (selectVariant !== 'default')
          props.push(`variant="${selectVariant}"`);
        if (selectDisabled || selectOptions.length === 0)
          props.push('disabled');
        props.push('options={options}');
        props.push('value={value}');
        props.push('onChange={option => setValue(String(option.value))}');
        props.push('menuMaxHeight={160}');
        props.push('width={220}');
        return `import { useState } from 'react';\nimport { Select } from 'react95';\n\nconst options = [\n  { value: 'win95', label: 'Windows 95' },\n  { value: 'win98', label: 'Windows 98' },\n  { value: 'winme', label: 'Windows Me' },\n  { value: 'winnt', label: 'Windows NT 4.0' }\n];\n\nexport function Example() {\n  const [value, setValue] = useState<string>('win95');\n  return (\n    <Select\n      ${props.join('\n      ')}\n    />\n  );\n}`;
      }
      case 'progressBar': {
        const props: string[] = [];
        if (progressVariant !== 'default')
          props.push(`variant="${progressVariant}"`);
        props.push(`value={${progressValue}}`);
        if (progressHideValue) props.push('hideValue');
        return `import { ProgressBar } from 'react95';\n\nexport function Example() {\n  return <ProgressBar ${props.join(' ')} />;\n}`;
      }
      case 'tabs': {
        const rowProp = tabRows === 2 ? ' rows={2}' : '';
        return `import { useState } from 'react';\nimport { Tabs, Tab, TabBody } from 'react95';\n\nexport function Example() {\n  const [activeTab, setActiveTab] = useState<number>(0);\n  return (\n    <div>\n      <Tabs\n        value={activeTab}\n        onChange={(value: number) => setActiveTab(value)}${rowProp}\n      >\n        <Tab value={0}>General</Tab>\n        <Tab value={1}>Display</Tab>\n        <Tab value={2}>Network</Tab>\n        <Tab value={3}>Sounds</Tab>\n      </Tabs>\n      <TabBody>Panel content for tab {activeTab}</TabBody>\n    </div>\n  );\n}`;
      }
      case 'choice': {
        const common: string[] = [];
        if (choiceVariant !== 'default')
          common.push(`variant="${choiceVariant}"`);
        if (choiceDisabled) common.push('disabled');
        const commonStr = common.length ? ` ${common.join(' ')}` : '';
        const indetStr = indeterminate ? ' indeterminate' : '';
        return `import { type ChangeEvent, useState } from 'react';\nimport { Checkbox, Radio } from 'react95';\n\nexport function Example() {\n  const [checked, setChecked] = useState(true);\n  const [mode, setMode] = useState('standard');\n  return (\n    <div>\n      <Checkbox${commonStr}${indetStr}\n        checked={checked}\n        onChange={(e: ChangeEvent<HTMLInputElement>) => setChecked(e.target.checked)}\n        label="Enable audio"\n      />\n      <Radio${commonStr}\n        checked={mode === 'standard'}\n        value="standard"\n        onChange={(e: ChangeEvent<HTMLInputElement>) => setMode(e.target.value)}\n        label="Standard"\n        name="mode"\n      />\n      <Radio${commonStr}\n        checked={mode === 'compact'}\n        value="compact"\n        onChange={(e: ChangeEvent<HTMLInputElement>) => setMode(e.target.value)}\n        label="Compact"\n        name="mode"\n      />\n    </div>\n  );\n}`;
      }
    }
  }, [
    activeComponent,
    btnVariant,
    btnSize,
    btnPrimary,
    btnActive,
    btnDisabled,
    btnFullWidth,
    buttonLabel,
    inputVariant,
    inputMultiline,
    inputFullWidth,
    inputDisabled,
    inputValue,
    selectVariant,
    selectDisabled,
    selectOptions.length,
    progressVariant,
    progressValue,
    progressHideValue,
    tabRows,
    choiceVariant,
    choiceDisabled,
    indeterminate
  ]);

  const setupSnippet = useMemo(() => {
    const compImportMap: Record<WorkbenchComponentId, string> = {
      button: 'Button',
      textInput: 'TextInput',
      select: 'Select',
      progressBar: 'ProgressBar',
      tabs: 'Tabs, Tab, TabBody',
      choice: 'Checkbox, Radio'
    };
    const imports = compImportMap[activeComponent];
    return `import { createGlobalStyle, ThemeProvider } from 'styled-components';
import { ${imports}, styleReset } from 'react95';
import ${themeKey} from 'react95/dist/themes/${themeKey}';

const GlobalStyles = createGlobalStyle\`
  \${styleReset}
\`;

export function App() {
  return (
    <ThemeProvider theme={${themeKey}}>
      <GlobalStyles />
      {/* Render ${imports} here */}
    </ThemeProvider>
  );
}`;
  }, [activeComponent, themeKey]);

  const activeSnippet = codeTab === 'jsx' ? jsxSnippet : setupSnippet;

  const a11yNotes: Record<WorkbenchComponentId, string> = {
    button:
      'Uses native <button>. Space and Enter activate. Focus ring uses theme.focusSecondary.',
    textInput:
      'Uses native <input> or <textarea> when multiline is true. Pair with a visible label or aria-label.',
    select:
      'Supports Space, Enter, Up, Down, Home, End, and Escape. Use menuMaxHeight for long option lists.',
    progressBar:
      'Displays progress as a continuous bar or tiled blocks. Keep value between 0 and 100.',
    tabs: 'Use rows={2} for multi-row tab sets. Selected row moves to the bottom to connect with TabBody.',
    choice:
      'Checkbox supports indeterminate state. Group Radio buttons with a shared name attribute.'
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopied(true);
      onStatus('Copied code snippet to clipboard.');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1600);
    } catch {
      onStatus('Clipboard access unavailable in this context.');
    }
  };

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Component workbench</h1>
          <p>
            Test real React95 components across props, data sizes, text
            direction, and zoom. Code snippets match the current library API.
          </p>
        </div>
      </div>

      <div
        className='pg-segmented pg-comp-selector'
        role='radiogroup'
        aria-label='Select component'
      >
        {COMPONENT_LIST.map(comp => (
          <Button
            key={comp.id}
            size='sm'
            active={activeComponent === comp.id}
            role='radio'
            aria-checked={activeComponent === comp.id}
            onClick={() => {
              onSelectComponent(comp.id);
              onStatus(`Workbench switched to ${comp.label}.`);
            }}
          >
            {comp.label}
          </Button>
        ))}
      </div>

      <div className='pg-workbench-grid'>
        <div className='pg-stage-wrap'>
          <Frame variant='window' className='pg-stage-bar'>
            <div
              className='pg-segmented'
              role='radiogroup'
              aria-label='Test data mode'
            >
              {STRESS_MODES.map(mode => {
                const isApplicable = applicableModes.includes(mode.id);
                return (
                  <Button
                    key={mode.id}
                    size='sm'
                    disabled={!isApplicable}
                    active={stress === mode.id}
                    role='radio'
                    aria-checked={stress === mode.id}
                    onClick={() => {
                      onChangeStress(mode.id);
                      onStatus(`Test data mode: ${mode.label}.`);
                    }}
                  >
                    {mode.label}
                  </Button>
                );
              })}
            </div>
            <div className='pg-segmented'>
              <Button
                size='sm'
                active={rtl}
                aria-pressed={rtl}
                onClick={onToggleRtl}
              >
                RTL
              </Button>
              <Button
                size='sm'
                active={zoom200}
                aria-pressed={zoom200}
                onClick={onToggleZoom200}
              >
                200% zoom
              </Button>
            </div>
          </Frame>

          <Frame
            variant='field'
            className='pg-stage'
            dir={rtl ? 'rtl' : 'ltr'}
            data-zoom={zoom200 ? 'true' : 'false'}
            data-component={activeComponent}
            data-testid='workbench-stage'
          >
            <div
              className='pg-stage-inner'
              style={{
                maxWidth: zoom200
                  ? undefined
                  : activeComponent === 'tabs'
                    ? 460
                    : 380
              }}
            >
              {activeComponent === 'button' && (
                <>
                  <Button
                    variant={btnVariant}
                    size={btnSize}
                    primary={btnPrimary}
                    active={btnActive}
                    disabled={btnDisabled}
                    fullWidth={btnFullWidth}
                    onClick={() => {
                      setBtnClicks(c => c + 1);
                      onStatus(`Button clicked (${btnClicks + 1}).`);
                    }}
                  >
                    {buttonLabel}
                  </Button>
                  <div className='pg-tabular' style={{ fontSize: 12 }}>
                    Clicks: <strong>{btnClicks}</strong>
                  </div>
                </>
              )}

              {activeComponent === 'textInput' && (
                <div style={{ width: '100%' }}>
                  {inputMultiline ? (
                    <TextInput
                      variant={inputVariant}
                      multiline
                      rows={4}
                      fullWidth={inputFullWidth}
                      disabled={inputDisabled}
                      value={inputValue}
                      placeholder='Type text...'
                      aria-label='Workbench multiline input'
                      onChange={e => setInputValue(e.target.value)}
                    />
                  ) : (
                    <TextInput
                      variant={inputVariant}
                      fullWidth={inputFullWidth}
                      disabled={inputDisabled}
                      value={inputValue}
                      placeholder='Type text...'
                      aria-label='Workbench text input'
                      onChange={e => setInputValue(e.target.value)}
                    />
                  )}
                </div>
              )}

              {activeComponent === 'select' && (
                <div
                  style={{
                    width: zoom200 ? 'max-content' : '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: zoom200 ? 'flex-start' : 'center',
                    gap: 8
                  }}
                >
                  <Select
                    aria-label='Workbench select'
                    variant={selectVariant}
                    disabled={selectDisabled || selectOptions.length === 0}
                    options={selectOptions}
                    value={effectiveSelectValue}
                    menuMaxHeight={160}
                    width={240}
                    onChange={opt => {
                      setSelectValue(String(opt.value));
                      onStatus(`Selected option: ${opt.label || opt.value}.`);
                    }}
                  />
                  <div className='pg-tabular' style={{ fontSize: 12 }}>
                    Options: <strong>{selectOptions.length}</strong> | Value:{' '}
                    <strong>{effectiveSelectValue || '(none)'}</strong>
                  </div>
                </div>
              )}

              {activeComponent === 'progressBar' && (
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10
                  }}
                >
                  <ProgressBar
                    variant={progressVariant}
                    value={progressValue}
                    hideValue={progressHideValue}
                  />
                  <div className='pg-tabular' style={{ fontSize: 12 }}>
                    Progress: <strong>{progressValue}%</strong>
                  </div>
                </div>
              )}

              {activeComponent === 'tabs' && (
                <div className='pg-tabs-demo'>
                  <Tabs
                    value={activeTab}
                    rows={tabRows}
                    onChange={value => {
                      setActiveTab(Number(value));
                      onStatus(`Switched to tab ${Number(value) + 1}.`);
                    }}
                  >
                    {(stress === 'worst'
                      ? [
                          'General workstation settings',
                          'Display & color calibration',
                          'Network & TCP/IP adapters',
                          'System audio & alert schemes'
                        ]
                      : ['General', 'Display', 'Network', 'Sounds']
                    ).map((label, index) => (
                      <Tab key={index} value={index} title={label}>
                        <span className='pg-tab-label'>{label}</span>
                      </Tab>
                    ))}
                  </Tabs>
                  <TabBody style={{ minHeight: 74, fontSize: 13 }}>
                    {activeTab === 0 &&
                      (stress === 'worst'
                        ? 'Long worst-case configuration panel: workstation hostname WORKSTATION-95-CORP-ALPHA, regional locale overrides, startup scripts, and legacy environment variables.'
                        : 'Configure workstation name, startup tasks, and regional settings.')}
                    {activeTab === 1 &&
                      (stress === 'worst'
                        ? 'Long worst-case display settings: 1024x768, 256-color palette fallback, 200% zoom scaling verification, and ThemeProvider token overrides.'
                        : 'Resolution: 1024x768, 256 colors. Theme tokens come from ThemeProvider.')}
                    {activeTab === 2 &&
                      (stress === 'worst'
                        ? 'Long worst-case network configuration: Primary adapter TCP/IP v4/v6 enabled, corporate DNS search suffixes, WINS fallback, and gateway routing table.'
                        : 'Primary adapter: TCP/IP enabled. DNS and gateway settings active.')}
                    {activeTab === 3 &&
                      (stress === 'worst'
                        ? 'Long worst-case audio configuration: Windows Default scheme, startup chime, critical alert bell, and accessibility visual flash fallback.'
                        : 'System audio scheme: Windows Default. Startup chime enabled.')}
                  </TabBody>
                </div>
              )}

              {activeComponent === 'choice' && (
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    alignItems: 'flex-start'
                  }}
                >
                  <Checkbox
                    variant={choiceVariant}
                    disabled={choiceDisabled}
                    checked={checkedA}
                    indeterminate={indeterminate}
                    onChange={() => setCheckedA(v => !v)}
                    label={
                      stress === 'worst'
                        ? 'Synchronize all local environment variables across workstation profiles'
                        : 'Enable startup sound'
                    }
                  />
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <Radio
                      variant={choiceVariant}
                      disabled={choiceDisabled}
                      checked={radioValue === 'standard'}
                      value='standard'
                      name='wb-mode'
                      label='Standard'
                      onChange={e => setRadioValue(e.target.value)}
                    />
                    <Radio
                      variant={choiceVariant}
                      disabled={choiceDisabled}
                      checked={radioValue === 'compact'}
                      value='compact'
                      name='wb-mode'
                      label='Compact'
                      onChange={e => setRadioValue(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          </Frame>

          <GroupBox label='Code output' className='pg-code-group'>
            <div className='pg-code-header'>
              <div
                className='pg-segmented'
                role='tablist'
                aria-label='Code tabs'
              >
                <Button
                  size='sm'
                  role='tab'
                  aria-selected={codeTab === 'jsx'}
                  active={codeTab === 'jsx'}
                  onClick={() => setCodeTab('jsx')}
                >
                  Component JSX
                </Button>
                <Button
                  size='sm'
                  role='tab'
                  aria-selected={codeTab === 'setup'}
                  active={codeTab === 'setup'}
                  onClick={() => setCodeTab('setup')}
                >
                  App setup
                </Button>
              </div>
              <Button
                size='sm'
                onClick={() => {
                  void handleCopy();
                }}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <Frame
              variant='field'
              style={{ padding: 0, display: 'block', width: '100%' }}
            >
              <pre className='pg-code-box'>{activeSnippet}</pre>
            </Frame>
          </GroupBox>
        </div>

        <GroupBox label='Prop controls'>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activeComponent === 'button' && (
              <>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12
                  }}
                >
                  <span>variant</span>
                  <select
                    className='pg-native-select'
                    value={btnVariant}
                    onChange={e =>
                      setBtnVariant(
                        e.target.value as 'default' | 'raised' | 'flat' | 'thin'
                      )
                    }
                  >
                    <option value='default'>default</option>
                    <option value='raised'>raised</option>
                    <option value='flat'>flat</option>
                    <option value='thin'>thin</option>
                  </select>
                </label>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12
                  }}
                >
                  <span>size</span>
                  <select
                    className='pg-native-select'
                    value={btnSize}
                    onChange={e =>
                      setBtnSize(e.target.value as 'sm' | 'md' | 'lg')
                    }
                  >
                    <option value='sm'>sm</option>
                    <option value='md'>md</option>
                    <option value='lg'>lg</option>
                  </select>
                </label>
                <Checkbox
                  checked={btnPrimary}
                  onChange={() => setBtnPrimary(v => !v)}
                  label='primary'
                />
                <Checkbox
                  checked={btnActive}
                  onChange={() => setBtnActive(v => !v)}
                  label='active'
                />
                <Checkbox
                  checked={btnDisabled}
                  onChange={() => setBtnDisabled(v => !v)}
                  label='disabled'
                />
                <Checkbox
                  checked={btnFullWidth}
                  onChange={() => setBtnFullWidth(v => !v)}
                  label='fullWidth'
                />
              </>
            )}

            {activeComponent === 'textInput' && (
              <>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12
                  }}
                >
                  <span>variant</span>
                  <select
                    className='pg-native-select'
                    value={inputVariant}
                    onChange={e =>
                      setInputVariant(e.target.value as 'default' | 'flat')
                    }
                  >
                    <option value='default'>default</option>
                    <option value='flat'>flat</option>
                  </select>
                </label>
                <Checkbox
                  checked={inputMultiline}
                  onChange={() => setInputMultiline(v => !v)}
                  label='multiline'
                />
                <Checkbox
                  checked={inputFullWidth}
                  onChange={() => setInputFullWidth(v => !v)}
                  label='fullWidth'
                />
                <Checkbox
                  checked={inputDisabled}
                  onChange={() => setInputDisabled(v => !v)}
                  label='disabled'
                />
              </>
            )}

            {activeComponent === 'select' && (
              <>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12
                  }}
                >
                  <span>variant</span>
                  <select
                    className='pg-native-select'
                    value={selectVariant}
                    onChange={e =>
                      setSelectVariant(e.target.value as 'default' | 'flat')
                    }
                  >
                    <option value='default'>default</option>
                    <option value='flat'>flat</option>
                  </select>
                </label>
                <Checkbox
                  checked={selectDisabled}
                  onChange={() => setSelectDisabled(v => !v)}
                  label='disabled'
                />
              </>
            )}

            {activeComponent === 'progressBar' && (
              <>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12
                  }}
                >
                  <span>variant</span>
                  <select
                    className='pg-native-select'
                    value={progressVariant}
                    onChange={e =>
                      setProgressVariant(e.target.value as 'default' | 'tile')
                    }
                  >
                    <option value='tile'>tile</option>
                    <option value='default'>default</option>
                  </select>
                </label>
                <div style={{ fontSize: 12 }}>
                  <div className='pg-tabular' style={{ marginBottom: 4 }}>
                    value: <strong>{progressValue}</strong>
                  </div>
                  <Slider
                    min={0}
                    max={100}
                    step={2}
                    value={progressValue}
                    onChange={val => setProgressValue(val)}
                  />
                </div>
                <Checkbox
                  checked={progressHideValue}
                  onChange={() => setProgressHideValue(v => !v)}
                  label='hideValue'
                />
              </>
            )}

            {activeComponent === 'tabs' && (
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  fontSize: 12
                }}
              >
                <span>rows</span>
                <select
                  className='pg-native-select'
                  value={tabRows}
                  onChange={e =>
                    setTabRows(Number(e.target.value) === 2 ? 2 : 1)
                  }
                >
                  <option value={1}>1 row</option>
                  <option value={2}>2 rows</option>
                </select>
              </label>
            )}

            {activeComponent === 'choice' && (
              <>
                <label
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    fontSize: 12
                  }}
                >
                  <span>variant</span>
                  <select
                    className='pg-native-select'
                    value={choiceVariant}
                    onChange={e =>
                      setChoiceVariant(e.target.value as 'default' | 'flat')
                    }
                  >
                    <option value='default'>default</option>
                    <option value='flat'>flat</option>
                  </select>
                </label>
                <Checkbox
                  checked={indeterminate}
                  onChange={() => setIndeterminate(v => !v)}
                  label='indeterminate'
                />
                <Checkbox
                  checked={choiceDisabled}
                  onChange={() => setChoiceDisabled(v => !v)}
                  label='disabled'
                />
              </>
            )}

            <Frame
              variant='status'
              style={{ padding: 8, fontSize: 12, lineHeight: 1.45 }}
            >
              <strong>Accessibility:</strong> {a11yNotes[activeComponent]}
            </Frame>
          </div>
        </GroupBox>
      </div>
    </>
  );
}
