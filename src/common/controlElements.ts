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
