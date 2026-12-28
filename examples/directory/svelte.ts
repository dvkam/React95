import { mount } from 'svelte';

import { host } from './field';
import Invite from './Invite.svelte';

mount(Invite, { target: host() });
