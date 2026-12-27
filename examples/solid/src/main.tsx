import { render } from '@solidjs/web';

import 'kit95/themes/all.css';
import 'kit95/button.css';
import 'kit95/groupbox.css';
import 'kit95/number-input.css';
import 'kit95/tabs.css';

import { App } from './App';

import './style.css';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app mount element');
}

render(() => <App />, root);
