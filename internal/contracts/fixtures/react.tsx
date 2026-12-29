import { Button } from 'kit95/button/react';
import { NumberInput } from 'kit95/number-input/react';
import { SelectNative } from 'kit95/select/react';
import { Tab, TabBody, Tabs } from 'kit95/tabs/react';
import { TextInput } from 'kit95/text-input/react';
import { Window, WindowHeader, WindowContent } from 'kit95/window/react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { caption, copies, items, paper, submit, title } from './settings';

function Settings({ kit }: { kit: string }) {
  const [value, set] = useState('general');
  return (
    <>
      <Window>
        <WindowHeader>{caption.header}</WindowHeader>
        <WindowContent>{caption.children}</WindowContent>
      </Window>
      <Tabs value={value} onChange={set} aria-label='Printer'>
        {items.map(item => (
          <Tab
            key={item.value}
            id={kit + item.value}
            value={item.value}
            disabled={item.disabled}
            aria-controls={kit + item.value + '-panel'}
          >
            {item.label}
          </Tab>
        ))}
      </Tabs>
      {items.map(item => (
        <TabBody
          key={item.value}
          id={kit + item.value + '-panel'}
          role='tabpanel'
          aria-labelledby={kit + item.value}
          hidden={value !== item.value}
        >
          {item.panel}
        </TabBody>
      ))}
      <TextInput {...title} aria-label='Title' />
      <NumberInput {...copies} aria-label='Copies' />
      <SelectNative {...paper} aria-label='Paper' />
      <Button {...submit(value)} />
    </>
  );
}

export function mount(form: HTMLFormElement) {
  const root = createRoot(form);
  root.render(<Settings kit={form.id + '-'} />);
  return () => root.unmount();
}
