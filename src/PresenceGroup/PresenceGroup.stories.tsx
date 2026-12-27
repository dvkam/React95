import type { Meta } from '@storybook/react-vite';
import { PresenceGroup, type PresencePerson } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/PresenceGroup',
  component: PresenceGroup
} satisfies Meta<typeof PresenceGroup>;

const people: PresencePerson[] = [
  { id: 'ada', name: 'Ada Perez', state: 'Editing' },
  { id: 'alan', name: 'Alan Park', state: 'Viewing' },
  { id: 'jo', name: 'Jo Lin', state: 'Commenting' },
  { id: 'sara', name: 'Sara Chen', state: 'Editing' }
];

export function WorkingHere() {
  const [roster, setRoster] = useState(people);
  return (
    <PresenceGroup
      people={roster}
      connection='connected'
      lastUpdated='14:22'
      hasRefreshed
      onRefresh={() => {
        const next = roster.length === 1 ? people : people.slice(0, 1);
        setRoster(next);
        return { connection: 'connected', count: next.length };
      }}
    />
  );
}

export function Reconnecting() {
  return (
    <PresenceGroup
      people={people}
      connection='reconnecting'
      lastUpdated='14:22'
    />
  );
}

export function NarrowRoster() {
  return (
    <div style={{ maxWidth: 320 }}>
      <PresenceGroup
        people={people}
        connection='connected'
        lastUpdated='14:22'
      />
    </div>
  );
}
