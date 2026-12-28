import type { ContainerOptions } from './native';

export type SizedOptions = ContainerOptions & { size?: string | number };

export function setSize(
  root: HTMLElement,
  variable: string,
  { size, style }: SizedOptions
) {
  if (size !== undefined && style?.[variable] === undefined) {
    root.style.setProperty(
      variable,
      typeof size === 'number' ? `${size}px` : size
    );
  }
}
