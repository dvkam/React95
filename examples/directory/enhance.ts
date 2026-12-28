import { mountTokenField } from 'kit95/token-field/dom';

import { createDirectory, host } from './field';

const root = host();
const input = root.querySelector<HTMLInputElement>('input[name=q]');
// Leave a search in progress alone, including any uncommitted IME text.
// The form works even if the script fails to download or mount.
if (input && !input.value && !root.matches(':focus-within')) {
  const directory = createDirectory(options => field.update(options));
  const field = mountTokenField(root, directory.initial);
  input.form?.remove();
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    directory.destroy();
    field.destroy();
  });
}
