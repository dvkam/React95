import { themeToCssVariables } from 'kit95';
import { useMemo, type CSSProperties, type ReactNode } from 'react';

import {
  getReadableSelectedColors,
  getReadableSidebarColors,
  type Theme
} from './themes';

export function PlaygroundTheme({
  theme,
  children
}: {
  theme: Theme;
  children: ReactNode;
}) {
  const tokens = useMemo(() => {
    const sidebar = getReadableSidebarColors(theme);
    const selected = getReadableSelectedColors(theme);
    return {
      ...themeToCssVariables(theme),
      '--pg-sidebar-bg': sidebar.bg,
      '--pg-sidebar-fg': sidebar.fg,
      '--pg-selected-bg': selected.bg,
      '--pg-selected-fg': selected.fg
    } as CSSProperties;
  }, [theme]);

  return (
    <div className='pg-theme' data-kit95-theme={theme.name} style={tokens}>
      {children}
    </div>
  );
}
