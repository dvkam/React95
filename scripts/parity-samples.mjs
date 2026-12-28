const noop = () => {};
function record(name, value) {
  const { dataset } = document.querySelector('main');
  const events = JSON.parse(dataset[name] ?? '[]');
  events.push(value);
  dataset[name] = JSON.stringify(events);
}
export function sortFiles(sort) {
  record('sort', sort);
}
const image =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="100"/%3E';
export const tabs = [
  { value: 'general', label: 'General', panel: 'Settings' },
  { value: 'paper', label: 'Paper', panel: 'Print' }
];
export function options({ component, props = {}, children }) {
  switch (component) {
    case 'Button':
      return {
        ...props,
        children,
        onClick: () => {
          document.querySelector('main').dataset.pressed = 'true';
        }
      };
    case 'Anchor':
      return {
        ...props,
        children,
        href: '#instructions',
        onClick: event => {
          event.preventDefault();
          document.querySelector('main').dataset.destination =
            event.currentTarget.hash;
        }
      };
    case 'Radio':
      return { ...props, defaultChecked: false };
    case 'FileDropField':
      return {
        accept: ['.txt'],
        onPick({ accepted, rejected }) {
          record('files', {
            accepted: accepted.map(file => file.name),
            rejected: rejected.map(file => file.name)
          });
        }
      };
    case 'FilterBar':
      return { ...props, onRemove: noop, onClear: noop };
    case 'MenuList':
      return {
        ...props,
        items: [
          { id: 'open', label: 'Open' },
          { id: 'save', label: 'Save' }
        ]
      };
    case 'Select':
      return {
        ...props,
        role: 'combobox',
        options: [
          { label: 'March', value: '3' },
          { label: 'April', value: '4' }
        ]
      };
    case 'Table':
      return {
        ...props,
        columns: [{ key: 'name', label: 'Name' }],
        sort: { column: 'name', direction: 'asc' },
        onSort: sortFiles,
        rows: [{ name: 'Letter.txt' }]
      };
    case 'Tabs':
      return { ariaLabel: 'Settings', value: 'general', items: tabs };
    case 'TokenField':
      return { ...props, onQueryChange: noop, onChange: noop };
    case 'Tooltip':
      return { ...props, trigger: children };
    case 'TransferQueue':
      return {
        onAction(id, action) {
          record('transfer', { id, action });
        },
        items: [{ id: 'a', name: 'Letter.txt', attemptId: 1, phase: 'queued' }]
      };
    case 'VersionCompare':
      return {
        ...props,
        onRevealChange: noop,
        before: { ...props.before, src: image },
        after: { ...props.after, src: image }
      };
    default:
      return { ...props, children };
  }
}
export function sample(family) {
  const props = options(family);
  if ('aria-label' in props) props.ariaLabel = props['aria-label'];
  return props;
}
