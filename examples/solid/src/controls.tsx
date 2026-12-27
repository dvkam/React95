import { render } from '@solidjs/web';
import { createFilterBar } from 'kit95/filter-bar/solid';
import { createVersionCompare } from 'kit95/version-compare/solid';
import { createSignal, Show } from 'solid-js';

import 'kit95/themes/original.css';
import 'kit95/button.css';
import 'kit95/filter-bar.css';
import 'kit95/version-compare.css';
import '../../shared/artwork.css';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';

function Artwork() {
  const [visible, setVisible] = createSignal(true);
  const [owner, setOwner] = createSignal('Me');
  const [reveal, setReveal] = createSignal(50);

  const filters = createFilterBar(() => fileFilters(owner(), setOwner));
  const preview = createVersionCompare(() => ({
    ...revisions,
    reveal: reveal(),
    onRevealChange: setReveal
  }));

  return (
    <>
      <button
        class='kit95-button'
        type='button'
        onClick={() => setVisible(!visible())}
      >
        {visible() ? 'Hide controls' : 'Show controls'}
      </button>
      <Show when={visible()}>
        <section>
          <h2>Files</h2>
          <div ref={filters} />
          <p class='files'>{fileNames(owner())}</p>
          <h2>Pinned preview of ticket.svg</h2>
          <div ref={preview} />
        </section>
      </Show>
    </>
  );
}

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app');
render(() => <Artwork />, target);
