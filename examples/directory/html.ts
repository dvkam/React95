import { mountTokenField } from 'kit95/token-field/dom';

import { createDirectory, host } from './field';

const directory = createDirectory(options => field.update(options));
const field = mountTokenField(host(), directory.initial);
window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  directory.destroy();
  field.destroy();
});
