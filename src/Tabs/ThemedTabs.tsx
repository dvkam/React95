import { forwardRef } from 'react';
import { css } from 'styled-components';
import styled from '../common/styled';
import { themeCssVars } from '../common/themes/css';
import type { Theme } from '../types';
import {
  Tab as StandaloneTab,
  TabBody as StandaloneTabBody,
  Tabs as StandaloneTabs,
  type TabBodyProps,
  type TabProps,
  type TabsProps
} from './Tabs';
import { tabsCss } from './styles';

const TABS_THEME_KEYS = [
  'material',
  'materialText',
  'borderLightest',
  'borderLight',
  'borderDark',
  'borderDarkest'
] as const;

const isSelfReferencingCssVar = (cssVar: string, value: string) =>
  new RegExp(`var\\(\\s*${cssVar}(?:\\s*,|\\s*\\))`).test(value);

const getThemeCssVarOverrides = (theme?: Partial<Theme>) => {
  if (!theme) {
    return '';
  }

  return TABS_THEME_KEYS.flatMap(key => {
    const value = theme[key];
    const cssVar = themeCssVars[key];
    if (
      typeof value !== 'string' ||
      value.length === 0 ||
      isSelfReferencingCssVar(cssVar, value)
    ) {
      return [];
    }
    return [`${cssVar}: ${value};`];
  }).join('\n');
};

const themeDeclarations = ({ theme }: { theme?: Partial<Theme> }) => {
  const declarations = getThemeCssVarOverrides(theme);
  return declarations
    ? css`
        ${declarations}
      `
    : '';
};

const splitTabsCss = (source: string) => {
  const surfaceHeader = '.react95-tab,\n.react95-tab-body {';
  const bodyHeader = '.react95-tab-body:where(:not([hidden])) {';
  const tabHeader = '\n.react95-tab {';
  const surfaceStart = source.indexOf(surfaceHeader);
  const bodyStart = source.indexOf(bodyHeader, surfaceStart);
  const tabStart = source.indexOf(tabHeader, bodyStart);

  const tabsPart = source.slice(0, surfaceStart).trim();
  const surfaceBlock = source
    .slice(surfaceStart + surfaceHeader.length, bodyStart)
    .trim();
  const bodyPart = source.slice(bodyStart, tabStart).trim();
  const tabPart = source.slice(tabStart).trim();

  return {
    tabsRootCss: tabsPart,
    tabBodyCss: `.react95-tab-body {\n  ${surfaceBlock}\n\n${bodyPart}`,
    tabCss: `.react95-tab {\n  ${surfaceBlock}\n\n${tabPart}`
  };
};

const { tabsRootCss, tabBodyCss, tabCss } = splitTabsCss(tabsCss);

const scopedTabsCss = tabsRootCss.replace(/\.react95-tabs(?![\w-])/g, '&');
const scopedTabCss = tabCss.replace(/\.react95-tab(?![\w-])/g, '&');
const scopedTabBodyCss = tabBodyCss.replace(
  /\.react95-tab-body(?![\w-])/g,
  '&'
);

const BaseStyledTabs = styled(StandaloneTabs)`
  ${scopedTabsCss}
`;

// Separate the static base stylesheet from the themed wrapper so base rules are
// injected once globally instead of repeating for each ThemeProvider theme.
const BaseTabs = forwardRef<HTMLDivElement, TabsProps>(
  ({ as, ...otherProps }, ref) => (
    <BaseStyledTabs {...otherProps} forwardedAs={as} ref={ref} />
  )
);

const StyledTabs = styled(BaseTabs)`
  ${themeDeclarations}
`;

const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  ({ as, ...otherProps }, ref) => (
    <StyledTabs {...otherProps} forwardedAs={as} ref={ref} />
  )
);
Tabs.displayName = 'Tabs';

const BaseStyledTab = styled(StandaloneTab)`
  ${scopedTabCss}
`;

const BaseTab = forwardRef<HTMLButtonElement, TabProps>(
  ({ as, ...otherProps }, ref) => (
    <BaseStyledTab {...otherProps} forwardedAs={as} ref={ref} />
  )
);

const StyledTab = styled(BaseTab)`
  ${themeDeclarations}
`;

const Tab = forwardRef<HTMLButtonElement, TabProps>(
  ({ as, ...otherProps }, ref) => (
    <StyledTab {...otherProps} forwardedAs={as} ref={ref} />
  )
);
Tab.displayName = 'Tab';

const BaseStyledTabBody = styled(StandaloneTabBody)`
  ${scopedTabBodyCss}
`;

const BaseTabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ as, ...otherProps }, ref) => (
    <BaseStyledTabBody {...otherProps} forwardedAs={as} ref={ref} />
  )
);

const StyledTabBody = styled(BaseTabBody)`
  ${themeDeclarations}
`;

const TabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ as, ...otherProps }, ref) => (
    <StyledTabBody {...otherProps} forwardedAs={as} ref={ref} />
  )
);
TabBody.displayName = 'TabBody';

export { Tab, Tabs, TabBody, type TabProps, type TabsProps, type TabBodyProps };
