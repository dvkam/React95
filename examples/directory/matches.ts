import type { PersonRef } from 'kit95/token-field/dom';

export function matches(person: PersonRef, term: string) {
  return (
    person.name.toLowerCase().includes(term) ||
    person.email.toLowerCase().includes(term)
  );
}
