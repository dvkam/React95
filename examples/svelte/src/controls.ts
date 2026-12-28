import { mount } from 'svelte';

import 'kit95/themes/original.css';
import 'kit95/button-default.css';
import 'kit95/filter-bar.css';
import 'kit95/version-compare.css';
import 'kit95/presence-group.css';
import 'kit95/token-field.css';
import 'kit95/number-input.css';
import 'kit95/tabs.css';
import '../../shared/artwork.css';

import Artwork from './Artwork.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app');
mount(Artwork, { target });
