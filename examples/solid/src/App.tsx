import { For, createSignal } from 'solid-js';
import { createTabs } from 'react95/tabs/solid';
import themes from 'react95/themes';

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
    body: 'Controlled two-row tabs backed by react95/tabs/solid and react95/tabs.css.'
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
    body: 'Default createTabs() emits no .react95-* classes. Style the ARIA roles with your own CSS.'
  },
  {
    value: 'keyboard',
    label: 'Keyboard',
    heading: 'Shared keyboard core',
    body: 'Keyboard navigation runs through react95/tabs/core without importing React.'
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

  return (
    <div class='desktop' data-react95-theme={selectedTheme()}>
      <main class='shell'>
        <header class='titlebar'>
          <h1>React95 Solid Tabs (Solid 2)</h1>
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
                <fieldset class='react95-groupbox'>
                  <legend>{tab().item.heading}</legend>
                  <p class='note'>{tab().item.body}</p>
                  <div class='row'>
                    <button
                      type='button'
                      class='react95-button'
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
        </section>
      </main>
    </div>
  );
}
