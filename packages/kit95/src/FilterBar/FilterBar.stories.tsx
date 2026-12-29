import type { Meta } from '@storybook/react-vite';
import { FilterBar, type FilterBarItem } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/FilterBar',
  component: FilterBar
} satisfies Meta<typeof FilterBar>;

const owner = { id: 'owner', label: 'Owner · Me' };
const state = { id: 'state', label: 'State · Conflict' };

function FilterExample({
  initial,
  busy = false
}: {
  initial: FilterBarItem[];
  busy?: boolean;
}) {
  const [filters, setFilters] = useState(initial);
  return (
    <FilterBar
      filters={filters}
      busy={busy}
      totalCount={18}
      resultCount={filters.length === 0 ? 18 : filters.length === 1 ? 2 : 0}
      onRemove={id => setFilters(rows => rows.filter(item => item.id !== id))}
      onClear={() => setFilters([])}
      addFilterConfig={{
        fields: [
          { value: 'owner', label: 'Owner' },
          { value: 'state', label: 'State' }
        ],
        operators: [{ value: 'is', label: 'is' }],
        getValueOptions: field =>
          field === 'owner'
            ? [{ value: 'me', label: 'Me' }]
            : [{ value: 'conflict', label: 'Conflict' }],
        onApply: ({ field }) =>
          setFilters(rows => [
            ...rows.filter(item => item.id !== field),
            field === 'owner' ? owner : state
          ])
      }}
    />
  );
}

export const CurrentFolder = () => <FilterExample initial={[state]} />;
export const Empty = () => <FilterExample initial={[]} />;
export const NoMatches = () => <FilterExample initial={[owner, state]} />;
export const Updating = () => <FilterExample initial={[owner]} busy />;
export const LongCriteria = () => (
  <div style={{ maxWidth: 320 }} dir='rtl'>
    <FilterExample
      initial={[
        { id: 'owner', label: 'المالك · Geschäftsbereichsverantwortliche' }
      ]}
    />
  </div>
);
