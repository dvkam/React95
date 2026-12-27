import 'react95/themes/all.css';
import 'react95/anchor.css';
import 'react95/button.css';
import 'react95/checkbox.css';
import 'react95/groupbox.css';
import 'react95/tabs.css';
import './style.css';

import { mount } from 'svelte';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) {
  throw new Error('Missing #app mount target');
}

mount(App, { target });
