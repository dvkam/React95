import { people, selected } from './people.mjs';

function text(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');
}

export function renderSearch({ renderButton, renderTextInput }, parameters) {
  const button = (children, name, value) =>
    renderButton({ type: 'submit', name, value, children });
  const form = '<form method="get" action="/">';
  const review = parameters.get('review') === '1';
  const removed = review ? null : parameters.get('remove');
  const added = review ? null : parameters.get('add');
  const reviewers = selected([...parameters.getAll('id'), added]).filter(
    person => person.id !== removed
  );
  const ids = reviewers
    .map(
      person =>
        '<input type="hidden" name="id" value="' + text(person.id) + '">'
    )
    .join('');
  const label = person => [person.name, person.team, person.email].join(', ');
  if (review) {
    const rows = reviewers.map(
      person => '<li>' + text(label(person)) + '</li>'
    );
    return (
      '<h2>Review selection</h2>' +
      (rows.length
        ? '<ol>' + rows.join('') + '</ol>'
        : '<p>No reviewers selected.</p>') +
      form +
      ids +
      button('Edit selection') +
      '</form>'
    );
  }

  const query = added || removed ? '' : (parameters.get('q') ?? '');
  const term = query.trim().toLowerCase();
  const search = renderTextInput({
    id: 'query',
    name: 'q',
    autoComplete: 'off',
    defaultValue: query,
    fullWidth: true
  });
  const row = (person, action) =>
    '<p>' +
    button([action, ' ', label(person)], action.toLowerCase(), person.id) +
    '</p>';
  const list = reviewers.map(person => row(person, 'Remove')).join('');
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
    '<form method="get" action="/" role="search">' +
    '<label for="query">Find a person</label>' +
    search +
    button('Search') +
    ids +
    list +
    results +
    '</form>' +
    form +
    ids +
    button('Review selection', 'review', '1') +
    '</form>'
  );
}
