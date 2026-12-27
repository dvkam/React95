import { render } from '@solidjs/web';

import { Store } from './Store.jsx';

export function mountStore() {
  render(Store, document.querySelector('main'));
}
