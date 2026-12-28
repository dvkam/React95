import type { TokenFieldOptions } from 'kit95/token-field/dom';

import { createLookup } from './lookup';

export function createDirectory(render: (options: TokenFieldOptions) => void) {
  let lookup: ReturnType<typeof createLookup> | undefined;
  function search(query: string) {
    lookup ??= createLookup(result => {
      options = { ...options, error: null, ...result };
      render(options);
    });
    lookup.search(query);
  }
  let options: TokenFieldOptions = {
    value: [],
    query: '',
    suggestions: [],
    onQueryChange(query) {
      options = { ...options, query };
      search(query);
    },
    onChange(value) {
      options = { ...options, value };
      render(options);
    },
    onRetry() {
      search(options.query);
    }
  };
  function destroy() {
    lookup?.destroy();
    lookup = undefined;
  }
  return { initial: options, destroy };
}

export function host() {
  const root = document.querySelector<HTMLElement>('app-root');
  if (!root) throw new Error('Missing app-root');
  return root;
}
