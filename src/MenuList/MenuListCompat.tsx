import { scopeClassCss, themeToCssVarDeclarations } from '../common/compat';
import { createLayoutCompat, forwardLayoutProps } from '../common/layoutCompat';
import styled from '../common/styled';
import type { Sizes } from '../types';
import {
  MENU_LIST_CLASS_NAME,
  MENU_LIST_ITEM_CLASS_NAME,
  MenuList as BaseMenuList,
  MenuListItem as BaseMenuListItem,
  type MenuListProps,
  type MenuListItemProps
} from './MenuList';

import rawCss from './MenuList.css?raw';

const itemStart = rawCss.indexOf(`.${MENU_LIST_ITEM_CLASS_NAME}`);
const itemCss = rawCss.slice(itemStart);
const itemKeys = [
  'materialText',
  'materialTextInvert',
  'materialTextDisabled',
  'materialTextDisabledShadow',
  'hoverBackground'
] as const;

const MenuList = /* @__PURE__ */ createLayoutCompat<
  HTMLUListElement,
  MenuListProps
>({
  Component: BaseMenuList,
  className: MENU_LIST_CLASS_NAME,
  displayName: 'MenuList',
  tag: 'ul',
  rawCss: rawCss.slice(0, itemStart),
  themeKeys: [
    'material',
    'materialText',
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest'
  ]
}) as typeof BaseMenuList;

const MenuListItem = /* @__PURE__ */ createLayoutCompat<
  HTMLLIElement,
  MenuListItemProps
>({
  Component: BaseMenuListItem,
  className: MENU_LIST_ITEM_CLASS_NAME,
  displayName: 'MenuListItem',
  tag: 'li',
  rawCss: itemCss,
  themeKeys: itemKeys
}) as typeof BaseMenuListItem;

type LegacyItemProps = {
  $disabled?: boolean;
  square?: boolean;
  primary?: boolean;
  size: Sizes;
};

const StyledMenuListItem = styled.li
  .withConfig<LegacyItemProps>({
    shouldForwardProp: forwardLayoutProps('size', 'square', 'primary')
  })
  .attrs<LegacyItemProps>(({ size, square, primary, $disabled }) => ({
    className: MENU_LIST_ITEM_CLASS_NAME,
    'data-size': size,
    'data-square': square ? '' : undefined,
    'data-primary': primary ? '' : undefined,
    'aria-disabled': $disabled
  }))`
  ${scopeClassCss(itemCss, MENU_LIST_ITEM_CLASS_NAME)}
  ${({ theme }) => themeToCssVarDeclarations(theme, itemKeys)}
`;

export {
  MenuList,
  MenuListItem,
  StyledMenuListItem,
  MENU_LIST_CLASS_NAME,
  MENU_LIST_ITEM_CLASS_NAME,
  type MenuListProps,
  type MenuListItemProps
};
