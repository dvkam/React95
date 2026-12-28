<script lang="ts">
  import {
    attachTokenField,
    type TokenFieldOptions
  } from 'kit95/token-field/svelte';
  import { onDestroy } from 'svelte';

  import { createDirectory } from './field';

  let options = $state.raw<TokenFieldOptions>();
  const directory = createDirectory(next => {
    options = next;
  });
  onDestroy(directory.destroy);
</script>

<div {@attach attachTokenField(() => options ?? directory.initial)}></div>
