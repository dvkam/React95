<script lang="ts">
  import {
    attachSvelteNumberInput,
    createSvelteNumberInput
  } from 'kit95/number-input/svelte';
  import { attachSvelteTabs, createSvelteTabs } from 'kit95/tabs/svelte';

  import {
    exampleTabs,
    themeNames,
    tokenSwatches,
    type TabId,
    type ThemeName
  } from './exampleData';

  let selectedTheme = $state<ThemeName>('original');
  let selectedTab = $state<TabId>('controls');
  let useWin95Css = $state(true);

  let clickCount = $state(0);
  let toggleActive = $state(false);
  let soundEffects = $state<boolean>(true);
  let showTooltips = $state<boolean>(false);

  let boundedValue = $state<number | undefined>(4);
  let fineValue = $state<number | undefined>(0);
  let attachedValue = $state<number | undefined>(4);
  let formSubmission = $state<string>('Not submitted');

  let actionTab = $state('general');

  const allOptionsChecked = $derived(soundEffects && showTooltips);
  const someOptionsChecked = $derived(soundEffects !== showTooltips);

  const boundedInput = $derived(
    createSvelteNumberInput({
      id: 'svelte-bounded-input',
      name: 'boundedCount',
      ariaLabel: 'Bounded count',
      value: boundedValue,
      min: 0,
      max: 5,
      step: 2,
      styled: useWin95Css,
      onChange: next => {
        boundedValue = Number.isNaN(next) ? undefined : next;
      }
    })
  );

  const fineInput = $derived(
    createSvelteNumberInput({
      id: 'svelte-fine-input',
      name: 'fineStep',
      ariaLabel: 'Fine step',
      value: fineValue,
      step: 0.001,
      variant: 'flat',
      styled: useWin95Css,
      onChange: next => {
        fineValue = Number.isNaN(next) ? undefined : next;
      }
    })
  );

  const readOnlyInput = $derived(
    createSvelteNumberInput({
      id: 'svelte-readonly-input',
      name: 'readonlyCount',
      ariaLabel: 'Read-only count',
      value: 4,
      readOnly: true,
      styled: useWin95Css
    })
  );

  const tabs = $derived(
    createSvelteTabs({
      items: exampleTabs,
      value: selectedTab,
      rows: 2,
      idPrefix: 'svelte-tabs',
      styled: useWin95Css,
      onChange: next => {
        selectedTab = next;
      }
    })
  );

  function toggleAllOptions(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    soundEffects = target.checked;
    showTooltips = target.checked;
  }

  function handleNumberFormSubmit(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const readField = (name: string) => {
      const entry = data.get(name);
      return typeof entry === 'string' ? entry : '';
    };
    formSubmission = `boundedCount=${readField('boundedCount')}, fineStep=${readField('fineStep')}, readonlyCount=${readField('readonlyCount')}`;
  }
</script>

<div class="desktop" data-kit95-theme={selectedTheme}>
  <main class="shell">
    <header class="titlebar">
      <h1>Kit95 Headless Controls (Svelte 5)</h1>
      <div class="titlebar-controls">
        <label class="theme-picker">
          <span>Theme</span>
          <select bind:value={selectedTheme} aria-label="Theme">
            {#each themeNames as name (name)}
              <option value={name}>{name}</option>
            {/each}
          </select>
        </label>
      </div>
    </header>

    <section class="content">
      <div class="toolbar">
        <label class="kit95-checkbox">
          <input
            class="kit95-checkbox__input"
            type="checkbox"
            bind:checked={useWin95Css}
          />
          <span class="kit95-checkbox__box" aria-hidden="true"></span>
          <span class="kit95-checkbox__label">Use optional Windows 95 CSS</span>
        </label>
      </div>

      <div
        {...tabs.listProps}
        aria-label="Kit95 Svelte Tabs example"
        data-testid="primary-tablist"
      >
        {#each tabs.orderedRows as row (row.index)}
          <div {...tabs.getRowProps(row)}>
            {#each row.tabs as tab (tab.value)}
              <button {...tabs.getTabProps(tab)}>
                {tab.item.label}
              </button>
            {/each}
          </div>
        {/each}
      </div>

      {#each tabs.tabs as tab (tab.value)}
        <div {...tabs.getPanelProps(tab)}>
          {#if tab.value === 'controls'}
            <div class="stack">
              <fieldset class="kit95-groupbox">
                <legend>Buttons</legend>
                <div class="row">
                  <button
                    type="button"
                    class="kit95-button"
                    data-primary=""
                    onclick={() => (clickCount += 1)}
                  >
                    Clicked {clickCount} times
                  </button>
                  <button
                    type="button"
                    class="kit95-button"
                    data-variant="raised"
                    data-active={toggleActive ? '' : undefined}
                    aria-pressed={toggleActive}
                    onclick={() => (toggleActive = !toggleActive)}
                  >
                    Toggle ({toggleActive ? 'On' : 'Off'})
                  </button>
                </div>
              </fieldset>

              <fieldset class="kit95-groupbox">
                <legend>Checkboxes</legend>
                <div class="checkbox-list">
                  <label class="kit95-checkbox">
                    <input
                      class="kit95-checkbox__input"
                      type="checkbox"
                      checked={allOptionsChecked}
                      indeterminate={someOptionsChecked}
                      data-indeterminate={
                        someOptionsChecked ? 'true' : undefined
                      }
                      onchange={toggleAllOptions}
                    />
                    <span class="kit95-checkbox__box" aria-hidden="true"></span>
                    <span class="kit95-checkbox__label">
                      Enable all desktop options
                    </span>
                  </label>

                  <label class="kit95-checkbox">
                    <input
                      class="kit95-checkbox__input"
                      type="checkbox"
                      bind:checked={soundEffects}
                    />
                    <span class="kit95-checkbox__box" aria-hidden="true"></span>
                    <span class="kit95-checkbox__label">Sound effects</span>
                  </label>

                  <label class="kit95-checkbox">
                    <input
                      class="kit95-checkbox__input"
                      type="checkbox"
                      bind:checked={showTooltips}
                    />
                    <span class="kit95-checkbox__box" aria-hidden="true"></span>
                    <span class="kit95-checkbox__label">Show tooltips</span>
                  </label>
                </div>
              </fieldset>

              <fieldset class="kit95-groupbox">
                <legend>NumberInput (headless + optional CSS)</legend>
                <form
                  class="number-form"
                  data-testid="number-input-form"
                  onsubmit={handleNumberFormSubmit}
                >
                  <div class="number-grid">
                    <div class="number-item">
                      <label for="svelte-bounded-input">
                        Bounded (min 0, max 5, step 2)
                      </label>
                      <div
                        {...boundedInput.rootProps}
                        data-testid="bounded-number-input"
                        style:width="130px"
                      >
                        <div {...boundedInput.fieldProps}>
                          <input {...boundedInput.inputProps} />
                        </div>
                        <div {...boundedInput.buttonsProps}>
                          <button {...boundedInput.incrementButtonProps}>
                            <span {...boundedInput.getIconProps('up')}></span>
                          </button>
                          <button {...boundedInput.decrementButtonProps}>
                            <span {...boundedInput.getIconProps('down')}></span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div class="number-item">
                      <label for="svelte-fine-input">
                        Flat fine step (step 0.001)
                      </label>
                      <div
                        {...fineInput.rootProps}
                        data-testid="fine-number-input"
                        style:width="130px"
                      >
                        <div {...fineInput.fieldProps}>
                          <input {...fineInput.inputProps} />
                        </div>
                        <div {...fineInput.buttonsProps}>
                          <button {...fineInput.incrementButtonProps}>
                            <span {...fineInput.getIconProps('up')}></span>
                          </button>
                          <button {...fineInput.decrementButtonProps}>
                            <span {...fineInput.getIconProps('down')}></span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div class="number-item">
                      <label for="svelte-readonly-input">Read-only</label>
                      <div
                        {...readOnlyInput.rootProps}
                        data-testid="readonly-number-input"
                        style:width="130px"
                      >
                        <div {...readOnlyInput.fieldProps}>
                          <input {...readOnlyInput.inputProps} />
                        </div>
                        <div {...readOnlyInput.buttonsProps}>
                          <button {...readOnlyInput.incrementButtonProps}>
                            <span {...readOnlyInput.getIconProps('up')}></span>
                          </button>
                          <button {...readOnlyInput.decrementButtonProps}>
                            <span
                              {...readOnlyInput.getIconProps('down')}
                            ></span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="row">
                    <button type="submit" class="kit95-button">
                      Submit form
                    </button>
                    <output class="note" data-testid="number-form-output">
                      {formSubmission}
                    </output>
                  </div>
                </form>
              </fieldset>
            </div>
          {:else if tab.value === 'variants'}
            <div class="stack">
              <p class="note">
                This nested tablist uses <code>attachSvelteTabs</code> with
                active value <code>{actionTab}</code>.
              </p>
              <div>
                <div
                  {@attach attachSvelteTabs({
                    value: actionTab,
                    styled: useWin95Css,
                    onChange: next => {
                      actionTab = next;
                    }
                  })}
                  aria-label="Svelte attachment tabs"
                  data-testid="action-tablist"
                >
                  <button
                    type="button"
                    id="act-tab-general"
                    role="tab"
                    data-tab-value="general"
                  >
                    General
                  </button>
                  <button
                    type="button"
                    id="act-tab-display"
                    role="tab"
                    data-tab-value="display"
                  >
                    Display
                  </button>
                  <button
                    type="button"
                    id="act-tab-locked"
                    role="tab"
                    data-tab-value="locked"
                    disabled
                  >
                    Locked
                  </button>
                </div>
                <div id="act-panel-general" data-tab-panel="general">
                  General settings managed by <code>attachSvelteTabs</code>.
                </div>
                <div id="act-panel-display" data-tab-panel="display">
                  Display settings managed by <code>attachSvelteTabs</code>.
                </div>
                <div id="act-panel-locked" data-tab-panel="locked">
                  Locked panel.
                </div>
              </div>

              <p class="note">
                This NumberInput uses <code>attachSvelteNumberInput</code> with
                value <code>{attachedValue ?? 'empty'}</code>.
              </p>
              <div
                {@attach attachSvelteNumberInput({
                  value: attachedValue,
                  min: 0,
                  max: 5,
                  step: 2,
                  styled: useWin95Css,
                  onChange: next => {
                    attachedValue = Number.isNaN(next) ? undefined : next;
                  }
                })}
                data-testid="attached-number-input"
                style:width="130px"
              >
                <div>
                  <input aria-label="Attached count" type="number" />
                </div>
                <div>
                  <button
                    type="button"
                    aria-label="Increment"
                    data-number-input-action="increment"
                  >
                    <span aria-hidden="true"></span>
                  </button>
                  <button
                    type="button"
                    aria-label="Decrement"
                    data-number-input-action="decrement"
                  >
                    <span aria-hidden="true"></span>
                  </button>
                </div>
              </div>
            </div>
          {:else if tab.value === 'themes'}
            <div class="stack">
              <p class="note">
                Active theme: <code>{selectedTheme}</code>. Switch themes with
                <code>data-kit95-theme</code> on any ancestor element.
              </p>
              <div class="token-grid">
                {#each tokenSwatches as token (token.name)}
                  <div class="token-swatch">
                    <span
                      class="swatch-box"
                      style:background={token.cssVar}
                    ></span>
                    <span>{token.name}</span>
                  </div>
                {/each}
              </div>
            </div>
          {:else}
            <p class="note">Printer is offline.</p>
          {/if}
        </div>
      {/each}
    </section>
  </main>
</div>
