<script>
  import { createSvelteTabs } from 'kit95/tabs/svelte';

  import { departments } from './departments.js';

  let selected = $state('shoes');
  const tabs = $derived(
    createSvelteTabs({
      items: departments,
      value: selected,
      styled: true,
      onChange: value => {
        selected = value;
      }
    })
  );
</script>

<div class="kit95-window">
  <h1 class="kit95-window-header">store.exe</h1>
  <div class="kit95-window-content">
    <div {...tabs.listProps} aria-label="Departments">
      {#each tabs.orderedRows as row (row.index)}
        <div {...tabs.getRowProps(row)}>
          {#each row.tabs as tab (tab.value)}
            <button {...tabs.getTabProps(tab)}>{tab.item.label}</button>
          {/each}
        </div>
      {/each}
    </div>
    {#each tabs.tabs as tab (tab.value)}
      <div
        {...tabs.getPanelProps(tab)}
        tabindex={tab.item.text ? 0 : undefined}
      >
        {#if tab.item.text}
          {tab.item.text}
        {:else}
          <form></form>
        {/if}
      </div>
    {/each}
  </div>
</div>
