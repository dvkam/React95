import { act, fireEvent, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import {
  FilterBar,
  VersionCompare,
  TokenField,
  PresenceGroup
} from '../../react';

it('hydrates independent copies and preserves server controls and disclosure targets', async () => {
  const change = vi.fn();
  const image = { width: 200, height: 100, alt: 'Ticket' };
  const views = ['original', 'matrix'].map(theme => (
    <section key={theme} data-kit95-theme={theme}>
      <FilterBar
        totalCount={1}
        resultCount={1}
        filters={[]}
        onRemove={vi.fn()}
        onClear={vi.fn()}
        addFilterConfig={{
          fields: [{ value: 'name', label: 'Name' }],
          operators: [{ value: 'is', label: 'is' }],
          getValueOptions: () => [{ value: 'ticket', label: 'Ticket' }],
          onApply: vi.fn()
        }}
      />
      <VersionCompare
        before={{ ...image, label: 'Local', src: 'local.png' }}
        after={{ ...image, label: 'Shared', src: 'shared.png' }}
        description='The price changed.'
        reveal={30}
        onRevealChange={change}
      />
      <PresenceGroup
        people={[{ id: 'one', name: 'Jo Lin', state: 'Editing' }]}
        connection='connected'
        lastUpdated='12:30'
        maxVisible={1}
      />
      <TokenField
        query=''
        value={[]}
        suggestions={[]}
        onChange={vi.fn()}
        onQueryChange={vi.fn()}
      />
    </section>
  ));
  const container = document.createElement('div');
  document.body.append(container);
  try {
    container.innerHTML = renderToString(views);
    const ids = [...container.querySelectorAll('[id]')].map(node => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    const ranges = within(container).getAllByRole('slider');
    const inputs = within(container).getAllByRole('combobox', {
      name: 'Find a person'
    });
    const issues = vi.fn();
    const root = await act(() =>
      Promise.resolve(
        hydrateRoot(container, views, { onRecoverableError: issues })
      )
    );
    try {
      expect(issues).not.toHaveBeenCalled();
      expect(ranges).toHaveLength(2);
      expect(inputs).toHaveLength(2);
      for (const input of inputs) expect(input).toBeInTheDocument();
      for (const range of ranges) expect(range).toBeInTheDocument();
      const groups = container.querySelectorAll('section');
      const [first, second] = groups;
      if (!first || !second) throw new Error('Missing panels');
      for (const panel of [first, second]) {
        for (const node of panel.querySelectorAll('[aria-controls]')) {
          const id = node.getAttribute('aria-controls') ?? '';
          expect(panel.contains(document.getElementById(id))).toBe(true);
        }
      }
      fireEvent.click(
        within(second).getByRole('button', { name: 'Add filter…' })
      );
      expect(within(second).getByLabelText('Field')).toHaveFocus();
      expect(within(first).queryByLabelText('Field')).toBeNull();
      fireEvent.click(
        within(first).getByRole('button', { name: 'Equal split' })
      );
      expect(change).toHaveBeenCalledExactlyOnceWith(50);
    } finally {
      act(() => root.unmount());
    }
  } finally {
    container.remove();
  }
});
