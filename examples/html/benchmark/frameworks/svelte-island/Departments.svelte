<script>
  import { createSvelteTabs } from 'kit95/tabs/svelte';

  import { departments } from './departments.js';

  let selected = $state('shoes');
  const tabs = $derived(
    createSvelteTabs({
      items: departments,
      value: selected,
      styled: true,
      onChange(value) {
        selected = value;
        for (const tab of departments) {
          document.getElementById(tab.panelId).hidden = value !== tab.value;
        }
      }
    })
  );
</script>

<div {...tabs.listProps} inert aria-label="Departments">
  {#each tabs.orderedRows as row (row.index)}
    <div {...tabs.getRowProps(row)}>
      {#each row.tabs as tab (tab.value)}
        <button {...tabs.getTabProps(tab)}>{tab.item.label}</button>
      {/each}
    </div>
  {/each}
</div>
