import {
  attribute,
  mountContainer,
  type ContainerOptions
} from '../common/native';

export type CounterOptions = Omit<ContainerOptions, 'children'> & {
  minLength?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  value?: number;
};

export function mountCounter(host: HTMLElement, options: CounterOptions = {}) {
  const doc = host.ownerDocument;
  return mountContainer(host, options, 'div', 'kit95-counter', (root, next) => {
    const { value = 0, minLength = 3, size = 'md' } = next;
    attribute(root, 'data-size', size);
    const digits =
      value < 0
        ? '-' + String(-value).padStart(minLength - 1, '0')
        : String(value).padStart(minLength, '0');
    Array.from(digits).forEach((digit, index) => {
      const cell = root.children[index] ?? doc.createElement('span');
      if (cell.getAttribute('data-digit') === digit) return;
      attribute(cell, 'data-digit', digit);
      const text = doc.createElement('span');
      text.textContent = digit;
      cell.replaceChildren(text);
      if (/\d/.test(digit)) {
        for (let segment = 0; segment < 7; segment++)
          cell.append(doc.createElement('i'));
      }
      if (!cell.parentNode) root.append(cell);
    });
    while (root.childElementCount > digits.length)
      root.lastElementChild?.remove();
  });
}
