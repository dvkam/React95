import {
  renderAnchor,
  renderCheckbox,
  renderColorInput,
  renderDatePicker,
  renderNumberInput,
  renderSelectNative,
  renderRadio,
  renderSlider,
  renderTextInput
} from 'kit95/fields/server';
import { renderControl } from 'kit95/server';
import { renderTable } from 'kit95/table/server';
import { renderTabs } from 'kit95/tabs/server';

const renderers = {
  Anchor: options =>
    renderAnchor(options) +
    '<p id="instructions" tabindex="-1">Choose a folder, then press Save.</p>',
  Checkbox: renderCheckbox,
  ColorInput: renderColorInput,
  DatePicker: renderDatePicker,
  NumberInput: renderNumberInput,
  Radio: renderRadio,
  Select: renderSelectNative,
  Tabs: renderTabs,
  TextInput: renderTextInput,
  Table: renderTable
};

// Native fields need their server markup so the browser can show edits.
// TreeView uses native disclosures. The display controls need only their markup.
export async function renderSample(document, { name, slug }, options) {
  if (name === 'Slider') {
    // The usual server field accepts drafts until the client snaps them.
    // The standalone file needs the native step for keyboard input.
    const host = document.createElement('div');
    host.innerHTML = renderSlider(options);
    host.querySelector('input').step = String(options.step);
    return host.innerHTML;
  }
  if (Object.hasOwn(renderers, name)) return renderers[name](options);
  const module = await import('kit95/' + slug + '/dom');
  return renderControl(document, module['mount' + name], options);
}
