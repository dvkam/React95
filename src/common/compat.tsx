import { forwardRef, type ComponentType, type ElementType } from 'react';
import { css } from 'styled-components';

import type { CommonStyledProps, Theme } from '../types';
import styled from './styled';
import { themeCssVars, type ThemeColorKey } from './themes/css';

function referencesCssVar(value: string, cssVar: string): boolean {
  const escaped = cssVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`var\\(\\s*${escaped}(?:\\s*[,)])`).test(value);
}

export function themeToCssVarDeclarations(
  theme: Partial<Theme> | undefined,
  keys: readonly ThemeColorKey[]
): string {
  if (!theme) {
    return '';
  }

  return keys
    .flatMap(key => {
      const cssVar = themeCssVars[key];
      const value = theme[key];
      return typeof value === 'string' &&
        value.length > 0 &&
        !referencesCssVar(value, cssVar)
        ? [`${cssVar}: ${value};`]
        : [];
    })
    .join('\n');
}

export function scopeClassCss(rawCss: unknown, className: string): string {
  if (typeof rawCss !== 'string') {
    return '';
  }
  const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return rawCss.replace(new RegExp(`\\.${escaped}(?![\\w-])`, 'g'), '&');
}

export function createScopedCompat<TElement, TProps extends CommonStyledProps>({
  Component,
  rawCss,
  className,
  themeKeys,
  displayName
}: {
  Component: ComponentType<TProps>;
  rawCss: unknown;
  className: string;
  themeKeys: readonly ThemeColorKey[];
  displayName: string;
}) {
  const scopedCss = scopeClassCss(rawCss, className);

  const BaseStyled = styled(Component)`
    ${scopedCss}
  `;

  // Non-styled boundary keeps BaseStyled rules injected once globally
  // instead of duplicating them for every ThemeProvider theme.
  const UnstyledBoundary = forwardRef<TElement, TProps>(
    ({ as, ...props }, ref) => (
      <BaseStyled
        {...(props as unknown as TProps)}
        forwardedAs={as as ElementType | undefined}
        ref={ref}
      />
    )
  );

  const StyledBridge = styled(UnstyledBoundary)`
    ${({ theme }) => {
      const declarations = themeToCssVarDeclarations(
        theme as Partial<Theme>,
        themeKeys
      );
      return declarations
        ? css`
            ${declarations}
          `
        : '';
    }}
  `;

  const CompatComponent = forwardRef<TElement, TProps>(
    ({ as, ...props }, ref) => (
      <StyledBridge
        {...(props as unknown as TProps)}
        forwardedAs={as as ElementType | undefined}
        ref={ref}
      />
    )
  );

  CompatComponent.displayName = displayName;
  return CompatComponent;
}
