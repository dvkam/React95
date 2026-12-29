import assert from 'node:assert/strict';

// Collect the dependencies Vite actually bundled before the second pass
// combines the generated modules. Only the first pass has package paths.
export function browserLicenses() {
  const files = new Map();
  const license = { fileName: 'licenses.json' };
  function collect(output) {
    const report = output.find(
      item => item.type === 'asset' && item.fileName === license.fileName
    );
    assert.ok(report, 'Missing Vite license report');
    for (const { name, version, identifier, text } of JSON.parse(
      report.source
    )) {
      const key = name + '@' + version;
      files.set(key, [key, identifier, text].filter(Boolean).join('\n'));
    }
    return output.filter(item => item !== report);
  }
  function render() {
    assert.ok(files.size > 0, 'Missing browser dependencies');
    return (
      [...files.keys()]
        .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
        .map(key => files.get(key))
        .join('\n\n') + '\n'
    );
  }
  return { license, collect, render };
}
