import { useContext } from 'react';
import { ThemeContext } from 'styled-components';
import { cssVarTheme, themeCssVars } from '../common/themes/css';
import * as Standalone from './Tabs';
import { tabsCss } from './styles';

const colors = [
  'material',
  'materialText',
  'borderLightest',
  'borderLight',
  'borderDark',
  'borderDarkest'
] as const;

function withTabTheme<P extends { style?: React.CSSProperties }>(
  Component: React.ComponentType<P>
) {
  function Themed(props: P) {
    const { style } = props;
    const theme = useContext(ThemeContext);
    const variables: Record<string, string> = {};
    if (theme) {
      colors.forEach(color => {
        // Self-referencing variables would mask the inherited CSS theme.
        if (theme[color] !== cssVarTheme[color]) {
          variables[themeCssVars[color]] = theme[color];
        }
      });
    }
    return (
      <>
        <style href='react95-tabs' precedence='react95'>
          {tabsCss}
        </style>
        <Component {...props} style={{ ...variables, ...style }} />
      </>
    );
  }

  Themed.displayName = Component.displayName;
  return Themed;
}

export const Tab = withTabTheme(Standalone.Tab);
export const Tabs = withTabTheme(Standalone.Tabs);
export const TabBody = withTabTheme(Standalone.TabBody);
export type { TabProps, TabsProps, TabBodyProps } from './Tabs';
