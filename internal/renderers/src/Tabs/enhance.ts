import {
  activeControls,
  attribute,
  rememberAttributes
} from '../common/elementProps';
import { isComposing } from '../common/isComposing';
import { TABS_KEYBOARD_KEYS } from './core';
import { nextInRows } from './layout';

function fragment(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    // A malformed escape can still be part of a literal ID.
    return hash.slice(1);
  }
}

function readTabs(root: HTMLElement) {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const list = root.querySelector<HTMLElement>(':scope > nav.kit95-tabs');
  if (!view || !list || activeControls.has(list))
    throw new Error(
      'Tabs needs a native navigation list without a controller.'
    );

  const links = Array.from(
    list.querySelectorAll<HTMLAnchorElement>(
      ':scope > .kit95-tab-row > a.kit95-tab'
    )
  );
  const sections = new Map(
    Array.from(
      root.querySelectorAll<HTMLElement>(':scope > section[id]'),
      panel => [panel.id, panel] as const
    )
  );
  const entries = links.map(link => {
    const href = link.getAttribute('href');
    const panel = href?.startsWith('#') && sections.get(fragment(href));
    if (
      !link.id ||
      !panel ||
      doc.getElementById(panel.id) !== panel ||
      doc.getElementById(link.id) !== link
    )
      throw new Error(
        'Each tab needs a unique ID and a link to its own section.'
      );
    sections.delete(panel.id);
    return { link, panel };
  });
  const first = entries[0];
  if (!first) throw new Error('Tabs needs at least one section link.');

  return { doc, view, list, first, entries };
}

export type EnhanceTabsOptions = {
  /** A section ID to keep after reordering. A focused tab or field takes priority. */
  readonly initialPanelId?: string | undefined;
};

/** Adopt native section links and restore them on teardown. */
export function enhanceTabs(
  root: HTMLElement,
  { initialPanelId }: EnhanceTabsOptions = {}
) {
  const { doc, view, list, first, entries } = readTabs(root);
  activeControls.add(list);
  const restore = [
    list,
    ...entries.flatMap(({ link, panel }) => [link, panel])
  ].map(rememberAttributes);
  list.role = 'tablist';
  list.tabIndex = -1;
  for (const { link, panel } of entries) {
    link.role = 'tab';
    panel.role = 'tabpanel';
    attribute(link, 'aria-controls', panel.id);
    attribute(panel, 'aria-labelledby', link.id);
    if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;
  }

  type Entry = (typeof entries)[number];
  function containing(node: Node | null) {
    return entries.find(
      ({ panel, link }) => panel.contains(node) || link.contains(node)
    );
  }
  function linked() {
    return containing(doc.getElementById(fragment(view.location.hash)));
  }

  let selected: Entry | undefined;
  function show(entry: Entry) {
    if (selected === entry) return;
    const active = doc.activeElement;
    const move =
      selected && (list.contains(active) || selected.panel.contains(active));
    selected = entry;
    for (const item of entries) {
      const current = item === entry;
      item.link.tabIndex = current ? 0 : -1;
      attribute(item.link, 'aria-selected', current);
      item.panel.hidden = !current;
    }
    if (move) entry.link.focus();
  }
  const initial = initialPanelId
    ? entries.find(({ panel }) => panel.id === initialPanelId)
    : undefined;
  show(containing(doc.activeElement) ?? initial ?? linked() ?? first);

  function followHash() {
    if (signal.aborted) return;
    const entry = linked();
    if (entry) show(entry);
    else if (!view.location.hash) show(first);
  }

  function activate(entry: Entry) {
    // An edit or failed validation can open a different section before a click.
    if (fragment(view.location.hash) !== entry.panel.id) {
      // Browsers can limit repeated history writes during key repeats.
      try {
        view.history.pushState(view.history.state, '', entry.link.hash);
      } catch {
        view.location.hash = entry.link.hash;
      }
    }
    show(entry);
  }

  function click(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.button ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const entry = entries.find(({ link }) =>
      link.contains(event.target as Node)
    );
    if (!entry) return;
    event.preventDefault();
    activate(entry);
  }

  function keydown(event: KeyboardEvent) {
    if (
      isComposing(event) ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const entry = entries.find(item => item.link === event.target);
    if (!entry) return;
    if (event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      entry.link.click();
      return;
    }
    if (!(TABS_KEYBOARD_KEYS as readonly string[]).includes(event.key)) return;
    const next = nextInRows(
      [entries],
      item => item === entry,
      event.key,
      false,
      view.getComputedStyle(list).direction === 'rtl'
    );
    if (!next) return;
    event.preventDefault();
    next.link.click();
  }

  // A form reports all invalid fields before focusing the first one.
  let checking: number | undefined;
  function invalid(event: Event) {
    const entry = containing(event.target as Node);
    if (!entry || checking !== undefined) return;
    checking = view.setTimeout(() => {
      checking = undefined;
    }, 0);
    show(entry);
  }
  const controller = new view.AbortController();
  const { signal } = controller;
  list.addEventListener('click', click, { signal });
  list.addEventListener('keydown', keydown, { signal });
  root.addEventListener('invalid', invalid, { signal, capture: true });
  view.addEventListener('hashchange', followHash, { signal });
  view.addEventListener('popstate', followHash, { signal });
  view.addEventListener(
    'pageshow',
    event => {
      if (event.persisted && view.location.hash) followHash();
    },
    { signal }
  );
  return {
    /** Read the current fragment after a router calls pushState or replaceState. */
    sync: followHash,
    destroy() {
      if (signal.aborted) return;
      controller.abort();
      view.clearTimeout(checking);
      for (const reset of restore) reset();
      activeControls.delete(list);
    }
  };
}
