import { render } from '@solidjs/web';
import { createFilterBar } from 'kit95/filter-bar/solid';
import { mountNativeNumberInput } from 'kit95/number-input/dom';
import { createPresenceGroup } from 'kit95/presence-group/solid';
import { createTabsRef } from 'kit95/tabs/solid';
import { createTokenField } from 'kit95/token-field/solid';
import { createVersionCompare } from 'kit95/version-compare/solid';
import { createSignal, onCleanup, Show } from 'solid-js';

import 'kit95/themes/original.css';
import 'kit95/button-default.css';
import 'kit95/filter-bar.css';
import 'kit95/version-compare.css';
import 'kit95/presence-group.css';
import 'kit95/token-field.css';
import 'kit95/number-input.css';
import 'kit95/tabs.css';
import '../../shared/artwork.css';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';
import { type Person, roster, search } from '../../shared/people';
import { copies, printSettings } from '../../shared/print';

function Artwork() {
  const [visible, setVisible] = createSignal(true);
  const [owner, setOwner] = createSignal('Me');
  const [reveal, setReveal] = createSignal(50);
  const [alone, setAlone] = createSignal(false);
  const [people, setPeople] = createSignal<Person[]>([]);
  const [query, setQuery] = createSignal('');

  const [tab, setTab] = createSignal('general');
  function quantity(host: HTMLDivElement) {
    onCleanup(mountNativeNumberInput(host, copies).destroy);
  }
  const settings = createTabsRef(() => printSettings(tab(), setTab));
  const filters = createFilterBar(() => fileFilters(owner(), setOwner));
  const preview = createVersionCompare(() => ({
    ...revisions,
    reveal: reveal(),
    onRevealChange: setReveal
  }));

  const presence = createPresenceGroup(() => roster(alone(), setAlone));
  const tokens = createTokenField(() => ({
    value: people(),
    query: query(),
    suggestions: search(query()),
    onChange: setPeople,
    onQueryChange: setQuery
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
          <h2>People</h2>
          <div ref={presence} />
          <div ref={tokens} />
          <h2>Print settings</h2>
          <div ref={settings} />
          <form class='copies' method='dialog'>
            {/* Solid uses the native for attribute. The packed test checks the label. */}
            {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control */}
            <label for='copies'>Copies</label>
            <div ref={quantity} />
            <button type='reset' class='kit95-button'>
              Reset
            </button>
          </form>
        </section>
      </Show>
    </>
  );
}

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app');
render(() => <Artwork />, target);
