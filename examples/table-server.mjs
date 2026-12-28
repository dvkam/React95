import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

import { renderTable } from 'kit95/table/server';

const css = ['kit95/themes/original.css', 'kit95/table.css']
  .map(path => readFileSync(new URL(import.meta.resolve(path)), 'utf8'))
  .join('\n');
const columns = [
  { key: 'name', label: 'Name' },
  { key: 'size', label: 'Size in bytes' }
];
const files = [
  { name: 'Budget.csv', size: 31744 },
  { name: 'Readme.txt', size: 8192 },
  { name: 'Sunset.bmp', size: 491520 }
];

function order(params) {
  for (const { key } of columns) {
    const direction = params.get(key);
    if (direction === 'asc' || direction === 'desc')
      return { column: key, direction };
  }
  return { column: 'name', direction: 'asc' };
}

function report(params) {
  const sort = order(params);
  const rows = files.toSorted((a, b) => {
    const comparison =
      sort.column === 'size' ? a.size - b.size : a.name.localeCompare(b.name);
    return sort.direction === 'asc' ? comparison : -comparison;
  });
  const table = renderTable({
    caption: 'Documents',
    columns,
    rows,
    sort,
    sortButton: next => ({ name: next.column, value: next.direction })
  });
  return `<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Documents</title>
  <style>${css}</style>
  <form method="get" data-kit95-theme="original">${table}</form>
</html>`;
}

const app = createServer((request, response) => {
  const url = URL.parse(request.url, 'http://127.0.0.1');
  if (url?.pathname !== '/') {
    response.writeHead(404);
    response.end();
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(report(url.searchParams));
});
app.listen(0, '127.0.0.1', () => {
  process.stdout.write(`http://127.0.0.1:${app.address().port}/\n`);
});
