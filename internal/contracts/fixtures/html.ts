import { mountButton } from 'kit95/button/dom';
import { mountNumberInput } from 'kit95/number-input/dom';
import { mountSelectNative } from 'kit95/select/dom';
import { mountTabs } from 'kit95/tabs/dom';
import { mountTextInput } from 'kit95/text-input/dom';
import { mountWindow } from 'kit95/window/dom';

import { caption, copies, host, paper, submit, tabs, title } from './settings';

export function mount(form: HTMLFormElement) {
  function change(value: string) {
    printer.update(tabs(value, change));
    save.update(submit(value));
  }

  const frame = mountWindow(host(form), caption);
  const printer = mountTabs(host(form), tabs('general', change));
  const text = mountTextInput(host(form), { ...title, ariaLabel: 'Title' });
  const count = mountNumberInput(host(form), {
    ...copies,
    ariaLabel: 'Copies'
  });
  const size = mountSelectNative(host(form), { ...paper, ariaLabel: 'Paper' });
  const save = mountButton(host(form), submit('general'));
  return () => {
    for (const control of [frame, printer, text, count, size, save])
      control.destroy();
  };
}
