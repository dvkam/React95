// Give matching selectors and custom properties the same spelling in all
// four sheets so gzip can reuse whole rules across kits.
const prefix = '@kit-';

export function packCss(sheet, kit) {
  if (sheet.includes(prefix)) throw new Error('Reserved CSS prefix ' + prefix);
  return sheet.replaceAll(kit + '-', prefix);
}

export function comparisonCss(blocks, kit) {
  // A block boundary can fall in the middle of a prefix.
  return blocks
    .map(row => row[kit])
    .join('')
    .replaceAll(prefix, kit + '-');
}
