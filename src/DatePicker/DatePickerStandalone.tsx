import { Button } from '../Button/Button';
import { NumberInput } from '../NumberInput/NumberInput';
import { ScrollView } from '../ScrollView/ScrollView';
import { Select } from '../Select/SelectStandalone';
import { Toolbar } from '../Toolbar/Toolbar';
import { Window, WindowContent, WindowHeader } from '../Window/Window';
import { createDatePicker } from './DatePickerBase';

export const DatePicker = /* @__PURE__ */ createDatePicker({
  Button,
  NumberInput,
  ScrollView,
  Select,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader
});
export { DATE_PICKER_CLASS_NAME, type DatePickerProps } from './DatePickerBase';
