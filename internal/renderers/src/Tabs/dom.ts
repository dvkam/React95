import {
  attribute,
  createRefBinding,
  frame,
  setStyle,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import { isComposing } from '../common/isComposing';
import { setChildren, type Content } from '../common/native';
import {
  TABS_CLASS_NAMES as classes,
  TABS_KEYBOARD_KEYS,
  type TabDescriptor,
  type TabsDirection,
  type TabsStateOptions
} from './core';
import { isTabEnabled, isTabDisabled, mapTabRows, nextInRows } from './layout';

export type TabsItem = TabDescriptor<string> & {
  readonly label: Content | readonly Content[];
  readonly ref?: ElementRef<HTMLButtonElement | HTMLAnchorElement>;
  readonly ariaLabel?: string;
  readonly ariaDescribedBy?: string;
  readonly href?: string;
  readonly title?: string;
  readonly className?: string;
  readonly style?: NativeStyle;
  readonly panelClassName?: string;
  readonly panelStyle?: NativeStyle;
  readonly panelRef?: ElementRef<HTMLDivElement>;
  readonly panelAriaDescribedBy?: string;
  readonly panelTabIndex?: 0 | -1;
  readonly onClick?: (value: string, event: MouseEvent) => void;
  /** Use each node once. Retain the same controls across updates to keep drafts. */
  readonly panel: Content | readonly Content[];
};

export type TabsOptions = TabsStateOptions<string, TabsItem> & {
  readonly ariaLabel: string;
  readonly className?: string;
  readonly style?: NativeStyle;
  readonly ref?: ElementRef<HTMLDivElement>;
  readonly dir?: TabsDirection;
  /** Initial selection when the application does not control value. */
  readonly defaultValue?: string;
  readonly onKeyDown?: (event: KeyboardEvent) => void;
  readonly onChange?: (value: string, event: MouseEvent) => void;
};

function place(parent: HTMLElement, node: HTMLElement, index: number) {
  const before = parent.children.item(index);
  if (before !== node) parent.insertBefore(node, before);
}

export function mountTabs(host: HTMLElement, options: TabsOptions) {
  const el = host.ownerDocument.createElement.bind(host.ownerDocument);
  const prefix = generatedId('tabs');
  const root = el('div');
  const list = el('div');
  list.role = 'tablist';
  list.tabIndex = -1;
  root.append(list);
  const bindings = new Map<
    HTMLElement,
    { ref: unknown; release: () => void }
  >();
  let revision = 0;
  const rows: HTMLElement[] = [];
  const nodes = new Map<
    string,
    {
      button: HTMLButtonElement | HTMLAnchorElement;
      panel: HTMLDivElement;
    }
  >();
  let current = options;
  let value = options.defaultValue;
  let enabled: TabsItem[][] = [];
  let destroyed = false;

  function render(next: TabsOptions) {
    const retained = new Set(next.items.map(item => item.value));
    if (retained.size !== next.items.length)
      throw new Error('Tabs requires unique item values.');
    const active = root.querySelector<HTMLElement>(':focus');
    const requested = next.value ?? value;
    current = next;
    value =
      next.items.find(item => item.value === requested && isTabEnabled(item))
        ?.value ?? next.items.find(isTabEnabled)?.value;
    const id = next.idPrefix || prefix;
    attribute(root, 'dir', next.dir);
    frame(list, classes.list, next);
    attribute(list, 'aria-label', next.ariaLabel);
    attribute(
      list,
      'aria-orientation',
      next.orientation === 'vertical' ? 'vertical' : undefined
    );

    for (const [key, { button, panel }] of nodes) {
      if (retained.has(key)) continue;
      button.remove();
      panel.remove();
      nodes.delete(key);
    }

    // The map walks the logical order. Only the displayed rows move on selection.
    let index = 0;
    const { logicalRows, orderedRows } = mapTabRows(
      next.items,
      value,
      next.rows ?? 1,
      (item, selected, tabIndex, row, column) => {
        const rowNode = (rows[row] ??= el('div'));
        const link = item.href !== undefined;
        const tag = link ? 'a' : 'button';
        let pair = nodes.get(item.value);
        if (!pair || pair.button.localName !== tag) {
          pair?.button.remove();
          pair = { button: el(tag), panel: pair?.panel ?? el('div') };
          pair.button.role = 'tab';
          pair.button.dataset['tabValue'] = item.value;
          pair.panel.role = 'tabpanel';
          nodes.set(item.value, pair);
        }
        const { button, panel } = pair;
        const disabled = isTabDisabled(item);
        attribute(button, 'id', item.id ?? id + '-tab-' + index);
        attribute(panel, 'id', item.panelId ?? id + '-panel-' + index);
        frame(button, classes.tab, item);
        attribute(button, 'title', item.title);
        attribute(button, 'aria-label', item.ariaLabel);
        attribute(button, 'aria-describedby', item.ariaDescribedBy);
        attribute(button, 'tabindex', tabIndex);
        button.toggleAttribute('hidden', Boolean(item.hidden));
        button.toggleAttribute('data-disabled', Boolean(item.disabled));
        attribute(
          button,
          'aria-disabled',
          link && disabled ? true : item.ariaDisabled
        );
        attribute(button, 'aria-selected', selected);
        attribute(button, 'aria-controls', panel.id);
        if (link) attribute(button, 'href', disabled ? undefined : item.href);
        else {
          attribute(button, 'type', 'button');
          button.toggleAttribute('disabled', Boolean(item.disabled));
        }
        setChildren(button, item.label);
        place(rowNode, button, column);
        panel.toggleAttribute('hidden', !selected);
        attribute(
          panel,
          'class',
          classes.panel + (item.panelClassName ? ' ' + item.panelClassName : '')
        );
        setStyle(panel, item.panelStyle);
        attribute(panel, 'aria-labelledby', button.id);
        attribute(panel, 'aria-describedby', item.panelAriaDescribedBy);
        setChildren(panel, item.panel);
        // When a panel starts with a control, Tab can reach it directly.
        const first = panel.firstElementChild;
        const focusable =
          first &&
          first === panel.firstChild &&
          (first as HTMLElement | SVGElement).tabIndex >= 0 &&
          !first.matches(':disabled, [hidden], [inert], input[type=hidden]');
        attribute(
          panel,
          'tabindex',
          item.panelTabIndex ?? (focusable ? undefined : 0)
        );
        place(root, panel, ++index);
        return item;
      }
    );
    enabled = logicalRows
      .map(row => row.tabs.filter(isTabEnabled))
      .filter(row => row.length);
    attribute(
      list,
      'data-multi-row',
      logicalRows.length > 1 ? true : undefined
    );
    for (const row of rows.splice(logicalRows.length)) row.remove();
    orderedRows.forEach((row, i) => {
      const node = (rows[row.index] ??= el('div'));
      attribute(node, 'class', classes.row);
      attribute(node, 'data-row-index', row.index);
      place(list, node, i);
    });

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
        )
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  function eventTab(event: Event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>('[role=tab]:not(:disabled)');
    return current.items.find(item => nodes.get(item.value)?.button === button);
  }

  function isCurrent(snapshot: TabsOptions) {
    return !destroyed && snapshot === current;
  }

  function activate(tab: TabsItem, event: MouseEvent) {
    const before = current;
    tab.onClick?.(tab.value, event);
    if (!isCurrent(before) || event.defaultPrevented) return;
    if (current.value === undefined) {
      value = tab.value;
      render(current);
    }
    if (isCurrent(before)) current.onChange?.(tab.value, event);
  }

  list.onmousedown = event => {
    const item = eventTab(event);
    if (item && isTabDisabled(item)) event.preventDefault();
  };
  list.onclick = event => {
    const tab = eventTab(event);
    if (!tab || !isTabEnabled(tab)) {
      event.preventDefault();
      return;
    }
    if (!event.defaultPrevented) activate(tab, event);
  };
  list.onkeydown = event => {
    current.onKeyDown?.(event);
    if (
      isComposing(event) ||
      destroyed ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const tab = eventTab(event);
    if (!tab) return;
    if (
      tab.href !== undefined &&
      (event.key === ' ' || event.key === 'Spacebar')
    ) {
      event.preventDefault();
      if (isTabEnabled(tab)) nodes.get(tab.value)?.button.click();
      return;
    }
    if (!(TABS_KEYBOARD_KEYS as readonly string[]).includes(event.key)) return;
    const next = nextInRows(
      enabled,
      item => item === tab,
      event.key,
      current.orientation === 'vertical',
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        (current.dir ?? getComputedStyle(list).direction) === 'rtl'
    );
    if (!next) return;
    event.preventDefault();
    // Focus follows the accepted selection in render(), including async hosts.
    if (next !== tab) nodes.get(next.value)?.button.click();
  };

  function syncRefs(next: TabsOptions) {
    const version = ++revision;
    const stale = new Map(bindings);
    const pending: (() => void)[] = [];
    function part<T extends HTMLElement>(node: T, ref?: ElementRef<T>) {
      if (!ref) return;
      if (bindings.get(node)?.ref === ref) stale.delete(node);
      else
        pending.push(() => {
          const release = createRefBinding<T>();
          bindings.set(node, { ref, release });
          release(ref, node);
        });
    }
    part(list, next.ref);
    for (const item of next.items) {
      const pair = nodes.get(item.value);
      if (pair) {
        part(pair.button, item.ref);
        part(pair.panel, item.panelRef);
      }
    }
    // A ref can move between retained tabs. Release old bindings first.
    for (const [node, { release }] of stale) {
      bindings.delete(node);
      release();
      if (version !== revision) return;
    }
    for (const bind of pending) {
      bind();
      if (version !== revision) return;
    }
  }
  render(options);
  host.append(root);
  syncRefs(options);
  function update(next: TabsOptions) {
    if (destroyed) return;
    render(next);
    if (isCurrent(next)) syncRefs(next);
  }
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      revision++;
      list.onkeydown = list.onclick = list.onmousedown = null;
      nodes.clear();
      for (const { release } of bindings.values()) release();
      bindings.clear();
      root.remove();
    }
  };
}
