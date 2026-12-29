import { attrs, classes, escape, type Text } from '../fields/html';

type Content = Text | readonly Text[];

export type ServerTabLink = {
  /** A stable, page-wide ID for the linked section. */
  panelId: string;
  /** Defaults to the section ID followed by "-tab". */
  id?: string;
  label: Content;
  title?: string;
  className?: string;
};

export type ServerTabLinksOptions = {
  ariaLabel: string;
  className?: string;
  items: readonly ServerTabLink[];
};

export type ServerTabsOptions = Omit<ServerTabLinksOptions, 'items'> & {
  items: readonly (ServerTabLink & {
    panel: Content;
    panelClassName?: string;
  })[];
};

function tabId(item: ServerTabLink) {
  return item.id ?? item.panelId + '-tab';
}

function text(content: Content) {
  return escape(typeof content === 'object' ? content.join('') : content);
}

/** Use the links alone when the application supplies the section markup. */
export function renderTabLinks(options: ServerTabLinksOptions) {
  if (!options.items.length)
    throw new Error('Tabs needs at least one section link.');
  const ids = new Set<string>();
  const nav = attrs({
    class: classes('kit95-tabs', options.className),
    'aria-label': options.ariaLabel
  });
  let html = '<nav' + nav + '><div class="kit95-tab-row">';
  for (const item of options.items) {
    const id = tabId(item);
    for (const key of [id, item.panelId]) {
      if (!key || /[\t\n\f\r ]/.test(key) || ids.has(key))
        throw new Error('Tabs requires unique, nonempty IDs without spaces.');
      ids.add(key);
    }
    const link = attrs({
      id,
      class: classes('kit95-tab', item.className),
      href: '#' + encodeURIComponent(item.panelId),
      title: item.title
    });
    html += `<a${link}>${text(item.label)}</a>`;
  }
  return html + '</div></nav>';
}

export function renderTabs(options: ServerTabsOptions) {
  let html = '<div>' + renderTabLinks(options);
  for (const item of options.items) {
    const section = attrs({
      id: item.panelId,
      class: classes('kit95-tab-body', item.panelClassName),
      'aria-labelledby': tabId(item)
    });
    html += `<section${section}>${text(item.panel)}</section>`;
  }
  return html + '</div>';
}
