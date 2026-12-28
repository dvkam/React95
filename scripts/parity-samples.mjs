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
export function tabs(copies) {
  return [
    { value: 'tray', label: ['Tray ', 1], panel: [copies, ' copies'] },
    {
      value: 'paper',
      label: 'Paper',
      panel: 'A4',
      panelTabIndex: 0,
      href: '#paper-settings',
      onClick(_value, event) {
        if (
          document.querySelector('[aria-label="Copies per sheet"]').value ===
          '0'
        )
          event.preventDefault();
      }
    }
  ];
}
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
    case 'Radio': {
      let cancel = true;
      return {
        ...props,
        defaultChecked: false,
        onClick(event) {
          if (cancel) event.preventDefault();
          cancel = false;
        },
        onChange: () => record('radio', 'change'),
        onInput: () => record('radio', 'input')
      };
    }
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
        caption: 'Documents',
        columnGroups: [{ span: 1 }, { span: 2 }],
        head: {
          rows: [
            {
              cells: [
                { key: 'name', label: 'Name', rowSpan: 2 },
                {
                  key: 'pages',
                  label: 'Pages',
                  scope: 'colgroup',
                  colSpan: 2,
                  sortable: false
                }
              ]
            },
            {
              cells: [
                { key: 'sent', label: 'Sent', sortable: false },
                { key: 'total', label: 'Total', sortable: false }
              ]
            }
          ]
        },
        bodies: [
          { rows: [{ cells: ['Letter.txt', 1, 2] }] },
          { rows: [{ cells: ['Notes.txt', 1, 1] }] }
        ],
        foot: { rows: [{ cells: [{ scope: 'row', children: 'All' }, 2, 3] }] },
        sort: { column: 'name', direction: 'asc' },
        onSort: sortFiles
      };
    case 'Tabs': {
      const field = document.createElement('input');
      field.size = 4;
      field.setAttribute('aria-label', 'Copies per sheet');
      return { ariaLabel: 'Settings', items: tabs(field) };
    }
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
