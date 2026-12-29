import { attachButton } from 'kit95/button/svelte';
import { attachNumberInput } from 'kit95/number-input/svelte/attachment';
import { attachSelectNative } from 'kit95/select/svelte';
import { attachTabs } from 'kit95/tabs/svelte/attachment';
import { attachTextInput } from 'kit95/text-input/svelte';
import { attachWindow } from 'kit95/window/svelte';

import { caption, copies, host, paper, submit, tabs, title } from './settings';

export function mount(form: HTMLFormElement) {
  return $effect.root(() => {
    let value = $state('general');
    function change(next: string) {
      value = next;
    }
    attachWindow(() => caption)(host(form));
    attachTabs(() => tabs(value, change))(host(form));
    attachTextInput(() => ({ ...title, ariaLabel: 'Title' }))(host(form));
    attachNumberInput(() => ({ ...copies, ariaLabel: 'Copies' }))(host(form));
    attachSelectNative(() => ({ ...paper, ariaLabel: 'Paper' }))(host(form));
    attachButton(() => submit(value))(host(form));
  });
}
