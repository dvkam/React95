import { matches } from './matches.ts';

const directory = [
  ['Sam Lee', 'sam.lee', 'Design'],
  ['Sam Lee', 's.lee', 'Legal'],
  ['Samantha Hill', 'samantha.hill', 'Sales'],
  ['Sarah Bay', 's.bay', 'Logistics'],
  ['Ada Perez', 'ada.perez', 'Design'],
  ['Adam Miller', 'adam.miller', 'Logistics'],
  ['Jo Lin', 'jo.lin', 'Sales'],
  ['Ann Davis', 'a.davis', 'Support'],
  ['Marta Novak', 'marta', 'Support'],
  ['Aaron Chan', 'aaron.chan', 'Design'],
  ['Chris Fox', 'chris.fox', 'Finance'],
  ['Alex Park', 'alex.park', 'Finance'],
  ['Sal Patel', 's.patel', 'Support'],
  ['Sofia Webb', 'sofia', 'Sales'],
  ['Sora Mori', 'sora.mori', 'Legal'],
  ['Ben Adams', 'ben.adams', 'Design']
].map(([name, account, team], index) => ({
  id: String(index + 1),
  name,
  email: account + '@example.org',
  team
}));

export function people(term) {
  const found = directory.filter(person => matches(person, term));
  return { people: found.slice(0, 5), complete: found.length <= 5 };
}

export function endpoint(path) {
  const url = new URL(path, 'http://localhost');
  const term = url.searchParams.get('q');
  if (url.pathname === '/people' && term) return JSON.stringify(people(term));
}

export function selected(ids) {
  return [...new Set(ids)]
    .map(id => directory.find(person => person.id === id))
    .filter(Boolean);
}
