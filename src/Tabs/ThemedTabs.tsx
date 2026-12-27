import { createScopedCompat } from '../common/compat';
import { TABS_CLASS_NAME, TAB_CLASS_NAME, TAB_BODY_CLASS_NAME } from './core';
import { tabsListCss, tabCss, tabBodyCss } from './styles';
import {
  Tab as StandaloneTab,
  TabBody as StandaloneTabBody,
  Tabs as StandaloneTabs,
  type TabBodyProps,
  type TabProps,
  type TabsProps
} from './Tabs';

const TABS_THEME_KEYS = [
  'material',
  'materialText',
  'borderLightest',
  'borderLight',
  'borderDark',
  'borderDarkest'
] as const;

const Tabs = /* @__PURE__ */ createScopedCompat<HTMLDivElement, TabsProps>({
  Component: StandaloneTabs,
  rawCss: tabsListCss,
  className: TABS_CLASS_NAME,
  themeKeys: TABS_THEME_KEYS,
  displayName: 'Tabs'
});

const Tab = /* @__PURE__ */ createScopedCompat<HTMLButtonElement, TabProps>({
  Component: StandaloneTab,
  rawCss: tabCss,
  className: TAB_CLASS_NAME,
  themeKeys: TABS_THEME_KEYS,
  displayName: 'Tab'
});

const TabBody = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  TabBodyProps
>({
  Component: StandaloneTabBody,
  rawCss: tabBodyCss,
  className: TAB_BODY_CLASS_NAME,
  themeKeys: TABS_THEME_KEYS,
  displayName: 'TabBody'
});

export { Tab, Tabs, TabBody, type TabProps, type TabsProps, type TabBodyProps };
