export function setText(node: Element, value: string) {
  if (node.textContent !== value) node.replaceChildren(value);
}

export function createControlElements(doc: Document) {
  function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className = '',
    text = ''
  ) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(label: string, className = '') {
    const node = el(
      'button',
      className ? 'kit95-button ' + className : 'kit95-button',
      label
    );
    node.type = 'button';
    node.dataset['size'] = 'sm';
    return node;
  }

  return { el, button };
}

// Keep focused controls and loaded images when a host updates a list.
export function keyedRows<T>(
  parent: HTMLElement,
  keyOf: (item: T) => string,
  create: (key: string) => {
    row: HTMLElement;
    update: (data: T, index: number) => void;
    destroy?: () => void;
  }
) {
  const rows = new Map<string, ReturnType<typeof create>>();
  return (data: readonly T[]) => {
    const keys = new Set(data.map(keyOf));
    for (const [key, item] of rows) {
      if (!keys.has(key)) {
        item.destroy?.();
        item.row.remove();
        rows.delete(key);
      }
    }
    data.forEach((value, index) => {
      const key = keyOf(value);
      const item = rows.get(key) ?? create(key);
      rows.set(key, item);
      item.update(value, index);
      const before = parent.children.item(index);
      if (before !== item.row) parent.insertBefore(item.row, before);
    });
  };
}
