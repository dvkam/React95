import { Button } from 'kit95/button/vue';
import { NumberInput } from 'kit95/number-input/vue';
import { SelectNative } from 'kit95/select/vue';
import { Tab, TabBody, Tabs } from 'kit95/tabs/vue';
import { TextInput } from 'kit95/text-input/vue';
import { Window } from 'kit95/window/vue';
import { createApp, h, ref } from 'vue';

import { caption, copies, items, paper, submit, title } from './settings';

export function mount(form: HTMLFormElement) {
  const value = ref('general');
  const app = createApp(() => [
    h(Window, { options: caption }),
    h(
      Tabs<string>,
      {
        modelValue: value.value,
        'onUpdate:modelValue': (next: string) => {
          value.value = next;
        },
        'aria-label': 'Printer'
      },
      () =>
        items.map(item =>
          h(
            Tab,
            {
              id: form.id + '-' + item.value,
              value: item.value,
              disabled: item.disabled,
              panelId: form.id + '-' + item.value + '-panel'
            },
            () => item.label
          )
        )
    ),
    ...items.map(item =>
      h(
        TabBody,
        {
          id: form.id + '-' + item.value + '-panel',
          tabId: form.id + '-' + item.value,
          selected: value.value === item.value
        },
        () => item.panel
      )
    ),
    h(TextInput, { options: { ...title, ariaLabel: 'Title' } }),
    h(NumberInput, { ...copies, ariaLabel: 'Copies' }),
    h(SelectNative, { options: { ...paper, ariaLabel: 'Paper' } }),
    h(Button, { options: submit(value.value) })
  ]);
  app.mount(form);
  return () => app.unmount();
}
