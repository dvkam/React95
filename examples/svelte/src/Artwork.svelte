<script lang="ts">
  import { attachFilterBar } from 'kit95/filter-bar/svelte';
  import { mountNativeNumberInput } from 'kit95/number-input/dom';
  import { attachPresenceGroup } from 'kit95/presence-group/svelte';
  import { attachTabs } from 'kit95/tabs/svelte/attachment';
  import { attachTokenField } from 'kit95/token-field/svelte';
  import { attachVersionCompare } from 'kit95/version-compare/svelte';

  import { fileFilters, fileNames, revisions } from '../../shared/artwork';
  import { type Person, roster, search } from '../../shared/people';
  import { copies, printSettings } from '../../shared/print';

  let tab = $state('general');
  const settings = $derived(
    printSettings(tab, next => {
      tab = next;
    })
  );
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

  let alone = $state(false);
  let people = $state<Person[]>([]);
  let query = $state('');
  const presence = $derived(
    roster(alone, next => {
      alone = next;
    })
  );
  const tokens = $derived({
    value: people,
    query,
    suggestions: search(query),
    onChange(next: Person[]) {
      people = next;
    },
    onQueryChange(next: string) {
      query = next;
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
    <h2>People</h2>
    <div {@attach attachPresenceGroup(() => presence)}></div>
    <div {@attach attachTokenField(() => tokens)}></div>
    <h2>Print settings</h2>
    <div {@attach attachTabs(() => settings)}></div>
    <form class="copies" method="dialog">
      <label for="copies">Copies</label>
      <div {@attach host => mountNativeNumberInput(host, copies).destroy}></div>
      <button type="reset" class="kit95-button">Reset</button>
    </form>
  </section>
{/if}
