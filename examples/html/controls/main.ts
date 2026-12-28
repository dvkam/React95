import { mountFilterBar } from 'kit95/filter-bar/dom';
import { mountClientNumberInput } from 'kit95/number-input/dom';
import { mountPresenceGroup } from 'kit95/presence-group/dom';
import { mountTabs } from 'kit95/tabs/dom';
import { mountTokenField } from 'kit95/token-field/dom';
import { mountVersionCompare } from 'kit95/version-compare/dom';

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

function element(id: string) {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing #${id}`);
  return target;
}

const toggle = element('toggle');
const panel = element('panel');
const files = element('files');
let owner = 'Me';
let reveal = 50;
let alone = false;
let people: Person[] = [];
let tab = 'general';
let query = '';

function showControls() {
  const filters = mountFilterBar(
    element('filters'),
    fileFilters(owner, setOwner)
  );
  const preview = mountVersionCompare(element('preview'), {
    ...revisions,
    reveal,
    onRevealChange
  });

  const presence = mountPresenceGroup(
    element('presence'),
    roster(alone, setAlone)
  );
  const tokens = mountTokenField(element('tokens'), tokenOptions());

  const quantity = mountClientNumberInput(element('quantity'), copies);
  const settings = mountTabs(
    element('settings'),
    printSettings(tab, selectTab)
  );

  function selectTab(next: string) {
    tab = next;
    settings.update(printSettings(tab, selectTab));
  }

  function setAlone(next: boolean) {
    alone = next;
    presence.update(roster(alone, setAlone));
  }

  function tokenOptions() {
    return {
      value: people,
      query,
      suggestions: search(query),
      onChange(next: Person[]) {
        people = next;
        tokens.update(tokenOptions());
      },
      onQueryChange(next: string) {
        query = next;
        tokens.update(tokenOptions());
      }
    };
  }

  function showFiles() {
    files.textContent = fileNames(owner);
  }

  function setOwner(next: string) {
    owner = next;
    filters.update(fileFilters(owner, setOwner));
    showFiles();
  }

  function onRevealChange(next: number) {
    reveal = next;
    preview.update({ ...revisions, reveal, onRevealChange });
  }

  showFiles();
  return () => {
    filters.destroy();
    preview.destroy();
    presence.destroy();
    tokens.destroy();
    settings.destroy();
    quantity.destroy();
  };
}

let hideControls = showControls();
toggle.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  toggle.textContent = panel.hidden ? 'Show controls' : 'Hide controls';
  if (panel.hidden) hideControls();
  else hideControls = showControls();
});
