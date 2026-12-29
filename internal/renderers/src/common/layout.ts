import { getSize } from './utils';

// For an explicit `as`, use the target's attributes, handlers and ref.
// Keep the default signature last for ComponentProps and existing wrappers.
type LayoutProps<P> = Omit<
  P,
  'as' | Exclude<keyof React.HTMLAttributes<HTMLElement>, 'children'>
>;

export type LayoutComponent<E extends HTMLElement, P> = {
  <C extends React.ElementType>(
    props: { as: C } & LayoutProps<P> &
      Omit<React.ComponentPropsWithRef<C>, 'as' | keyof LayoutProps<P>>
  ): React.ReactElement | null;
} & React.ForwardRefExoticComponent<P & React.RefAttributes<E>>;

export function mergeClassName(base: string, className?: string) {
  if (!className) {
    return base;
  }
  return className.split(/\s+/).includes(base)
    ? className
    : `${base} ${className}`;
}

// Keep width and height in CSS so consumer rules can override the given size.
export function sizeStyle(
  variable: string,
  size: string | number | undefined,
  style: React.CSSProperties | undefined
) {
  return size === undefined ? style : { [variable]: getSize(size), ...style };
}
