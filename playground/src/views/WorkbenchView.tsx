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
} from 'kit95';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  buildAppSetupSnippet,
  buildComponentJsxSnippet,
  buildManyOptions,
  getButtonLabel,
  getCheckboxLabel,
  getEffectiveSelectValue,
  getSelectOptions,
  getTabPanels,
  SELECT_ARIA_LABEL,
  SELECT_MENU_MAX_HEIGHT,
  SELECT_WIDTH,
  TEXT_INPUT_ARIA_LABEL,
  TEXT_INPUT_MULTILINE_ARIA_LABEL,
  TEXT_INPUT_MULTILINE_ROWS,
  TEXT_INPUT_PLACEHOLDER
} from '../snippets';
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

  const selectOptions = useMemo(
    () => getSelectOptions(stress, manyOptions),
    [stress, manyOptions]
  );

  const effectiveSelectValue = useMemo(
    () => getEffectiveSelectValue(selectOptions, selectValue),
    [selectOptions, selectValue]
  );

  const buttonLabel = useMemo(
    () => getButtonLabel(stress, btnClicks),
    [stress, btnClicks]
  );

  const tabPanels = useMemo(() => getTabPanels(stress), [stress]);
  const checkboxLabel = useMemo(() => getCheckboxLabel(stress), [stress]);

  const [prevStress, setPrevStress] = useState<StressMode>(stress);
  if (prevStress !== stress) {
    setPrevStress(stress);
    if (stress === 'empty') {
      setInputValue('');
      setProgressValue(0);
    } else if (stress === 'worst') {
      setInputValue(
        'Long input value without breaks: C:\\ProgramFiles\\Kit95\\Workstation\\Profiles\\DefaultUser\\Settings.ini'
      );
    } else {
      setInputValue('C:\\WINDOWS\\SYSTEM32');
      setProgressValue(64);
    }
  }

  const jsxSnippet = useMemo(() => {
    switch (activeComponent) {
      case 'button':
        return buildComponentJsxSnippet({
          activeComponent: 'button',
          variant: btnVariant,
          size: btnSize,
          primary: btnPrimary,
          active: btnActive,
          disabled: btnDisabled,
          fullWidth: btnFullWidth,
          label: buttonLabel,
          stress,
          clicks: btnClicks
        });
      case 'textInput':
        return buildComponentJsxSnippet({
          activeComponent: 'textInput',
          variant: inputVariant,
          multiline: inputMultiline,
          fullWidth: inputFullWidth,
          disabled: inputDisabled,
          value: inputValue
        });
      case 'select':
        return buildComponentJsxSnippet({
          activeComponent: 'select',
          variant: selectVariant,
          disabled: selectDisabled,
          stress,
          options: selectOptions,
          value: effectiveSelectValue,
          width: SELECT_WIDTH,
          menuMaxHeight: SELECT_MENU_MAX_HEIGHT
        });
      case 'progressBar':
        return buildComponentJsxSnippet({
          activeComponent: 'progressBar',
          variant: progressVariant,
          value: progressValue,
          hideValue: progressHideValue
        });
      case 'tabs':
        return buildComponentJsxSnippet({
          activeComponent: 'tabs',
          rows: tabRows,
          activeTab,
          stress
        });
      case 'choice':
        return buildComponentJsxSnippet({
          activeComponent: 'choice',
          variant: choiceVariant,
          disabled: choiceDisabled,
          checked: checkedA,
          indeterminate,
          radioValue,
          checkboxLabel
        });
    }
  }, [
    activeComponent,
    stress,
    btnVariant,
    btnSize,
    btnPrimary,
    btnActive,
    btnDisabled,
    btnFullWidth,
    btnClicks,
    buttonLabel,
    inputVariant,
    inputMultiline,
    inputFullWidth,
    inputDisabled,
    inputValue,
    selectVariant,
    selectDisabled,
    selectOptions,
    effectiveSelectValue,
    progressVariant,
    progressValue,
    progressHideValue,
    tabRows,
    activeTab,
    choiceVariant,
    choiceDisabled,
    checkedA,
    indeterminate,
    radioValue,
    checkboxLabel
  ]);

  const setupSnippet = useMemo(
    () => buildAppSetupSnippet(activeComponent, themeKey),
    [activeComponent, themeKey]
  );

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
            Test real Kit95 components across props, data sizes, text direction,
            and zoom. Code snippets match the current library API.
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
                      rows={TEXT_INPUT_MULTILINE_ROWS}
                      fullWidth={inputFullWidth}
                      disabled={inputDisabled}
                      value={inputValue}
                      placeholder={TEXT_INPUT_PLACEHOLDER}
                      aria-label={TEXT_INPUT_MULTILINE_ARIA_LABEL}
                      onChange={e => setInputValue(e.target.value)}
                    />
                  ) : (
                    <TextInput
                      variant={inputVariant}
                      fullWidth={inputFullWidth}
                      disabled={inputDisabled}
                      value={inputValue}
                      placeholder={TEXT_INPUT_PLACEHOLDER}
                      aria-label={TEXT_INPUT_ARIA_LABEL}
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
                    aria-label={SELECT_ARIA_LABEL}
                    variant={selectVariant}
                    disabled={selectDisabled || selectOptions.length === 0}
                    options={selectOptions}
                    value={effectiveSelectValue}
                    menuMaxHeight={SELECT_MENU_MAX_HEIGHT}
                    width={SELECT_WIDTH}
                    onChange={opt => {
                      setSelectValue(opt.value);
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
                    aria-label='Copying files'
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
                    {tabPanels.map((panel, index) => (
                      <Tab key={panel.label} value={index} title={panel.label}>
                        {panel.label}
                      </Tab>
                    ))}
                  </Tabs>
                  <TabBody style={{ minHeight: 74, fontSize: 13 }}>
                    {tabPanels[activeTab]?.body}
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
                    label={checkboxLabel}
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
