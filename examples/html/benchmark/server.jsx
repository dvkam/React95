import { renderToStaticMarkup } from 'react-dom/server';

import { Store } from './store.jsx';

export function render() {
  return renderToStaticMarkup(<Store />);
}
