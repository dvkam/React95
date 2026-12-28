import { mountTokenField } from 'kit95/token-field/dom';

import { createDirectory, host } from './field';

const root = host();
const search = root.querySelector('[role=search]');
const review = root.querySelector<HTMLButtonElement>('[name=review]')?.form;
const input = search?.querySelector<HTMLInputElement>('input[name=q]');
// Leave a search in progress alone, including any uncommitted IME text.
// The form works even if the script fails to download or mount.
if (
  search &&
  review &&
  input &&
  !input.value &&
  !root.matches(':focus-within')
) {
  const panel = document.createElement('div');
  const directory = createDirectory(options =>
    field.update({ ...options, name: 'id' })
  );
  const field = mountTokenField(panel, { ...directory.initial, name: 'id' });
  review.prepend(panel);
  search.remove();
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    directory.destroy();
    field.destroy();
  });
}
