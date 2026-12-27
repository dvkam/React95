import { useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import {
  Checkbox,
  GroupBox,
  NumberInput,
  Provider,
  Tab,
  TabBody,
  Tabs,
  Window,
  WindowContent,
  WindowHeader
} from './controls.jsx';

function Store() {
  const [selected, select] = useState('shoes');
  useLayoutEffect(() => {
    requestAnimationFrame(() => performance.mark('store-ready'));
  }, []);

  return (
    <Window>
      <WindowHeader as='h1'>store.exe</WindowHeader>
      <WindowContent>
        <Tabs aria-label='Departments' value={selected} onChange={select}>
          <Tab id='shoes' value='shoes' aria-controls='order'>
            Shoes
          </Tab>
          <Tab id='accessories' value='accessories' aria-controls='extras'>
            Accessories
          </Tab>
          <Tab id='clothing' value='clothing' aria-controls='clothes'>
            Clothing
          </Tab>
        </Tabs>
        <TabBody
          id='order'
          role='tabpanel'
          aria-labelledby='shoes'
          hidden={selected !== 'shoes'}
        >
          <form onSubmit={event => event.preventDefault()}>
            <GroupBox label='Order'>
              <label htmlFor='amount'>Amount</label>
              <NumberInput
                id='amount'
                name='amount'
                min={0}
                defaultValue={0}
                width='100%'
              />
              <Checkbox
                name='shipping'
                value='fast'
                label='Fast shipping'
                defaultChecked
              />
            </GroupBox>
          </form>
        </TabBody>
        <TabBody
          id='extras'
          role='tabpanel'
          aria-labelledby='accessories'
          tabIndex={0}
          hidden={selected !== 'accessories'}
        >
          Belts and bags
        </TabBody>
        <TabBody
          id='clothes'
          role='tabpanel'
          aria-labelledby='clothing'
          tabIndex={0}
          hidden={selected !== 'clothing'}
        >
          Shirts and jackets
        </TabBody>
      </WindowContent>
    </Window>
  );
}

createRoot(document.querySelector('main')).render(
  <Provider>
    <Store />
  </Provider>
);
