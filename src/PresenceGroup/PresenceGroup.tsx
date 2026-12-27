import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties
} from 'react';

import { Button } from '../Button/Button';
import {
  getRoster,
  initials,
  observeRoster,
  PRESENCE_GROUP_CLASS_NAME,
  presenceGlyph,
  refreshPresence,
  type PresenceGroupOptions,
  type PresencePerson
} from './core';

export { PRESENCE_GROUP_CLASS_NAME } from './core';
export type {
  PresenceConnection,
  PresenceGroupOptions,
  PresencePerson,
  PresenceRefreshResult,
  PresenceState
} from './core';

export type PresenceGroupProps = PresenceGroupOptions & {
  className?: string;
  style?: CSSProperties;
};

function PresenceEntry({
  person,
  hidden
}: {
  person: PresencePerson;
  hidden: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const { imageUrl, name, state } = person;

  return (
    <li hidden={hidden}>
      <span className='kit95-presence-group__avatar' aria-hidden='true'>
        {imageUrl && failedUrl !== imageUrl ? (
          <img src={imageUrl} alt='' onError={() => setFailedUrl(imageUrl)} />
        ) : (
          initials(name)
        )}
      </span>
      <bdi>{name}</bdi>
      <span>
        <span aria-hidden='true'>{presenceGlyph[state] + ' '}</span>
        {state}
      </span>
    </li>
  );
}

export function PresenceGroup({
  className,
  style,
  ...options
}: PresenceGroupProps) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const focused = useRef<'disclosure' | 'refresh' | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [capacity, setCapacity] = useState(Infinity);
  const [announcement, setAnnouncement] = useState('');
  const view = getRoster(options, expanded, capacity);
  const { label, overflow, entries } = view;
  if (expanded && !overflow) setExpanded(false);

  useLayoutEffect(() => {
    if (root.current && !view.expanded)
      return observeRoster(root.current, setCapacity);
    return undefined;
  }, [
    options.people,
    options.maxVisible,
    options.connection,
    options.onRefresh,
    label,
    view.expanded
  ]);

  useLayoutEffect(() => {
    if (
      (focused.current === 'disclosure' && !overflow) ||
      (focused.current === 'refresh' && !options.onRefresh)
    ) {
      focused.current = null;
      root.current?.focus();
    }
  }, [overflow, options.onRefresh]);

  return (
    <div
      ref={root}
      tabIndex={-1}
      role='region'
      aria-label={label}
      className={[PRESENCE_GROUP_CLASS_NAME, className]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      <strong>{label}</strong>
      {view.reconnecting ? (
        <span>
          <b>Status unknown</b> · Last confirmed {options.lastUpdated}
        </span>
      ) : entries.length === 0 && !overflow ? (
        <span>{view.emptyMessage}</span>
      ) : (
        <ul
          id={listId}
          aria-label={`${label} roster`}
          data-expanded={view.expanded ? '' : undefined}
          data-limited={options.people.length > entries.length ? '' : undefined}
        >
          {entries.map((person, index) => (
            <PresenceEntry
              key={person.id}
              person={person}
              hidden={index >= view.visible}
            />
          ))}
        </ul>
      )}
      {overflow && (
        <Button
          size='sm'
          aria-expanded={view.expanded}
          aria-controls={listId}
          onFocus={() => {
            focused.current = 'disclosure';
          }}
          onBlur={() => {
            focused.current = null;
          }}
          onClick={() => setExpanded(!view.expanded)}
        >
          {view.disclosure}
        </Button>
      )}
      {options.onRefresh && (
        <Button
          data-refresh=''
          size='sm'
          aria-label='Refresh presence'
          onFocus={() => {
            focused.current = 'refresh';
          }}
          onBlur={() => {
            focused.current = null;
          }}
          onClick={() => setAnnouncement(refreshPresence(options))}
        >
          Refresh
        </Button>
      )}
      <span role='status' aria-atomic='true'>
        {announcement}
      </span>
    </div>
  );
}
