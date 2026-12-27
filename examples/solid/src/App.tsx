import { createNumberInput } from 'kit95/number-input/solid';
import { createTabs } from 'kit95/tabs/solid';
import themes from 'kit95/themes';
import { For, createSignal } from 'solid-js';

type StyledTabValue =
  | 'general'
  | 'display'
  | 'sound'
  | 'network'
  | 'archive'
  | 'about';

type ExampleTab<T extends string> = {
  readonly value: T;
  readonly disabled?: boolean;
  readonly label: string;
  readonly heading: string;
  readonly body: string;
};

const THEME_NAMES = Object.keys(themes).sort();

const STYLED_TABS: readonly ExampleTab<StyledTabValue>[] = [
  {
    value: 'general',
    label: 'General',
    heading: 'General settings',
    body: 'Controlled two-row tabs backed by kit95/tabs/solid and kit95/tabs.css.'
  },
  {
    value: 'display',
    label: 'Display',
    heading: 'Display settings',
    body: 'ArrowLeft and ArrowRight cycle tabs in logical order, skipping disabled tabs.'
  },
  {
    value: 'sound',
    label: 'Sound',
    heading: 'Sound settings',
    body: 'Home and End jump to the first and last enabled tab.'
  },
  {
    value: 'network',
    label: 'Network',
    heading: 'Network settings',
    body: 'ArrowDown and ArrowUp move between rows while keeping the active row at the bottom.'
  },
  {
    value: 'archive',
    label: 'Archive',
    disabled: true,
    heading: 'Archive',
    body: 'Disabled tab.'
  },
  {
    value: 'about',
    label: 'About',
    heading: 'About this example',
    body: 'Keyed Solid rows keep DOM identity and preserve keyboard focus across row reorders.'
  }
];

type CustomTabValue = 'overview' | 'keyboard' | 'aria';

const CUSTOM_TABS: readonly ExampleTab<CustomTabValue>[] = [
  {
    value: 'overview',
    label: 'Overview',
    heading: 'Custom mode',
    body: 'Set styled: false to supply your own tab classes. Keyboard navigation stays the same.'
  },
  {
    value: 'keyboard',
    label: 'Keyboard',
    heading: 'Shared keyboard core',
    body: 'Keyboard navigation runs through kit95/tabs/core without importing React.'
  },
  {
    value: 'aria',
    label: 'ARIA',
    heading: 'ARIA bindings',
    body: 'Each tab connects to its panel through generated id, aria-controls, and aria-labelledby attributes.'
  }
];

export function App() {
  const [selectedTheme, setSelectedTheme] = createSignal('original');
  const [selectedStyledTab, setSelectedStyledTab] =
    createSignal<StyledTabValue>('general');
  const [clickCount, setClickCount] = createSignal(0);
  const [evenCount, setEvenCount] = createSignal<number | undefined>(4);
  const [submittedForm, setSubmittedForm] =
    createSignal<string>('Not submitted');

  const styledTabs = createTabs({
    items: STYLED_TABS,
    value: selectedStyledTab,
    rows: 2,
    idPrefix: 'solid-styled',
    onChange: next => setSelectedStyledTab(next)
  });

  const customTabs = createTabs({
    styled: false,
    items: CUSTOM_TABS,
    defaultValue: 'overview',
    idPrefix: 'solid-custom'
  });

  const evenCountInput = createNumberInput({
    value: evenCount,
    min: 0,
    max: 5,
    step: 2,
    id: 'solid-even-count',
    name: 'evenCount',
    ariaLabelledBy: 'solid-even-count-label',
    onChange: next => setEvenCount(Number.isNaN(next) ? undefined : next)
  });

  const precisionInput = createNumberInput({
    defaultValue: 0,
    step: 0.001,
    id: 'solid-precision',
    name: 'precision',
    ariaLabelledBy: 'solid-precision-label'
  });

  const readOnlyFlatInput = createNumberInput({
    defaultValue: 10,
    readOnly: true,
    variant: 'flat',
    id: 'solid-readonly-flat',
    name: 'locked',
    ariaLabelledBy: 'solid-readonly-flat-label'
  });

  const customNumberInput = createNumberInput({
    styled: false,
    defaultValue: 2,
    min: 0,
    max: 5,
    step: 2,
    id: 'solid-custom-number',
    ariaLabel: 'Custom even count'
  });

  const handleNumberFormSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const entries = Array.from(data.entries()).map(
      ([key, val]) => `${key}=${typeof val === 'string' ? val : val.name}`
    );
    setSubmittedForm(entries.join(', '));
  };

  return (
    <div class='desktop' data-kit95-theme={selectedTheme()}>
      <main class='shell'>
        <header class='titlebar'>
          <h1>Kit95 Solid (Solid 2)</h1>
          <label class='theme-picker'>
            <span>Theme</span>
            <select
              aria-label='Theme'
              value={selectedTheme()}
              onChange={event => setSelectedTheme(event.currentTarget.value)}
            >
              <For each={THEME_NAMES}>
                {name => <option value={name}>{name}</option>}
              </For>
            </select>
          </label>
        </header>

        <section class='content'>
          <div
            {...styledTabs.getListProps()}
            aria-label='Solid styled multi-row tabs'
            data-demo='styled'
          >
            <For each={styledTabs.orderedRows()} keyed={row => row.index}>
              {row => (
                <div {...styledTabs.getRowProps(row())}>
                  <For each={row().tabs} keyed={tab => tab.value}>
                    {tab => (
                      <button {...styledTabs.getTabProps(tab())}>
                        {tab().item.label}
                      </button>
                    )}
                  </For>
                </div>
              )}
            </For>
          </div>

          <For each={styledTabs.tabs()} keyed={tab => tab.value}>
            {tab => (
              <div {...styledTabs.getPanelProps(tab())}>
                <fieldset class='kit95-groupbox'>
                  <legend>{tab().item.heading}</legend>
                  <p class='note'>{tab().item.body}</p>
                  <div class='row'>
                    <button
                      type='button'
                      class='kit95-button'
                      data-primary=''
                      onClick={() => setClickCount(count => count + 1)}
                    >
                      Clicked {clickCount()} times
                    </button>
                    <span class='meta'>
                      Active tab: {styledTabs.value()} (row{' '}
                      {styledTabs.selectedTab()?.rowIndex ?? 0})
                    </span>
                  </div>
                </fieldset>
              </div>
            )}
          </For>

          <section class='custom-section' data-demo='custom'>
            <h2>Tabs with custom CSS</h2>
            <div
              {...customTabs.getListProps({ className: 'custom-tablist' })}
              aria-label='Solid custom tabs'
            >
              <For each={customTabs.tabs()} keyed={tab => tab.value}>
                {tab => (
                  <button
                    {...customTabs.getTabProps(tab(), {
                      className: 'custom-tab'
                    })}
                  >
                    {tab().item.label}
                  </button>
                )}
              </For>
            </div>
            <For each={customTabs.tabs()} keyed={tab => tab.value}>
              {tab => (
                <div
                  {...customTabs.getPanelProps(tab(), {
                    className: 'custom-panel'
                  })}
                  role='tabpanel'
                  tabindex={0}
                >
                  <h3>{tab().item.heading}</h3>
                  <p class='note'>{tab().item.body}</p>
                </div>
              )}
            </For>
          </section>

          <section class='number-section' data-demo='number-input'>
            <fieldset class='kit95-groupbox'>
              <legend>NumberInput (kit95/number-input/solid)</legend>
              <form
                class='number-form'
                onSubmit={handleNumberFormSubmit}
                onReset={() => {
                  setEvenCount(4);
                  setSubmittedForm('Reset');
                }}
              >
                <div class='number-grid'>
                  <div class='number-field'>
                    <span id='solid-even-count-label' class='number-label'>
                      Max 5, step 2 (stops at 4)
                    </span>
                    <div
                      {...evenCountInput.getRootProps()}
                      style={{ width: '130px' }}
                      data-number-demo='off-grid'
                    >
                      <div {...evenCountInput.getFieldProps()}>
                        <input {...evenCountInput.getInputProps()} />
                      </div>
                      <div {...evenCountInput.getButtonsProps()}>
                        <button {...evenCountInput.getIncrementButtonProps()}>
                          <span {...evenCountInput.getIconProps('up')} />
                        </button>
                        <button {...evenCountInput.getDecrementButtonProps()}>
                          <span {...evenCountInput.getIconProps('down')} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class='number-field'>
                    <span id='solid-precision-label' class='number-label'>
                      Step 0.001 precision
                    </span>
                    <div
                      {...precisionInput.getRootProps()}
                      style={{ width: '130px' }}
                      data-number-demo='precision'
                    >
                      <div {...precisionInput.getFieldProps()}>
                        <input {...precisionInput.getInputProps()} />
                      </div>
                      <div {...precisionInput.getButtonsProps()}>
                        <button {...precisionInput.getIncrementButtonProps()}>
                          <span {...precisionInput.getIconProps('up')} />
                        </button>
                        <button {...precisionInput.getDecrementButtonProps()}>
                          <span {...precisionInput.getIconProps('down')} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class='number-field'>
                    <span id='solid-readonly-flat-label' class='number-label'>
                      Read-only flat
                    </span>
                    <div
                      {...readOnlyFlatInput.getRootProps()}
                      style={{ width: '130px' }}
                      data-number-demo='readonly'
                    >
                      <div {...readOnlyFlatInput.getFieldProps()}>
                        <input {...readOnlyFlatInput.getInputProps()} />
                      </div>
                      <div {...readOnlyFlatInput.getButtonsProps()}>
                        <button
                          {...readOnlyFlatInput.getIncrementButtonProps()}
                        >
                          <span {...readOnlyFlatInput.getIconProps('up')} />
                        </button>
                        <button
                          {...readOnlyFlatInput.getDecrementButtonProps()}
                        >
                          <span {...readOnlyFlatInput.getIconProps('down')} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div class='row'>
                  <button type='submit' class='kit95-button' data-primary=''>
                    Submit form
                  </button>
                  <button type='reset' class='kit95-button'>
                    Reset
                  </button>
                  <span class='meta' data-testid='number-form-output'>
                    Even: {evenCountInput.inputValue()} | Precision:{' '}
                    {precisionInput.inputValue()} | Form: {submittedForm()}
                  </span>
                </div>
              </form>
            </fieldset>

            <div class='custom-section' data-number-demo='custom'>
              <h2>NumberInput with custom CSS</h2>
              <div class='row'>
                <div
                  {...customNumberInput.getRootProps({
                    className: 'custom-number-root'
                  })}
                >
                  <input
                    {...customNumberInput.getInputProps({
                      className: 'custom-number-input'
                    })}
                  />
                  <button
                    {...customNumberInput.getIncrementButtonProps({
                      className: 'custom-number-btn'
                    })}
                  >
                    +
                  </button>
                  <button
                    {...customNumberInput.getDecrementButtonProps({
                      className: 'custom-number-btn'
                    })}
                  >
                    -
                  </button>
                </div>
                <span class='meta'>
                  Custom value: {customNumberInput.inputValue()}
                </span>
              </div>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
