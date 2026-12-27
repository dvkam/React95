import 'kit95/themes/all.css';
import 'kit95/anchor.css';
import 'kit95/button.css';
import 'kit95/checkbox.css';
import 'kit95/groupbox.css';
import 'kit95/number-input.css';
import 'kit95/tabs.css';
import './style.css';
import { mount } from 'svelte';

import App from './App.svelte';

const target = document.getElementById('app');
if (!target) {
  throw new Error('Missing #app mount target');
}

mount(App, { target });
