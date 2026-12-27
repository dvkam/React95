import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';
import { Button, Frame, Window, WindowContent, WindowHeader } from 'react95';

import { useDialogFocusTrap } from './focus';
import { PresenceGroup, type PresenceRefreshResult } from './PresenceGroup';
import {
  type AccessEntry,
  applyPermissionChange,
  DIRECTORY_PEOPLE,
  type EditablePermission,
  filterDirectory,
  INITIAL_ACCESS,
  INITIAL_DRAFT_RECIPIENTS,
  INITIAL_LAST_UPDATED,
  INITIAL_PRESENCE_PEOPLE,
  type InviteFailureMode,
  isLatestDirectoryResponse,
  type PersonRef,
  type PresenceConnection,
  type PresencePerson,
  removeAccessEntry,
  settleInviteBatch
} from './shareAccessModel';
import { TokenField } from './TokenField';

export type ShareAccessStudyProps = {
  onStatus?: (msg: string) => void;
  overlayActive?: boolean;
  /** Optional custom directory lookup for deterministic async race testing. */
  directoryLookup?: (query: string) => Promise<PersonRef[]>;
};

export function ShareAccessStudy({
  onStatus,
  overlayActive = false,
  directoryLookup
}: ShareAccessStudyProps) {
  const titleId = useId();
  const permissionSelectId = useId();
  const editPermSelectId = useId();

  // Presence state
  const [presencePeople, setPresencePeople] = useState<PresencePerson[]>(() => [
    ...INITIAL_PRESENCE_PEOPLE
  ]);
  const [connection, setConnection] = useState<PresenceConnection>('connected');
  const [lastUpdated, setLastUpdated] = useState(INITIAL_LAST_UPDATED);
  const [hasRefreshed, setHasRefreshed] = useState(true);

  // Add people / TokenField state
  const [draftRecipients, setDraftRecipients] = useState<PersonRef[]>(() => [
    ...INITIAL_DRAFT_RECIPIENTS
  ]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PersonRef[]>(() => [
    ...DIRECTORY_PEOPLE
  ]);
  const [directoryBusy, setDirectoryBusy] = useState(false);
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [newPermission, setNewPermission] =
    useState<EditablePermission>('Can view');
  const [inviteErrorsById, setInviteErrorsById] = useState<
    Record<string, string>
  >({});

  // Authoritative access state
  const [currentAccess, setCurrentAccess] = useState<AccessEntry[]>(() => [
    ...INITIAL_ACCESS
  ]);
  const [editingAccessId, setEditingAccessId] = useState<string | null>(null);
  const [editingPermission, setEditingPermission] =
    useState<EditablePermission>('Can edit');

  // Simulation / layout controls
  const [inviteFailureMode, setInviteFailureMode] =
    useState<InviteFailureMode>('none');
  const [simulateDirectoryError, setSimulateDirectoryError] = useState(false);
  const [simulateStaleRace, setSimulateStaleRace] = useState(false);
  const [narrowPreview, setNarrowPreview] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Status & announcements
  const [footerStatus, setFooterStatus] = useState(
    'Draft ready. Send invite applies only to pending people.'
  );
  const [studyAnnouncement, setStudyAnnouncement] = useState('');

  // Async query sequencing refs
  const latestRequestIdRef = useRef(0);
  const pendingTimersRef = useRef<number[]>([]);
  const modalWindowRef = useRef<HTMLDivElement | null>(null);
  const tokenInputRef = useRef<HTMLInputElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const editPermSelectRef = useRef<HTMLSelectElement | null>(null);
  const changeBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useDialogFocusTrap(modalOpen, modalOpen && !overlayActive, modalWindowRef, {
    initialFocusRef: tokenInputRef
  });

  useEffect(() => {
    if (!modalOpen || overlayActive) return;
    const onDocumentKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setModalOpen(false);
      }
    };
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => document.removeEventListener('keydown', onDocumentKeyDown);
  }, [modalOpen, overlayActive]);

  const clearPendingTimers = useCallback(() => {
    for (const timerId of pendingTimersRef.current) {
      window.clearTimeout(timerId);
    }
    pendingTimersRef.current = [];
  }, []);

  useEffect(() => clearPendingTimers, [clearPendingTimers]);

  const existingAccessIds = useMemo(
    () => new Set(currentAccess.map(entry => entry.person.id)),
    [currentAccess]
  );

  const runDirectoryLookup = useCallback(
    (nextQuery: string, forceFail = simulateDirectoryError) => {
      const requestId = ++latestRequestIdRef.current;

      if (forceFail) {
        setDirectoryBusy(false);
        setSuggestions([]);
        setDirectoryError(
          'Could not reach the directory server. Retry when ready.'
        );
        return;
      }

      setDirectoryError(null);

      if (directoryLookup) {
        setDirectoryBusy(true);
        void directoryLookup(nextQuery)
          .then(results => {
            if (
              !isLatestDirectoryResponse(requestId, latestRequestIdRef.current)
            ) {
              return;
            }
            setDirectoryBusy(false);
            setSuggestions(results);
          })
          .catch((err: unknown) => {
            if (
              !isLatestDirectoryResponse(requestId, latestRequestIdRef.current)
            ) {
              return;
            }
            setDirectoryBusy(false);
            setSuggestions([]);
            setDirectoryError(
              err instanceof Error ? err.message : 'Directory lookup failed.'
            );
          });
        return;
      }

      if (simulateStaleRace) {
        setDirectoryBusy(true);
        // Shorter queries resolve slower so typing "sa" then "sam" arrives out of order
        const delayMs = nextQuery.trim().length <= 2 ? 220 : 30;
        const results = filterDirectory(nextQuery);
        const timerId = window.setTimeout(() => {
          pendingTimersRef.current = pendingTimersRef.current.filter(
            id => id !== timerId
          );
          if (
            !isLatestDirectoryResponse(requestId, latestRequestIdRef.current)
          ) {
            onStatus?.(`Ignored stale directory response for "${nextQuery}".`);
            return;
          }
          setDirectoryBusy(false);
          setSuggestions(results);
        }, delayMs);
        pendingTimersRef.current.push(timerId);
        return;
      }

      setDirectoryBusy(false);
      setSuggestions(filterDirectory(nextQuery));
    },
    [directoryLookup, simulateDirectoryError, simulateStaleRace, onStatus]
  );

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    runDirectoryLookup(nextQuery);
  };

  const handleDraftChange = (nextDraft: PersonRef[]) => {
    setDraftRecipients(nextDraft);
    // Drop failure reasons for removed recipients
    const nextIds = new Set(nextDraft.map(p => p.id));
    setInviteErrorsById(prev => {
      const cleaned: Record<string, string> = {};
      for (const [id, msg] of Object.entries(prev)) {
        if (nextIds.has(id)) {
          cleaned[id] = msg;
        }
      }
      return cleaned;
    });
  };

  const handleSendInvite = () => {
    if (draftRecipients.length === 0) return;

    const result = settleInviteBatch({
      draft: draftRecipients,
      currentAccess,
      permission: newPermission,
      failureMode: inviteFailureMode
    });

    setCurrentAccess(result.nextAccess);
    setDraftRecipients(result.remainingDraft);
    setInviteErrorsById(result.errorsById);

    if (result.remainingDraft.length === 0) {
      requestAnimationFrame(() => {
        if (modalOpen && cancelBtnRef.current) {
          cancelBtnRef.current.focus();
          return;
        }
        tokenInputRef.current?.focus();
      });
    }

    // One-shot partial failure disarms after firing so the user's retry recovers cleanly
    if (inviteFailureMode === 'partial') {
      setInviteFailureMode('none');
    }

    if (result.succeededNames.length > 0 && result.failedNames.length > 0) {
      const msg = `${result.succeededNames.length} sent (${result.succeededNames.join(', ')}). ${result.failedNames.length} failed (${result.failedNames.join(', ')}).`;
      setFooterStatus(msg);
      setStudyAnnouncement(msg);
      onStatus?.(msg);
      return;
    }

    if (result.failedNames.length > 0) {
      const msg = `Invite failed for ${result.failedNames.join(', ')}. Retry or remove.`;
      setFooterStatus(msg);
      setStudyAnnouncement(msg);
      onStatus?.(msg);
      return;
    }

    if (result.succeededNames.length > 0) {
      const msg =
        result.succeededNames.length === 1
          ? `Invitation sent to ${result.succeededNames[0]} (${newPermission}).`
          : `${result.succeededNames.length} invitations sent (${newPermission}).`;
      setFooterStatus(msg);
      setStudyAnnouncement(msg);
      onStatus?.(msg);
      return;
    }

    if (result.skippedAlreadyGranted.length > 0) {
      const msg = `Already had access: ${result.skippedAlreadyGranted.join(', ')}. No duplicate invite sent.`;
      setFooterStatus(msg);
      setStudyAnnouncement(msg);
      onStatus?.(msg);
    }
  };

  const handleCancelDraft = () => {
    clearPendingTimers();
    setDraftRecipients([]);
    setInviteErrorsById({});
    setQuery('');
    runDirectoryLookup('');
    setFooterStatus('Pending invitations cleared.');
    setStudyAnnouncement('Pending invitations cleared.');
    if (modalOpen) {
      setModalOpen(false);
    } else {
      requestAnimationFrame(() => {
        tokenInputRef.current?.focus();
      });
    }
  };

  const duplicateAccessNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of currentAccess) {
      counts.set(entry.person.name, (counts.get(entry.person.name) ?? 0) + 1);
    }
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([name]) => name)
    );
  }, [currentAccess]);

  const formatAccessPersonLabel = (person: PersonRef) =>
    duplicateAccessNames.has(person.name)
      ? `${person.name} (${person.team}, ${person.email})`
      : person.name;

  const handleStartPermissionEdit = (entry: AccessEntry) => {
    if (entry.permission === 'Owner') return;
    setEditingAccessId(entry.person.id);
    setEditingPermission(entry.permission);
    requestAnimationFrame(() => {
      editPermSelectRef.current?.focus();
    });
  };

  const handleConfirmPermissionEdit = (person: PersonRef) => {
    setCurrentAccess(prev =>
      applyPermissionChange(prev, person.id, editingPermission)
    );
    setEditingAccessId(null);
    const msg = `Updated ${person.name} to ${editingPermission}.`;
    setFooterStatus(msg);
    setStudyAnnouncement(msg);
    onStatus?.(msg);
    requestAnimationFrame(() => {
      changeBtnRefs.current[person.id]?.focus();
    });
  };

  const handleRemoveAccess = (person: PersonRef) => {
    const editableEntries = currentAccess.filter(
      entry => entry.permission !== 'Owner'
    );
    const removedIdx = editableEntries.findIndex(
      entry => entry.person.id === person.id
    );
    const remainingEditable = editableEntries.filter(
      entry => entry.person.id !== person.id
    );
    const nextFocusEntry =
      remainingEditable[removedIdx] ??
      remainingEditable[Math.max(0, removedIdx - 1)];

    setCurrentAccess(prev => removeAccessEntry(prev, person.id));
    setEditingAccessId(null);
    const msg = `Removed access for ${person.name}.`;
    setFooterStatus(msg);
    setStudyAnnouncement(msg);
    onStatus?.(msg);
    requestAnimationFrame(() => {
      if (nextFocusEntry) {
        const nextBtn = changeBtnRefs.current[nextFocusEntry.person.id];
        if (nextBtn) {
          nextBtn.focus();
          return;
        }
      }
      tokenInputRef.current?.focus();
    });
  };

  const handleCancelPermissionEdit = (personId: string) => {
    setEditingAccessId(null);
    requestAnimationFrame(() => {
      changeBtnRefs.current[personId]?.focus();
    });
  };

  const handlePresenceRefresh = (): PresenceRefreshResult => {
    const nextStamp = '14:25';
    setConnection('connected');
    setLastUpdated(nextStamp);
    setHasRefreshed(true);
    onStatus?.('Refreshed live presence roster.');
    return {
      connection: 'connected',
      count: presencePeople.length,
      lastUpdated: nextStamp
    };
  };

  const handleReset = () => {
    clearPendingTimers();
    latestRequestIdRef.current += 1;
    setPresencePeople([...INITIAL_PRESENCE_PEOPLE]);
    setConnection('connected');
    setLastUpdated(INITIAL_LAST_UPDATED);
    setHasRefreshed(true);
    setDraftRecipients([...INITIAL_DRAFT_RECIPIENTS]);
    setQuery('');
    setSuggestions([...DIRECTORY_PEOPLE]);
    setDirectoryBusy(false);
    setDirectoryError(null);
    setNewPermission('Can view');
    setInviteErrorsById({});
    setCurrentAccess([...INITIAL_ACCESS]);
    setEditingAccessId(null);
    setInviteFailureMode('none');
    setSimulateDirectoryError(false);
    setSimulateStaleRace(false);
    setFooterStatus('Example reset to initial Share access state.');
    setStudyAnnouncement('Share access example reset.');
    onStatus?.('Share access study reset.');
  };

  const pendingCountText =
    draftRecipients.length === 1
      ? '1 invitation pending'
      : `${draftRecipients.length} invitations pending`;

  const renderShareWindow = (isModal: boolean) => (
    <Window
      ref={isModal ? modalWindowRef : undefined}
      role={isModal ? 'dialog' : undefined}
      aria-modal={isModal ? 'true' : undefined}
      aria-labelledby={isModal ? titleId : undefined}
      className={
        isModal ? 'pg-share-window pg-share-window-modal' : 'pg-share-window'
      }
    >
      <WindowHeader className='pg-share-header'>
        <span id={isModal ? titleId : undefined} className='pg-share-title'>
          Share access
        </span>
        {isModal && (
          <Button
            size='sm'
            square
            type='button'
            aria-label='Close share access'
            onClick={() => setModalOpen(false)}
          >
            <span aria-hidden='true'>×</span>
          </Button>
        )}
      </WindowHeader>

      <WindowContent className='pg-share-content'>
        <div className='pg-share-path'>Team / Artwork / poster.png</div>

        <PresenceGroup
          people={presencePeople}
          connection={connection}
          lastUpdated={lastUpdated}
          maxVisible={narrowPreview ? 1 : 2}
          hasRefreshed={hasRefreshed}
          onRefresh={handlePresenceRefresh}
        />

        <section
          className='pg-share-section'
          aria-labelledby={`${titleId}-add-heading`}
        >
          <h3 id={`${titleId}-add-heading`} className='pg-share-section-title'>
            Add people
          </h3>

          <TokenField
            value={draftRecipients}
            query={query}
            suggestions={suggestions}
            busy={directoryBusy}
            error={directoryError}
            onQueryChange={handleQueryChange}
            onChange={handleDraftChange}
            onRetry={() => {
              setSimulateDirectoryError(false);
              runDirectoryLookup(query, false);
            }}
            existingIds={existingAccessIds}
            errorById={inviteErrorsById}
            inputRef={tokenInputRef}
          />

          <div className='pg-share-perm-row'>
            <label
              htmlFor={`${permissionSelectId}-${isModal ? 'modal' : 'inline'}`}
              className='pg-share-perm-label'
            >
              Permission for new people
            </label>
            <select
              id={`${permissionSelectId}-${isModal ? 'modal' : 'inline'}`}
              className='pg-share-select'
              value={newPermission}
              onChange={e =>
                setNewPermission(e.target.value as EditablePermission)
              }
            >
              <option value='Can view'>Can view</option>
              <option value='Can edit'>Can edit</option>
            </select>
          </div>
        </section>

        <section
          className='pg-share-section'
          aria-labelledby={`${titleId}-access-heading`}
        >
          <h3
            id={`${titleId}-access-heading`}
            className='pg-share-section-title'
          >
            Current access
          </h3>

          <ul className='pg-share-access-list' aria-label='Current access'>
            {currentAccess.map(entry => {
              const isEditing = editingAccessId === entry.person.id;
              const personLabel = formatAccessPersonLabel(entry.person);
              return (
                <li key={entry.person.id} className='pg-share-access-item'>
                  <div className='pg-share-access-row'>
                    <div className='pg-share-access-person'>
                      <span className='pg-share-access-name'>
                        {entry.person.name}
                      </span>
                      <span className='pg-share-access-meta'>
                        {entry.person.email} · {entry.person.team}
                      </span>
                    </div>
                    <div className='pg-share-access-controls'>
                      <span className='pg-share-access-role'>
                        {entry.permission}
                      </span>
                      {entry.permission !== 'Owner' && !isEditing && (
                        <Button
                          ref={el => {
                            changeBtnRefs.current[entry.person.id] = el;
                          }}
                          size='sm'
                          type='button'
                          aria-label={`Change permission for ${personLabel}`}
                          onClick={() => handleStartPermissionEdit(entry)}
                        >
                          Change…
                        </Button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div
                      className='pg-share-confirm-box'
                      role='group'
                      aria-label={`Confirm permission change for ${personLabel}`}
                    >
                      <label
                        htmlFor={`${editPermSelectId}-${entry.person.id}`}
                        className='pg-share-confirm-label'
                      >
                        New permission for {personLabel}
                      </label>
                      <div className='pg-share-confirm-actions'>
                        <select
                          ref={editPermSelectRef}
                          id={`${editPermSelectId}-${entry.person.id}`}
                          className='pg-share-select'
                          value={editingPermission}
                          onChange={e =>
                            setEditingPermission(
                              e.target.value as EditablePermission
                            )
                          }
                        >
                          <option value='Can view'>Can view</option>
                          <option value='Can edit'>Can edit</option>
                        </select>
                        <Button
                          size='sm'
                          primary
                          type='button'
                          onClick={() =>
                            handleConfirmPermissionEdit(entry.person)
                          }
                        >
                          Confirm change
                        </Button>
                        <Button
                          size='sm'
                          type='button'
                          onClick={() => handleRemoveAccess(entry.person)}
                        >
                          Remove access
                        </Button>
                        <Button
                          size='sm'
                          type='button'
                          onClick={() =>
                            handleCancelPermissionEdit(entry.person.id)
                          }
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <div className='pg-share-footer'>
          <Frame variant='status' className='pg-share-footer-status pg-tabular'>
            <span>{pendingCountText}</span>
            <span className='pg-share-footer-detail'>{footerStatus}</span>
          </Frame>
          <div className='pg-share-footer-actions'>
            <Button
              ref={isModal ? cancelBtnRef : undefined}
              type='button'
              onClick={handleCancelDraft}
            >
              {isModal ? 'Cancel' : 'Clear draft'}
            </Button>
            <Button
              primary
              type='button'
              disabled={draftRecipients.length === 0}
              onClick={handleSendInvite}
            >
              Send invite
            </Button>
          </div>
        </div>
      </WindowContent>
    </Window>
  );

  return (
    <div className='pg-share-study'>
      <div
        className='pg-share-sim-bar'
        role='group'
        aria-label='Share access simulator'
      >
        <Button
          size='sm'
          type='button'
          active={inviteFailureMode === 'partial'}
          aria-pressed={inviteFailureMode === 'partial'}
          onClick={() =>
            setInviteFailureMode(prev =>
              prev === 'partial' ? 'none' : 'partial'
            )
          }
        >
          Simulate partial invite failure
        </Button>
        <Button
          size='sm'
          type='button'
          active={simulateDirectoryError}
          aria-pressed={simulateDirectoryError}
          onClick={() => {
            const next = !simulateDirectoryError;
            setSimulateDirectoryError(next);
            runDirectoryLookup(query, next);
          }}
        >
          Simulate directory failure
        </Button>
        <Button
          size='sm'
          type='button'
          active={simulateStaleRace}
          aria-pressed={simulateStaleRace}
          onClick={() => setSimulateStaleRace(prev => !prev)}
        >
          Simulate stale race
        </Button>
        <Button
          size='sm'
          type='button'
          active={connection === 'reconnecting'}
          aria-pressed={connection === 'reconnecting'}
          onClick={() =>
            setConnection(prev =>
              prev === 'connected' ? 'reconnecting' : 'connected'
            )
          }
        >
          {connection === 'reconnecting'
            ? 'Reconnect presence'
            : 'Simulate disconnect'}
        </Button>
        <Button
          size='sm'
          type='button'
          onClick={() => {
            setConnection('connected');
            setPresencePeople(prev => {
              const first = INITIAL_PRESENCE_PEOPLE[0];
              return prev.length > 1 && first
                ? [first]
                : [...INITIAL_PRESENCE_PEOPLE];
            });
          }}
        >
          {presencePeople.length > 1
            ? 'Shrink roster (5 → 1)'
            : 'Restore roster (5)'}
        </Button>
        <Button
          size='sm'
          type='button'
          onClick={() => {
            setConnection('connected');
            setHasRefreshed(false);
            setPresencePeople([]);
          }}
        >
          Empty roster
        </Button>
        <Button
          size='sm'
          type='button'
          active={narrowPreview}
          aria-pressed={narrowPreview}
          onClick={() => setNarrowPreview(prev => !prev)}
        >
          Narrow (320px)
        </Button>
        <Button size='sm' type='button' onClick={() => setModalOpen(true)}>
          Open as modal dialog
        </Button>
        <Button size='sm' type='button' onClick={handleReset}>
          Reset example
        </Button>
      </div>

      <div
        className={
          narrowPreview
            ? 'pg-share-container pg-share-container-narrow'
            : 'pg-share-container'
        }
      >
        {!modalOpen ? (
          renderShareWindow(false)
        ) : (
          <Frame variant='status' style={{ padding: '8px 10px', fontSize: 12 }}>
            Share access is open in a modal dialog.
          </Frame>
        )}
      </div>

      {modalOpen && (
        <div
          className='pg-share-backdrop'
          role='presentation'
          onMouseDown={e => {
            if (e.target === e.currentTarget) {
              setModalOpen(false);
            }
          }}
        >
          {renderShareWindow(true)}
        </div>
      )}

      <div
        className='pg-sr-only'
        role='status'
        aria-live='polite'
        aria-atomic='true'
      >
        {studyAnnouncement}
      </div>
    </div>
  );
}
