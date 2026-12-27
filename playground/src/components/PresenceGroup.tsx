import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from 'react95';

import {
  getInitials,
  getPresenceGlyph,
  type PresenceConnection,
  type PresencePerson
} from './shareAccessModel';

export type PresenceRefreshResult = {
  connection: PresenceConnection;
  count: number;
  lastUpdated?: string;
};

export type PresenceGroupProps = {
  people: readonly PresencePerson[];
  connection: PresenceConnection;
  lastUpdated: string;
  maxVisible: number;
  hasRefreshed?: boolean;
  onRefresh?: () => PresenceRefreshResult | void;
  label?: string;
};

function PresenceEntry({ person }: { person: PresencePerson }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(person.imageUrl) && !imageFailed;

  return (
    <li className='pg-presence-item'>
      <span className='pg-presence-avatar' aria-hidden='true'>
        {showImage ? (
          <img
            src={person.imageUrl}
            alt=''
            className='pg-presence-img'
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className='pg-presence-initials'>
            {getInitials(person.name)}
          </span>
        )}
      </span>
      <span className='pg-presence-text'>
        <span className='pg-presence-name'>{person.name}</span>
        <span className='pg-presence-sep' aria-hidden='true'>
          ·
        </span>
        <span className='pg-presence-state'>
          <span className='pg-presence-glyph' aria-hidden='true'>
            {getPresenceGlyph(person.state)}
          </span>{' '}
          {person.state}
        </span>
      </span>
    </li>
  );
}

export function PresenceGroup({
  people,
  connection,
  lastUpdated,
  maxVisible,
  hasRefreshed = true,
  onRefresh,
  label = 'Working here'
}: PresenceGroupProps) {
  const baseId = useId();
  const listId = `${baseId}-list`;
  const rosterRef = useRef<HTMLDivElement | null>(null);
  const disclosureBtnRef = useRef<HTMLButtonElement | null>(null);
  const disclosureFocusedRef = useRef(false);
  const prevHasOverflowRef = useRef(false);

  const [expanded, setExpanded] = useState(false);
  const [refreshAnnouncement, setRefreshAnnouncement] = useState('');

  const safeMax = Math.max(0, maxVisible);
  const hasOverflow =
    connection === 'connected' && people.length > safeMax && people.length > 0;
  const visiblePeople =
    connection !== 'connected'
      ? []
      : expanded || !hasOverflow
        ? people
        : people.slice(0, safeMax);
  const overflowCount = Math.max(0, people.length - safeMax);

  useLayoutEffect(() => {
    const hadOverflow = prevHasOverflowRef.current;
    prevHasOverflowRef.current = hasOverflow;

    if (hadOverflow && !hasOverflow) {
      setExpanded(false);
      if (disclosureFocusedRef.current) {
        disclosureFocusedRef.current = false;
        rosterRef.current?.focus();
      }
    }
  }, [hasOverflow]);

  const handleRefresh = () => {
    const updated = onRefresh?.();
    const nextConnection = updated?.connection ?? connection;
    const nextCount = updated?.count ?? people.length;
    const nextLastUpdated = updated?.lastUpdated ?? lastUpdated;

    if (nextConnection === 'reconnecting') {
      setRefreshAnnouncement(
        `Status unknown. Last confirmed at ${nextLastUpdated}.`
      );
      return;
    }
    if (nextCount === 0) {
      setRefreshAnnouncement('Presence refreshed. Only you are here.');
      return;
    }
    const total =
      nextCount === 1 ? '1 person here' : `${nextCount} people here`;
    setRefreshAnnouncement(`Presence refreshed. ${total}.`);
  };

  const collapsedLabel =
    safeMax === 0
      ? people.length === 1
        ? '1 person here'
        : `${people.length} people here`
      : `${overflowCount} more`;

  return (
    <div
      ref={rosterRef}
      tabIndex={-1}
      role='region'
      aria-label={label}
      className='pg-presence-group'
    >
      <div className='pg-presence-header'>
        <span className='pg-presence-label'>{label}</span>

        {connection === 'reconnecting' ? (
          <div className='pg-presence-reconnecting'>
            <span className='pg-presence-unknown-glyph' aria-hidden='true'>
              ?
            </span>
            <span>
              <strong>Status unknown</strong> · Last confirmed {lastUpdated}
            </span>
          </div>
        ) : people.length === 0 ? (
          <span className='pg-presence-empty'>
            {hasRefreshed ? 'Only you are here' : 'Checking who is here…'}
          </span>
        ) : (
          <ul
            id={listId}
            className={
              expanded
                ? 'pg-presence-list pg-presence-list-expanded'
                : 'pg-presence-list'
            }
            aria-label={`${label} roster`}
          >
            {visiblePeople.map(person => (
              <PresenceEntry key={person.id} person={person} />
            ))}
          </ul>
        )}

        <div className='pg-presence-actions'>
          {hasOverflow && (
            <Button
              ref={disclosureBtnRef}
              size='sm'
              type='button'
              aria-expanded={expanded}
              aria-controls={listId}
              className='pg-presence-disclosure'
              onFocus={() => {
                disclosureFocusedRef.current = true;
              }}
              onBlur={e => {
                if (e.relatedTarget !== null) {
                  disclosureFocusedRef.current = false;
                }
              }}
              onClick={() => setExpanded(prev => !prev)}
            >
              {expanded ? 'Show fewer' : collapsedLabel}
            </Button>
          )}
          {onRefresh && (
            <Button
              size='sm'
              type='button'
              aria-label='Refresh presence'
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          )}
        </div>
      </div>

      <div
        className='pg-sr-only'
        role='status'
        aria-live='polite'
        aria-atomic='true'
      >
        {refreshAnnouncement}
      </div>
    </div>
  );
}
