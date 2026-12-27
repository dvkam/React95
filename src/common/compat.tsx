import { forwardRef, type ComponentType, type ElementType } from 'react';

import type { Theme } from '../types';
import styled from './styled';
import { themeTokenToCssVar, type ThemeColorKey } from './themes/css';

function referencesCssVar(value: string, cssVar: string): boolean {
  return new RegExp(`var\\(\\s*${cssVar}\\s*[,)]`).test(value);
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
      const cssVar = themeTokenToCssVar(key);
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

  const forwardAs = (Styled: typeof BaseStyled) =>
    forwardRef<TElement, TProps>((rawProps, ref) => {
      const { as, ...props } = rawProps as Record<string, unknown> & {
        as?: ElementType;
      };
      return <Styled {...props} forwardedAs={as} ref={ref} />;
    });

  // Keep the static rules in one stylesheet across themes.
  const Base = forwardAs(BaseStyled);
  const CompatComponent = themeKeys?.length
    ? forwardAs(styled(
        Base as unknown as ComponentType<Record<string, unknown>>
      )`
        ${({ theme }) => themeToCssVarDeclarations(theme, themeKeys)}
      `)
    : Base;
  CompatComponent.displayName = displayName;
  return CompatComponent;
}
