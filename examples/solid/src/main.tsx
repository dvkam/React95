import { render } from '@solidjs/web';

import 'react95/themes/all.css';
import 'react95/button.css';
import 'react95/groupbox.css';
import 'react95/tabs.css';

import { App } from './App';

import './style.css';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app mount element');
}

render(() => <App />, root);
