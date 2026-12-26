import { forwardRef, type ComponentType, type ElementType } from 'react';
import { css } from 'styled-components';

import type { Theme } from '../types';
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

export function createScopedCompat<TElement, TProps extends object>({
  Component,
  rawCss,
  scopedCss: providedScopedCss,
  className,
  themeKeys,
  displayName
}: {
  Component: ComponentType<TProps>;
  rawCss?: unknown;
  scopedCss?: string;
  className?: string;
  themeKeys?: readonly ThemeColorKey[];
  displayName: string;
}) {
  const scopedCss =
    providedScopedCss ?? (className ? scopeClassCss(rawCss, className) : '');

  const BaseStyled = styled(
    Component as ComponentType<Record<string, unknown>>
  )`
    ${scopedCss}
  `;

  if (!themeKeys || themeKeys.length === 0) {
    const SimpleCompat = forwardRef<TElement, TProps>((rawProps, ref) => {
      const { as, ...props } = rawProps as Record<string, unknown> & {
        as?: ElementType;
      };
      return <BaseStyled {...props} forwardedAs={as} ref={ref} />;
    });
    SimpleCompat.displayName = displayName;
    return SimpleCompat;
  }

  // Non-styled boundary keeps BaseStyled rules injected once globally
  // instead of duplicating them for every ThemeProvider theme.
  const UnstyledBoundary = forwardRef<TElement, TProps>((rawProps, ref) => {
    const { as, ...props } = rawProps as Record<string, unknown> & {
      as?: ElementType;
    };
    return <BaseStyled {...props} forwardedAs={as} ref={ref} />;
  });

  const StyledBridge = styled(
    UnstyledBoundary as unknown as ComponentType<Record<string, unknown>>
  )`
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

  const CompatComponent = forwardRef<TElement, TProps>((rawProps, ref) => {
    const { as, ...props } = rawProps as Record<string, unknown> & {
      as?: ElementType;
    };
    return <StyledBridge {...props} forwardedAs={as} ref={ref} />;
  });

  CompatComponent.displayName = displayName;
  return CompatComponent;
}
