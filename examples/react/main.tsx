import { NumberInput } from 'kit95/number-input';
import { Tab, TabBody, Tabs } from 'kit95/tabs';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import 'kit95/themes/original.css';
import 'kit95/number-input.css';
import 'kit95/tabs.css';

function Order() {
  const [selected, setSelected] = useState('order');
  const [quantity, setQuantity] = useState(4);
  const [receipt, setReceipt] = useState('No order yet');

  return (
    <>
      <Tabs value={selected} onChange={setSelected} aria-label='Order'>
        <Tab id='order' value='order' aria-controls='panel'>
          Order
        </Tab>
        <Tab id='receipt' value='receipt' aria-controls='panel'>
          Receipt
        </Tab>
      </Tabs>
      <TabBody
        id='panel'
        role='tabpanel'
        aria-labelledby={selected}
        tabIndex={0}
      >
        <form
          hidden={selected !== 'order'}
          onReset={() => setQuantity(4)}
          onSubmit={event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const rolls = data.get('quantity');
            const length = data.get('length');
            if (typeof rolls !== 'string' || typeof length !== 'string') return;
            setReceipt(`${rolls} rolls of ${length} m`);
            setSelected('receipt');
          }}
        >
          <label htmlFor='quantity'>Rolls per box (pairs, maximum 5)</label>
          <NumberInput
            id='quantity'
            name='quantity'
            value={quantity}
            onChange={setQuantity}
            min={0}
            step={2}
            max={5}
          />
          <label htmlFor='length'>Length per roll (m)</label>
          <NumberInput
            id='length'
            name='length'
            defaultValue={0}
            step={0.001}
          />
          <button type='reset'>Reset</button>
          <button type='submit'>Submit order</button>
        </form>
        {selected === 'receipt' && <output>{receipt}</output>}
      </TabBody>
    </>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Order />);
