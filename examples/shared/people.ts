const directory = [
  { id: 's1', name: 'Sam Lee', email: 'sam.lee@example.org', team: 'Design' },
  { id: 's2', name: 'Sam Lee', email: 's.lee@example.org', team: 'Legal' },
  { id: 'j1', name: 'Jo Lin', email: 'jo.lin@example.org', team: 'Sales' }
];

export type Person = (typeof directory)[number];

export function search(query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return [];
  return directory.filter(
    ({ name, email }) =>
      name.toLowerCase().includes(term) || email.includes(term)
  );
}

const sessions = [
  { id: 'a1', name: 'Ada Perez', state: 'Editing' },
  { id: 'a2', name: 'Alan Park', state: 'Viewing' },
  { id: 'm1', name: 'Marta Novak', state: 'Commenting' }
] as const;

// A local refresh alternates between two snapshots. It never grants access.
export function roster(alone: boolean, setAlone: (next: boolean) => void) {
  const connection = 'connected' as const;
  return {
    connection,
    people: alone ? [] : sessions,
    lastUpdated: '14:30 UTC',
    maxVisible: 1,
    hasRefreshed: alone,
    onRefresh() {
      setAlone(!alone);
      return { connection, count: alone ? sessions.length : 0 };
    }
  };
}
