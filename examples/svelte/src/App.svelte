<script lang="ts">
  import { attachSvelteTabs, createSvelteTabs } from 'react95/tabs/svelte';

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

  let actionTab = $state('general');

  const allOptionsChecked = $derived(soundEffects && showTooltips);
  const someOptionsChecked = $derived(soundEffects !== showTooltips);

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
</script>

<div class="desktop" data-react95-theme={selectedTheme}>
  <main class="shell">
    <header class="titlebar">
      <h1>React95 Headless Tabs (Svelte 5)</h1>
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
        <label class="react95-checkbox">
          <input
            class="react95-checkbox__input"
            type="checkbox"
            bind:checked={useWin95Css}
          />
          <span class="react95-checkbox__box" aria-hidden="true"></span>
          <span class="react95-checkbox__label">
            Use optional Windows 95 Tabs CSS
          </span>
        </label>
      </div>

      <div
        {...tabs.listProps}
        aria-label="React95 Svelte Tabs example"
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
              <fieldset class="react95-groupbox">
                <legend>Buttons</legend>
                <div class="row">
                  <button
                    type="button"
                    class="react95-button"
                    data-primary=""
                    onclick={() => (clickCount += 1)}
                  >
                    Clicked {clickCount} times
                  </button>
                  <button
                    type="button"
                    class="react95-button"
                    data-variant="raised"
                    data-active={toggleActive ? '' : undefined}
                    aria-pressed={toggleActive}
                    onclick={() => (toggleActive = !toggleActive)}
                  >
                    Toggle ({toggleActive ? 'On' : 'Off'})
                  </button>
                </div>
              </fieldset>

              <fieldset class="react95-groupbox">
                <legend>Checkboxes</legend>
                <div class="checkbox-list">
                  <label class="react95-checkbox">
                    <input
                      class="react95-checkbox__input"
                      type="checkbox"
                      checked={allOptionsChecked}
                      indeterminate={someOptionsChecked}
                      data-indeterminate={
                        someOptionsChecked ? 'true' : undefined
                      }
                      onchange={toggleAllOptions}
                    />
                    <span
                      class="react95-checkbox__box"
                      aria-hidden="true"
                    ></span>
                    <span class="react95-checkbox__label">
                      Enable all desktop options
                    </span>
                  </label>

                  <label class="react95-checkbox">
                    <input
                      class="react95-checkbox__input"
                      type="checkbox"
                      bind:checked={soundEffects}
                    />
                    <span
                      class="react95-checkbox__box"
                      aria-hidden="true"
                    ></span>
                    <span class="react95-checkbox__label">Sound effects</span>
                  </label>

                  <label class="react95-checkbox">
                    <input
                      class="react95-checkbox__input"
                      type="checkbox"
                      bind:checked={showTooltips}
                    />
                    <span
                      class="react95-checkbox__box"
                      aria-hidden="true"
                    ></span>
                    <span class="react95-checkbox__label">Show tooltips</span>
                  </label>
                </div>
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
            </div>
          {:else if tab.value === 'themes'}
            <div class="stack">
              <p class="note">
                Active theme: <code>{selectedTheme}</code>. Switch themes with
                <code>data-react95-theme</code> on any ancestor element.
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
