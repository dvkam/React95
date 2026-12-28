import {
  renderAnchor,
  renderCheckbox,
  renderColorInput,
  renderRadio,
  renderSlider,
  renderTextInput
} from 'kit95/fields/server';
import { renderTable } from 'kit95/table/server';

const renderers = {
  Anchor: options =>
    renderAnchor(options) +
    '<p id="instructions" tabindex="-1">Choose a folder, then press Save.</p>',
  Checkbox: renderCheckbox,
  ColorInput: renderColorInput,
  Radio: renderRadio,
  TextInput: renderTextInput,
  Table: renderTable
};

// Native fields need their server markup so the browser can show edits.
// For display controls, keep the markup and discard the mount after the build.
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
  const host = document.createElement('div');
  const control = module['mount' + name](host, options);
  try {
    return host.innerHTML;
  } finally {
    control.destroy();
  }
}
