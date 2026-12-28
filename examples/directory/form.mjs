import { people, selected } from './people.mjs';

export function renderSearch({ renderButton, renderTextInput }, parameters) {
  const removed = parameters.get('remove');
  const added = parameters.get('add');
  const reviewers = selected([...parameters.getAll('id'), added]).filter(
    person => person.id !== removed
  );
  const query = added || removed ? '' : (parameters.get('q') ?? '');
  const term = query.trim().toLowerCase();
  const search = renderTextInput({
    id: 'query',
    name: 'q',
    autoComplete: 'off',
    defaultValue: query,
    fullWidth: true
  });
  const button = (children, name, value) =>
    renderButton({ type: 'submit', name, value, children });
  const row = (person, action) =>
    '<p>' +
    button(
      [action, ' ', person.name, ', ', person.team, ', ', person.email],
      action.toLowerCase(),
      person.id
    ) +
    '</p>';
  const list = reviewers
    .map(
      person =>
        '<input type="hidden" name="id" value="' +
        person.id +
        '">' +
        row(person, 'Remove')
    )
    .join('');
  let results = '';
  if (term) {
    const { people: page, complete } = people(term);
    const matches = page.filter(person => !reviewers.includes(person));
    results = matches.map(person => row(person, 'Add')).join('');
    if (!complete)
      results +=
        '<p>Enter more of the name or email to narrow these results.</p>';
    else if (!matches.length) results = '<p>No other matches.</p>';
  }
  return (
    '<form method="get" action="/"><label for="query">Find a person</label>' +
    search +
    button('Search') +
    list +
    results +
    '</form>'
  );
}
