let bundle: string | undefined;
let count = 0;

// DOM controls can start in a template or another document. Each bundle
// needs a distinct prefix even before its first host joins the page.
export function generatedId(family: string) {
  bundle ??= crypto.getRandomValues(new Uint32Array(2)).join('-');
  return `kit95-${family}-${bundle}-${++count}`;
}
