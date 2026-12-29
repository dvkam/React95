import type { Meta } from '@storybook/react-vite';
import { TokenField, type PersonRef } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/TokenField',
  component: TokenField
} satisfies Meta<typeof TokenField>;

const jo = {
  id: 'jo',
  name: 'Jo Lin',
  email: 'jo@example.org',
  team: 'Production'
};
const directory: PersonRef[] = [
  jo,
  {
    id: 'sl',
    name: 'Sam Lee',
    email: 'sam.lee@example.org',
    team: 'Design'
  },
  {
    id: 'sl2',
    name: 'Sam Lee',
    email: 'sam.lee.legal@example.org',
    team: 'Legal'
  },
  {
    id: 'om',
    name: 'عمر فاروق',
    email: 'omar@example.org',
    team: 'Security'
  }
];

function Directory({ unavailable = false }: { unavailable?: boolean }) {
  const [query, setQuery] = useState('');
  const [value, setValue] = useState([jo]);
  const [failed, setFailed] = useState(unavailable);
  const suggestions = directory.filter(person =>
    [person.name, person.email, person.team].some(text =>
      text.toLowerCase().includes(query.trim().toLowerCase())
    )
  );
  return (
    <TokenField
      value={value}
      query={query}
      suggestions={suggestions}
      error={failed ? 'Check your connection.' : null}
      onRetry={() => setFailed(false)}
      onChange={setValue}
      onQueryChange={setQuery}
    />
  );
}

export function AddPeople() {
  return <Directory />;
}

export function RetrySearch() {
  return <Directory unavailable />;
}

export function NarrowField() {
  return (
    <div dir='rtl' style={{ maxWidth: 320 }}>
      <Directory />
    </div>
  );
}
