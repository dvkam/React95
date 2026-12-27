import { forwardRef, type ComponentType, type ElementType } from 'react';

import { scopeClassCss, themeToCssVarDeclarations } from './compat';
import styled from './styled';
import type { ThemeColorKey } from './themes/css';

// Render the standalone control first so it consumes its own props. Keep
// styled-components at the DOM boundary to filter consumer styling props.
export function createLayoutCompat<E, P extends object>({
  Component,
  className,
  displayName,
  rawCss,
  tag = 'div',
  themeKeys
}: {
  Component: ComponentType<P>;
  className: string;
  displayName: string;
  rawCss: string;
  tag?: ElementType;
  themeKeys?: readonly ThemeColorKey[];
}) {
  const Base = styled.div.attrs<{ $target: ElementType }>(({ $target }) => ({
    as: $target
  }))`
    ${scopeClassCss(rawCss, className)}
  `;
  const Styled = themeKeys
    ? styled(Base)`
        ${({ theme }) => themeToCssVarDeclarations(theme, themeKeys)}
      `
    : Base;

  const Control = Component as ComponentType<Record<string, unknown>>;
  const Compat = forwardRef<E, P>((props, ref) => {
    const { as = tag, ...rest } = props as Record<string, unknown>;
    return <Control {...rest} as={Styled} $target={as} ref={ref} />;
  });
  Compat.displayName = displayName;
  return Compat;
}

// v5 supplies the validator and the target. v6 passes only the target.
export function forwardLayoutProps(...omit: string[]) {
  return <K extends string>(
    prop: K,
    valid: (key: K) => boolean,
    target?: unknown
  ) => !omit.includes(prop) && (typeof target !== 'string' || valid(prop));
}
