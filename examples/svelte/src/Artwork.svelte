<script lang="ts">
  import { attachFilterBar } from 'kit95/filter-bar/svelte';
  import { attachVersionCompare } from 'kit95/version-compare/svelte';

  import { fileFilters, fileNames, revisions } from '../../shared/artwork';

  let visible = $state(true);
  let owner = $state('Me');
  let reveal = $state(50);
  const filters = $derived(
    fileFilters(owner, next => {
      owner = next;
    })
  );
  const preview = $derived({
    ...revisions,
    reveal,
    onRevealChange(next: number) {
      reveal = next;
    }
  });
</script>

<button class="kit95-button" type="button" onclick={() => (visible = !visible)}>
  {visible ? 'Hide controls' : 'Show controls'}
</button>
{#if visible}
  <section>
    <h2>Files</h2>
    <div {@attach attachFilterBar(() => filters)}></div>
    <p class="files">{fileNames(owner)}</p>
    <h2>Pinned preview of ticket.svg</h2>
    <div {@attach attachVersionCompare(() => preview)}></div>
  </section>
{/if}
