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

type HeadlessTabValue = 'overview' | 'keyboard' | 'aria';

const HEADLESS_TABS: readonly ExampleTab<HeadlessTabValue>[] = [
  {
    value: 'overview',
    label: 'Overview',
    heading: 'Headless mode',
    body: 'Default createTabs() emits no .kit95-* classes. Style the ARIA roles with your own CSS.'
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
    styled: true,
    onChange: next => setSelectedStyledTab(next)
  });

  const headlessTabs = createTabs({
    items: HEADLESS_TABS,
    defaultValue: 'overview',
    idPrefix: 'solid-headless'
  });

  const evenCountInput = createNumberInput({
    value: evenCount,
    min: 0,
    max: 5,
    step: 2,
    id: 'solid-even-count',
    name: 'evenCount',
    ariaLabelledBy: 'solid-even-count-label',
    styled: true,
    onChange: next => setEvenCount(Number.isNaN(next) ? undefined : next)
  });

  const precisionInput = createNumberInput({
    defaultValue: 0,
    step: 0.001,
    id: 'solid-precision',
    name: 'precision',
    ariaLabelledBy: 'solid-precision-label',
    styled: true
  });

  const readOnlyFlatInput = createNumberInput({
    defaultValue: 10,
    readOnly: true,
    variant: 'flat',
    id: 'solid-readonly-flat',
    name: 'locked',
    ariaLabelledBy: 'solid-readonly-flat-label',
    styled: true
  });

  const headlessNumberInput = createNumberInput({
    defaultValue: 2,
    min: 0,
    max: 5,
    step: 2,
    id: 'solid-headless-number',
    ariaLabel: 'Headless even count'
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

          <section class='headless-section' data-demo='headless'>
            <h2>Headless adapter (unstyled)</h2>
            <div
              {...headlessTabs.getListProps({ className: 'headless-tablist' })}
              aria-label='Solid headless tabs'
            >
              <For each={headlessTabs.tabs()} keyed={tab => tab.value}>
                {tab => (
                  <button
                    {...headlessTabs.getTabProps(tab(), {
                      className: 'headless-tab'
                    })}
                  >
                    {tab().item.label}
                  </button>
                )}
              </For>
            </div>
            <For each={headlessTabs.tabs()} keyed={tab => tab.value}>
              {tab => (
                <div
                  {...headlessTabs.getPanelProps(tab(), {
                    className: 'headless-panel'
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

            <div class='headless-section' data-number-demo='headless'>
              <h2>Headless NumberInput (unstyled)</h2>
              <div class='row'>
                <div
                  {...headlessNumberInput.getRootProps({
                    className: 'headless-number-root'
                  })}
                >
                  <input
                    {...headlessNumberInput.getInputProps({
                      className: 'headless-number-input'
                    })}
                  />
                  <button
                    {...headlessNumberInput.getIncrementButtonProps({
                      className: 'headless-number-btn'
                    })}
                  >
                    +
                  </button>
                  <button
                    {...headlessNumberInput.getDecrementButtonProps({
                      className: 'headless-number-btn'
                    })}
                  >
                    -
                  </button>
                </div>
                <span class='meta'>
                  Headless value: {headlessNumberInput.inputValue()}
                </span>
              </div>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
