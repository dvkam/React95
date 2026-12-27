import { createRoot } from 'react-dom/client';

import { Provider } from './controls.jsx';
import { Store } from './store.jsx';

createRoot(document.querySelector('main')).render(
  <Provider>
    <Store />
  </Provider>
);
