import {
  createTokenField,
  type TokenFieldOptions
} from 'kit95/token-field/solid';
import { createSignal, onCleanup, createRoot } from 'solid-js';

import { createDirectory, host } from './field';

createRoot(dispose => {
  const [options, setOptions] = createSignal<TokenFieldOptions>();
  const directory = createDirectory(setOptions);
  onCleanup(directory.destroy);
  const connect = createTokenField(() => options() ?? directory.initial);
  connect(host());
  window.addEventListener('pagehide', event => {
    if (!event.persisted) dispose();
  });
});
