import { createButton } from 'kit95/button/solid';
import { createNumberInputRef } from 'kit95/number-input/solid';
import { createSelectNative } from 'kit95/select/solid';
import { createTabsRef } from 'kit95/tabs/solid';
import { createTextInput } from 'kit95/text-input/solid';
import { createWindow } from 'kit95/window/solid';
import { createRoot, createSignal } from 'solid-js';

import { caption, copies, host, paper, submit, tabs, title } from './settings';

export function mount(form: HTMLFormElement) {
  return createRoot(dispose => {
    const [value, set] = createSignal('general');
    createWindow(() => caption)(host(form));
    createTabsRef(() => tabs(value(), set))(host(form));
    createTextInput(() => ({ ...title, ariaLabel: 'Title' }))(host(form));
    createNumberInputRef(() => ({ ...copies, ariaLabel: 'Copies' }))(
      host(form)
    );
    createSelectNative(() => ({ ...paper, ariaLabel: 'Paper' }))(host(form));
    createButton(() => submit(value()))(host(form));
    return dispose;
  });
}
