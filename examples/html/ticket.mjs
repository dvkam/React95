import { join } from 'node:path';

import {
  renderAnchor,
  renderButton,
  renderCheckbox,
  renderColorInput,
  renderNumberInput,
  renderRadio,
  renderSelectNative,
  renderSlider,
  renderTextInput
} from 'kit95/fields/server';
import { renderTable } from 'kit95/table/server';
import { renderTabLinks } from 'kit95/tabs/server';
import { build } from 'vite';

// Only the build runs JavaScript. Keep the CSS in the file so it works offline.
export async function ticket() {
  const root = import.meta.dirname;
  const result = await build({
    root,
    logLevel: 'error',
    configFile: false,
    build: {
      write: false,
      rolldownOptions: { input: join(root, 'ticket.css') }
    }
  });
  const css = result.output.find(
    item => item.type === 'asset' && item.fileName.endsWith('.css')
  );
  if (!css) throw new Error('Missing ticket stylesheet.');

  const sections = renderTabLinks({
    ariaLabel: 'Print settings',
    items: [
      { panelId: 'files', label: 'Files' },
      { panelId: 'paper', label: 'Paper' },
      { panelId: 'ink', label: 'Ink' }
    ]
  });
  const files = renderTable({
    caption: 'Documents',
    columns: [
      { key: 'file', label: 'File' },
      { key: 'pages', label: 'Pages' }
    ],
    rows: [
      { file: 'Cover.pdf', pages: 1 },
      { file: 'Map.pdf', pages: 2 },
      { file: 'Ticket.pdf', pages: 1 }
    ]
  });
  const name = renderTextInput({
    id: 'name',
    name: 'job',
    defaultValue: 'Field trip',
    maxLength: 24,
    fullWidth: true
  });
  const copies = renderNumberInput({
    id: 'copies',
    name: 'copies',
    min: 1,
    max: 99,
    defaultValue: 2,
    required: true,
    width: 90
  });
  const paper = renderSelectNative({
    id: 'size',
    name: 'size',
    defaultValue: 'A4',
    width: 124,
    options: [{ value: 'A4' }, { value: 'Letter' }, { value: 'Legal' }]
  });
  const orientation = ['Portrait', 'Landscape']
    .map(value =>
      renderRadio({
        name: 'orientation',
        label: value,
        value,
        defaultChecked: value === 'Portrait'
      })
    )
    .join('');
  const duplex = renderCheckbox({
    name: 'duplex',
    label: 'Print on both sides',
    defaultChecked: true
  });
  const color = renderColorInput({
    id: 'color',
    name: 'color',
    defaultValue: '#008080'
  });
  const density = renderSlider({
    id: 'density',
    name: 'density',
    min: 0,
    max: 100,
    defaultValue: 70,
    size: 160
  });
  const reset = renderButton({ type: 'reset', children: 'Reset' });
  const back = renderAnchor({ href: '#job', children: 'Back to top' });

  return `<!doctype html>
<html lang="en" data-kit95-theme="original">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:,">
  <title>Print ticket</title>
  <style>${css.source}</style>
</head>
<body>
  <main class="kit95-window" id="job">
    <h1 class="kit95-window-header">Print ticket</h1>
    <p>Fill in the ticket and print it with your browser. Edits stay on this page.</p>
    <form method="dialog">
      ${sections}
      <section id="files" aria-labelledby="files-tab" class="kit95-tab-body">
        <label for="name">Job name, up to 24 characters</label>
        ${name}
        ${files}
      </section>
      <section id="paper" aria-labelledby="paper-tab" class="kit95-tab-body">
        <h2>Paper</h2>
        <div class="row">
          <div><label for="size">Size</label>${paper}</div>
          <div><label for="copies">Copies</label>${copies}</div>
        </div>
        <fieldset><legend>Orientation</legend><div class="row">${orientation}</div></fieldset>
        ${duplex}
      </section>
      <section id="ink" aria-labelledby="ink-tab" class="kit95-tab-body">
        <h2>Ink</h2>
        <div class="row">
          <div><label for="color">Color</label>${color}</div>
          <div><label for="density">Density</label>${density}</div>
        </div>
      </section>
      <footer>${back}${reset}</footer>
    </form>
  </main>
</body>
</html>`;
}

if (import.meta.main) process.stdout.write(await ticket());
