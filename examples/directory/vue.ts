import { TokenField, type TokenFieldOptions } from 'kit95/token-field/vue';
import { createApp, h, shallowRef, onUnmounted } from 'vue';

import { createDirectory } from './field';

createApp({
  setup() {
    const state = shallowRef<TokenFieldOptions>();
    const directory = createDirectory(next => {
      state.value = next;
    });
    onUnmounted(directory.destroy);
    return () => h(TokenField, { options: state.value ?? directory.initial });
  }
}).mount('app-root');
