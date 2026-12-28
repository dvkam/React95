import { readFileSync } from 'node:fs';

import { renderButton, renderSelectNative } from 'kit95/fields/server';

const styles = [
  'kit95/themes/original.css',
  'kit95/select.css',
  'kit95/button.css'
].map(path => readFileSync(new URL(import.meta.resolve(path)), 'utf8'));

const paper = renderSelectNative({
  id: 'paper',
  name: 'paper',
  multiple: true,
  required: true,
  size: 8,
  width: 220,
  options: [
    { label: 'ISO', options: [{ value: 'A4' }, { value: 'A5' }] },
    {
      label: 'North America',
      options: [{ value: 'Letter' }, { value: 'Legal', disabled: true }]
    },
    { label: 'Roll', disabled: true, options: [{ value: 'Poster' }] }
  ],
  defaultValue: ['A4', 'Letter']
});

process.stdout.write(`<!doctype html>
<html lang="en" data-kit95-theme="original">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Paper sizes</title>
<style>
${styles.join('\n')}
body {
  margin: 24px auto;
  padding: 0 16px;
  max-width: 24rem;
  font: 1rem/1.5 Arial, sans-serif;
  color: var(--kit95-material-text);
  background: var(--kit95-material);
}
button { font-family: inherit; }
</style>
<form method="get">
  <p><label for="paper">Choose one or more paper sizes</label></p>
  ${paper}
  <p>
    ${renderButton({ type: 'submit', children: 'Apply' })}
    ${renderButton({ type: 'reset', children: 'Reset' })}
  </p>
</form>
<p>Choose Apply and check the address bar for each paper size.</p>
</html>`);
