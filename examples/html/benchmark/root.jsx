import original from 'kit95/themes/original';
import { ThemeProvider } from 'styled-components';

import './store.css';

export {
  Checkbox,
  GroupBox,
  NumberInput,
  Tab,
  TabBody,
  Tabs,
  Window,
  WindowContent,
  WindowHeader
} from 'kit95';

export function Provider({ children }) {
  return <ThemeProvider theme={original}>{children}</ThemeProvider>;
}
