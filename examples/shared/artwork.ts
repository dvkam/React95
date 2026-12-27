const files = [
  { name: 'ticket.svg', owner: 'Me' },
  { name: 'map.svg', owner: 'Ada' },
  { name: 'logo.svg', owner: 'Me' }
];

function matchingFiles(owner: string) {
  return files.filter(file => !owner || file.owner === owner);
}

export function fileNames(owner: string) {
  return matchingFiles(owner)
    .map(file => file.name)
    .join(', ');
}

export function fileFilters(owner: string, setOwner: (value: string) => void) {
  const clear = () => setOwner('');
  return {
    filters: owner ? [{ id: 'owner', label: `Owner, ${owner}` }] : [],
    onRemove: clear,
    onClear: clear,
    resultCount: matchingFiles(owner).length,
    totalCount: files.length,
    addFilterConfig: {
      fields: [{ value: 'owner', label: 'Owner' }],
      operators: [{ value: 'is', label: 'is' }],
      getValueOptions: () => [
        { value: 'Me', label: 'Me' },
        { value: 'Ada', label: 'Ada' }
      ],
      onApply: ({ value }: { value: string }) => setOwner(value)
    }
  };
}

function ticket(label: string, price: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="144">
    <rect width="480" height="144" fill="#ffffdf"/>
    <path d="M22 22H458V122H22Z M300 22V122" fill="none" stroke="#060084" stroke-width="2" stroke-dasharray="6 3"/>
    <g fill="#060084" font-family="sans-serif" font-weight="bold" font-size="32">
      <text x="42" y="84">Summer fair</text>
      <text x="314" y="84">${price} EUR</text>
    </g>
  </svg>`;
  return {
    label,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    alt: `Summer fair ticket, ${price} EUR`,
    width: 480,
    height: 144
  };
}

export const revisions = {
  before: ticket('My copy', 10),
  after: ticket('Shared copy', 12),
  description: 'The shared copy raises the ticket price from 10 EUR to 12 EUR.'
};
