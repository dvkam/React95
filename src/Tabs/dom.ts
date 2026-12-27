import { createControlElements, setText } from '../common/controlElements';
import { createAdapterState } from './adapterState';
import {
  getTabAttributes,
  getTabPanelAttributes,
  getTabRowAttributes,
  getTabsListAttributes,
  isTabEnabled,
  resolveNextTab,
  type TabDescriptor,
  type TabsDirection,
  type TabsState,
  type TabsStateOptions
} from './core';

export type TabsItem = TabDescriptor<string> & {
  readonly label: string;
  /** Supply a distinct element per tab to keep interactive content mounted. */
  readonly panel: string | HTMLElement;
};

export type TabsOptions = TabsStateOptions<string, TabsItem> & {
  readonly ariaLabel: string;
  readonly dir?: TabsDirection;
  /** Initial selection when the application does not control value. */
  readonly defaultValue?: string;
  readonly onChange?: (value: string, event: MouseEvent) => void;
};

let nextId = 0;
const styled = { styled: true };

// The core emits a complete set of attributes for each owned element.
// Remove optional attributes (hidden, disabled, etc.) as they disappear.
function applyAttributes(
  node: HTMLElement,
  attrs: Record<string, string | number | boolean>
) {
  for (const name of node.getAttributeNames()) {
    if (!Object.hasOwn(attrs, name)) node.removeAttribute(name);
  }
  for (const [name, value] of Object.entries(attrs)) {
    const text = value === true ? '' : String(value);
    if (node.getAttribute(name) !== text) node.setAttribute(name, text);
  }
}

function place(parent: HTMLElement, node: HTMLElement, index: number) {
  const before = parent.children.item(index);
  if (before !== node) parent.insertBefore(node, before);
}

export function mountTabs(host: HTMLElement, options: TabsOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const prefix = 'kit95-tabs-' + ++nextId;
  const root = el('div');
  const list = el('div');
  root.append(list);
  const rows: HTMLElement[] = [];
  const nodes = new Map<
    string,
    { button: HTMLButtonElement; panel: HTMLElement }
  >();
  let current = options;
  let value = options.defaultValue;
  let state: TabsState<string, TabsItem>;
  let destroyed = false;

  function update(next: TabsOptions) {
    if (destroyed) return;
    const retained = new Set(next.items.map(item => item.value));
    if (retained.size !== next.items.length) {
      throw new Error('Tabs requires unique item values.');
    }
    const active = root.querySelector<HTMLElement>(':focus');
    const requested = next.value ?? value;
    current = next;
    value =
      next.items.find(item => item.value === requested && isTabEnabled(item))
        ?.value ?? next.items.find(isTabEnabled)?.value;
    state = createAdapterState<string, TabsItem>({
      items: next.items,
      value,
      rows: next.rows,
      orientation: next.orientation,
      idPrefix: next.idPrefix || prefix
    });
    if (next.dir) root.dir = next.dir;
    else root.removeAttribute('dir');
    applyAttributes(list, {
      ...getTabsListAttributes(state, styled),
      'aria-label': next.ariaLabel,
      tabindex: -1
    });

    for (const [key, { button, panel }] of nodes) {
      if (retained.has(key)) continue;
      button.remove();
      panel.remove();
      nodes.delete(key);
    }
    for (const row of rows.splice(state.rowCount)) row.remove();
    const panels: HTMLElement[] = [];
    state.orderedRows.forEach((row, index) => {
      const rowNode = (rows[row.index] ??= el('div'));
      applyAttributes(rowNode, getTabRowAttributes(row, styled));
      place(list, rowNode, index);
      for (const tab of row.tabs) {
        const pair = nodes.get(tab.value) ?? {
          button: el('button'),
          panel: el('div')
        };
        nodes.set(tab.value, pair);
        const { button, panel } = pair;
        applyAttributes(button, {
          ...getTabAttributes(tab, styled),
          'data-tab-value': tab.value
        });
        setText(button, tab.item.label);
        place(rowNode, button, tab.columnIndex);
        const content = tab.item.panel;
        applyAttributes(panel, {
          ...getTabPanelAttributes(tab, styled),
          // A static panel needs a tab stop. A control can receive Tab directly.
          ...((typeof content === 'string' ||
            content.tabIndex < 0 ||
            content.matches(':disabled, [hidden], [inert]')) && { tabindex: 0 })
        });
        if (typeof content === 'string') {
          if (panel.firstElementChild || panel.textContent !== content)
            panel.replaceChildren(content);
        } else if (panel.firstChild !== content) panel.replaceChildren(content);
        panels[tab.index] = panel;
      }
    });

    panels.forEach((panel, index) => place(root, panel, index + 1));

    // Reparenting a focused row or panel can drop focus even if its key survives.
    if (active) {
      const selected = value === undefined ? undefined : nodes.get(value);
      const target =
        selected?.panel.contains(active) &&
        (active !== selected.panel || active.tabIndex === 0)
          ? active
          : (selected?.button ?? list);
      if (target !== host.ownerDocument.activeElement) {
        target.focus();
        if (
          target === selected?.button &&
          typeof target.scrollIntoView === 'function'
        ) {
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
    }
  }

  function eventTab(event: Event) {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    return state.tabs.find(tab => tab.value === target.dataset['tabValue']);
  }

  list.onmousedown = event => {
    if (eventTab(event)?.disabled) event.preventDefault();
  };
  list.onclick = event => {
    const tab = eventTab(event);
    if (!tab?.enabled || event.defaultPrevented) {
      event.preventDefault();
      return;
    }
    if (current.value === undefined) {
      value = tab.value;
      update(current);
    }
    current.onChange?.(tab.value, event);
  };
  list.onkeydown = event => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const tab = eventTab(event);
    if (!tab?.enabled) return;
    const next = resolveNextTab(state, tab.value, event.key, {
      direction:
        current.dir ??
        (getComputedStyle(list).direction === 'rtl' ? 'rtl' : 'ltr')
    });
    if (!next) return;
    event.preventDefault();
    if (next === tab) return;
    // Focus follows the accepted selection in update(), including async hosts.
    nodes.get(next.value)?.button.click();
  };

  update(options);
  host.append(root);
  return {
    update,
    destroy() {
      destroyed = true;
      list.onkeydown = list.onclick = list.onmousedown = null;
      nodes.clear();
      root.remove();
    }
  };
}
