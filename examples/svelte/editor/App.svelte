<script>
  import { enhanceTabs } from 'kit95/tabs/enhance';
  import { onMount, tick } from 'svelte';

  import { connectEditor, documents } from '../../shared/editor';

  let files = $state(documents);
  let edited = $state('');
  let form;

  onMount(() =>
    connectEditor(
      form,
      enhanceTabs,
      () => {
        files = files.toReversed();
      },
      commit => tick().then(commit)
    )
  );
</script>

<form bind:this={form}>
  <div class="kit95-table-frame">
    <table class="kit95-table">
      <caption class="kit95-table-caption">
        <h1>Print order</h1>
      </caption>
      <thead class="kit95-table-head">
        <tr class="kit95-table-row">
          <th class="kit95-table-heading" scope="col">File</th>
          <th class="kit95-table-heading" scope="col">Title</th>
        </tr>
      </thead>
      <tbody class="kit95-table-body">
        {#each files as file (file.id)}
          <tr class="kit95-table-row">
            <th class="kit95-table-heading" scope="row">{file.name}</th>
            <td class="kit95-table-cell">
              <input
                id={file.title}
                name={file.title}
                aria-label={file.name + ' title'}
                oninput={() => (edited = 'Edited ' + file.name + ' title')}
              />
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <nav class="kit95-tabs" aria-label="Print notes">
    <div class="kit95-tab-row">
      {#each files as file (file.id)}
        <a class="kit95-tab" href={'#' + file.panel} id={file.tab}>
          {file.name}
        </a>
      {/each}
    </div>
  </nav>
  {#each files as file (file.id)}
    <section class="kit95-tab-body" id={file.panel} aria-labelledby={file.tab}>
      <label for={file.notes}>{file.name} notes</label>
      <input
        id={file.notes}
        name={file.notes}
        oninput={() => (edited = 'Edited ' + file.name + ' notes')}
      />
    </section>
  {/each}
  <p hidden data-order>
    <button
      class="kit95-button"
      type="button"
      aria-keyshortcuts="Control+Enter"
    >
      Reverse order
    </button>
    or press Ctrl+Enter
  </p>
  <output>{edited}</output>
</form>
