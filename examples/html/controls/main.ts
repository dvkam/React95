import { mountFilterBar } from 'kit95/filter-bar/dom';
import { mountVersionCompare } from 'kit95/version-compare/dom';

import 'kit95/themes/original.css';
import 'kit95/button.css';
import 'kit95/filter-bar.css';
import 'kit95/version-compare.css';
import '../../shared/artwork.css';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';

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
  };
}

let hideControls = showControls();
toggle.addEventListener('click', () => {
  panel.hidden = !panel.hidden;
  toggle.textContent = panel.hidden ? 'Show controls' : 'Hide controls';
  if (panel.hidden) hideControls();
  else hideControls = showControls();
});
