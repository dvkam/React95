export const PRESENCE_GROUP_CLASS_NAME = 'kit95-presence-group';

export type PresenceState = 'Editing' | 'Viewing' | 'Commenting';

export type PresencePerson = {
  id: string;
  name: string;
  state: PresenceState;
  imageUrl?: string;
};

export type PresenceConnection = 'connected' | 'reconnecting';

export type PresenceRefreshResult = {
  connection: PresenceConnection;
  count: number;
  lastUpdated?: string;
};

export type PresenceGroupOptions = {
  people: readonly PresencePerson[];
  connection: PresenceConnection;
  lastUpdated: string;
  maxVisible?: number;
  hasRefreshed?: boolean;
  onRefresh?: () => PresenceRefreshResult | void;
  label?: string;
};

export const presenceGlyph = { Editing: '●', Viewing: '○', Commenting: '◆' };

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const first = Array.from(words[0] ?? '');
  const last = Array.from(words.at(-1) ?? '');
  return (
    (words.length === 1
      ? first.slice(0, 2).join('')
      : [first[0], last[0]].join('')
    ).toUpperCase() || '?'
  );
}

function countLabel(count: number) {
  return count === 1 ? '1 person here' : `${count} people here`;
}

export function refreshPresence(options: PresenceGroupOptions) {
  const result = options.onRefresh?.();
  const connection = result?.connection ?? options.connection;
  if (connection === 'reconnecting') {
    return `Status unknown. Last confirmed at ${result?.lastUpdated ?? options.lastUpdated}.`;
  }
  const count = result?.count ?? options.people.length;
  if (count === 0 && !result && !options.hasRefreshed)
    return 'Checking who is here…';
  return `Presence refreshed. ${count ? countLabel(count) : 'Only you are here'}.`;
}

export function getRoster(
  options: PresenceGroupOptions,
  expanded: boolean,
  capacity: number
) {
  const { people, maxVisible = 2, label = 'Working here' } = options;
  const reconnecting = options.connection === 'reconnecting';
  const limit = Math.max(0, Math.floor(maxVisible)) || 0;
  const visible = Math.min(capacity, limit);
  const overflow = !reconnecting && people.length > visible;
  const showAll = expanded && overflow;

  return {
    label,
    reconnecting,
    emptyMessage: options.hasRefreshed
      ? 'Only you are here'
      : 'Checking who is here…',
    entries: reconnecting ? [] : showAll ? people : people.slice(0, limit),
    visible: showAll ? people.length : visible,
    expanded: showAll,
    overflow,
    disclosure: showAll
      ? 'Show fewer'
      : visible === 0
        ? countLabel(people.length)
        : `${people.length - visible} more`
  };
}

// Read the natural widths of the collapsed entries, including the ones hidden
// after a resize. The temporary layout stays inside the same theme and font.
export function observeRoster(
  root: HTMLElement,
  onCapacity: (capacity: number) => void
) {
  const list = root.querySelector('ul');
  const label = root.querySelector('strong');
  if (!list || !label || !list.childElementCount) return;

  const measure = () => {
    if (!root.clientWidth || list.dataset['expanded'] !== undefined) return;
    const style = root.ownerDocument.defaultView?.getComputedStyle(root);
    if (!style || !Number.isFinite(parseFloat(style.columnGap))) return;
    const gap = parseFloat(style.columnGap);
    const usable =
      root.clientWidth -
      parseFloat(style.paddingInlineStart) -
      parseFloat(style.paddingInlineEnd);
    root.setAttribute('data-measuring', '');
    let remaining = usable - label.offsetWidth - gap;
    const refresh = root.querySelector<HTMLElement>('[data-refresh]');
    if (refresh && !refresh.hidden) remaining -= refresh.offsetWidth + gap;
    const widths = Array.from(
      list.children,
      item => item.getBoundingClientRect().width
    );
    root.removeAttribute('data-measuring');
    const allFit =
      widths.reduce((total, width) => total + width + gap, -gap) <= remaining;
    if (allFit && !list.hasAttribute('data-limited')) {
      onCapacity(Infinity);
      return;
    }
    remaining -= 6 * parseFloat(style.fontSize);
    let count = 0;
    for (const width of widths) {
      remaining -= width + gap;
      if (remaining < 0) break;
      count++;
    }
    onCapacity(count);
  };

  measure();
  if (typeof ResizeObserver === 'undefined') return;
  // Changing the number of people can resize the observed region again.
  // Keep the first measurement synchronous, then batch resize work by frame.
  let pending = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(measure);
  });
  observer.observe(root);
  observer.observe(label);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(pending);
  };
}
