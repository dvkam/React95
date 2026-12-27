import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';
import { Button, Frame, Window, WindowContent, WindowHeader } from 'react95';

import type { Theme } from '../themes';
import { FilterBar } from './FilterBar';
import {
  applyFilters,
  commitDraftDecisions,
  type ConflictFile,
  type ConflictResolutionChoice,
  createDefaultFilters,
  createFilterCriterion,
  createInitialConflictFiles,
  createStalePosterSharedRevision,
  describeDraftOutcome,
  type DraftDecision,
  FILTER_FIELD_LABELS,
  FILTER_VALUE_OPTIONS,
  type FilterCriterion,
  type FilterField,
  type FilterOperator,
  type RevisionInfo
} from './syncConflictsModel';
import { VersionCompare } from './VersionCompare';

export type SyncConflictsQueryResolver = (
  files: ConflictFile[],
  filters: FilterCriterion[],
  requestId: number
) => Promise<ConflictFile[]> | ConflictFile[];

export type SyncConflictsStudyProps = {
  theme: Theme;
  onStatus?: (msg: string) => void;
  queryResolver?: SyncConflictsQueryResolver;
  initialNarrow?: boolean;
};

const NARROW_BREAKPOINT_PX = 704; // 44rem at 16px root

export function SyncConflictsStudy({
  onStatus,
  queryResolver,
  initialNarrow = false
}: SyncConflictsStudyProps) {
  const baseId = useId();
  const [files, setFiles] = useState<ConflictFile[]>(() =>
    createInitialConflictFiles()
  );
  const [filters, setFilters] = useState<FilterCriterion[]>(() =>
    createDefaultFilters()
  );
  const [visibleFiles, setVisibleFiles] = useState<ConflictFile[]>(() =>
    applyFilters(createInitialConflictFiles(), createDefaultFilters())
  );
  const [queryBusy, setQueryBusy] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [selectedFileId, setSelectedFileId] = useState<string | null>('poster');
  const [drafts, setDrafts] = useState<Record<string, DraftDecision>>({});
  const [revealByFile, setRevealByFile] = useState<Record<string, number>>({
    poster: 50
  });
  const [previewFailedByFile, setPreviewFailedByFile] = useState<
    Record<string, boolean>
  >({});
  const [serverOverrides, setServerOverrides] = useState<
    Record<string, { shared: RevisionInfo; changeDescription: string }>
  >({});
  const [mode, setMode] = useState<'edit' | 'review'>('edit');
  const [commitBanner, setCommitBanner] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [windowOpen, setWindowOpen] = useState(true);
  const [forceNarrow, setForceNarrow] = useState(initialNarrow);
  const [measuredNarrow, setMeasuredNarrow] = useState(initialNarrow);
  const [narrowStep, setNarrowStep] = useState<'list' | 'detail'>('list');
  const [rtl, setRtl] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const reviewHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const reviewBtnRef = useRef<HTMLButtonElement | null>(null);
  const commitBannerRef = useRef<HTMLDivElement | null>(null);
  const fileBtnRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const pendingFocusRef = useRef<
    | { kind: 'reviewBtn' }
    | { kind: 'reviewHeading' }
    | { kind: 'detailHeading' }
    | { kind: 'commitBanner' }
    | { kind: 'fileBtn'; fileId: string | null }
    | null
  >(null);
  const requestSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const lastOpenedFileIdRef = useRef<string | null>('poster');

  const isNarrow = forceNarrow || measuredNarrow;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) {
        setMeasuredNarrow(width < NARROW_BREAKPOINT_PX);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const runFilterQuery = useCallback(
    (
      nextFiles: ConflictFile[],
      nextFilters: FilterCriterion[],
      announce: boolean
    ) => {
      const reqId = ++requestSeqRef.current;
      setQueryError(null);
      if (!queryResolver) {
        const result = applyFilters(nextFiles, nextFilters);
        setVisibleFiles(result);
        setQueryBusy(false);
        if (announce) {
          setLiveAnnouncement(
            `${result.length} of ${nextFiles.length} ${nextFiles.length === 1 ? 'file' : 'files'} shown.`
          );
        }
        return;
      }

      const handleQueryFailure = () => {
        if (!mountedRef.current) return;
        if (reqId !== requestSeqRef.current) return;
        const errMsg = 'Could not update filters. Showing previous results.';
        setQueryBusy(false);
        setQueryError(errMsg);
        setLiveAnnouncement(errMsg);
      };

      let maybePromise: Promise<ConflictFile[]> | ConflictFile[];
      try {
        maybePromise = queryResolver(nextFiles, nextFilters, reqId);
      } catch {
        handleQueryFailure();
        return;
      }

      if (
        maybePromise &&
        typeof (maybePromise as Promise<ConflictFile[]>).then === 'function'
      ) {
        setQueryBusy(true);
        void (maybePromise as Promise<ConflictFile[]>).then(
          result => {
            if (!mountedRef.current) return;
            // Ignore stale responses from earlier queries
            if (reqId !== requestSeqRef.current) return;
            setVisibleFiles(result);
            setQueryBusy(false);
            setQueryError(null);
            if (announce) {
              setLiveAnnouncement(
                `${result.length} of ${nextFiles.length} ${nextFiles.length === 1 ? 'file' : 'files'} shown.`
              );
            }
          },
          () => {
            handleQueryFailure();
          }
        );
      } else {
        const result = maybePromise as ConflictFile[];
        setVisibleFiles(result);
        setQueryBusy(false);
        setQueryError(null);
        if (announce) {
          setLiveAnnouncement(
            `${result.length} of ${nextFiles.length} ${nextFiles.length === 1 ? 'file' : 'files'} shown.`
          );
        }
      }
    },
    [queryResolver]
  );

  const latestById = useMemo(() => new Map(files.map(f => [f.id, f])), [files]);

  const effectiveVisibleFiles = useMemo(
    () => visibleFiles.map(vf => latestById.get(vf.id) ?? vf),
    [visibleFiles, latestById]
  );

  const selectedFile = useMemo(
    () =>
      effectiveVisibleFiles.find(f => f.id === selectedFileId) ??
      effectiveVisibleFiles[0] ??
      null,
    [effectiveVisibleFiles, selectedFileId]
  );

  const pendingFiles = useMemo(
    () => files.filter(f => f.state === 'needs_decision'),
    [files]
  );

  const activeDraftList = useMemo(
    () =>
      pendingFiles
        .map(file => {
          const draft = drafts[file.id];
          if (
            !draft ||
            draft.localRevisionId !== file.local.revisionId ||
            draft.sharedRevisionId !== file.shared.revisionId
          ) {
            return null;
          }
          return { file, draft };
        })
        .filter(
          (entry): entry is { file: ConflictFile; draft: DraftDecision } =>
            entry !== null
        ),
    [pendingFiles, drafts]
  );

  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;

    if (pending.kind === 'reviewBtn') {
      const btn = reviewBtnRef.current;
      if (btn) {
        pendingFocusRef.current = null;
        btn.focus();
      }
      return;
    }
    if (pending.kind === 'reviewHeading') {
      const heading = reviewHeadingRef.current;
      if (heading) {
        pendingFocusRef.current = null;
        heading.focus();
      }
      return;
    }
    if (pending.kind === 'detailHeading') {
      const heading = detailHeadingRef.current;
      if (heading) {
        pendingFocusRef.current = null;
        heading.focus();
      }
      return;
    }
    if (pending.kind === 'commitBanner') {
      const banner = commitBannerRef.current;
      if (banner) {
        pendingFocusRef.current = null;
        banner.focus();
      }
      return;
    }
    if (pending.kind === 'fileBtn') {
      const originBtn = pending.fileId
        ? fileBtnRefs.current.get(pending.fileId)
        : null;
      if (originBtn) {
        pendingFocusRef.current = null;
        originBtn.focus();
        return;
      }
      const fallbackId = effectiveVisibleFiles[0]?.id;
      const fallbackBtn = fallbackId
        ? fileBtnRefs.current.get(fallbackId)
        : null;
      if (fallbackBtn) {
        pendingFocusRef.current = null;
        fallbackBtn.focus();
      }
    }
  }, [mode, narrowStep, selectedFileId, commitBanner, effectiveVisibleFiles]);

  const handleRemoveFilter = (id: string) => {
    const nextFilters = filters.filter(f => f.id !== id);
    setFilters(nextFilters);
    runFilterQuery(files, nextFilters, true);
  };

  const handleClearFilters = () => {
    const nextFilters: FilterCriterion[] = [];
    setFilters(nextFilters);
    runFilterQuery(files, nextFilters, true);
  };

  const handleAddFilter = useCallback(
    (draft: { field: string; operator: string; value: string }) => {
      const criterion = createFilterCriterion(
        draft.field as FilterField,
        draft.operator as FilterOperator,
        draft.value
      );
      const nextFilters = filters.some(f => f.id === criterion.id)
        ? filters
        : [...filters, criterion];
      setFilters(nextFilters);
      runFilterQuery(files, nextFilters, true);
    },
    [files, filters, runFilterQuery]
  );

  const handleSelectFile = (fileId: string) => {
    setSelectedFileId(fileId);
    lastOpenedFileIdRef.current = fileId;
    if (isNarrow) {
      pendingFocusRef.current = { kind: 'detailHeading' };
      setNarrowStep('detail');
    }
  };

  const handleBackToConflicts = () => {
    pendingFocusRef.current = {
      kind: 'fileBtn',
      fileId: lastOpenedFileIdRef.current
    };
    setNarrowStep('list');
  };

  const handleChoiceChange = (
    file: ConflictFile,
    choice: ConflictResolutionChoice
  ) => {
    const latestFile = latestById.get(file.id) ?? file;
    if (latestFile.state !== 'needs_decision') return;
    setDrafts(prev => ({
      ...prev,
      [latestFile.id]: {
        fileId: latestFile.id,
        localRevisionId: latestFile.local.revisionId,
        sharedRevisionId: latestFile.shared.revisionId,
        choice
      }
    }));
  };

  const handleOpenReview = () => {
    pendingFocusRef.current = { kind: 'reviewHeading' };
    setMode('review');
  };

  const handleCancelReview = () => {
    pendingFocusRef.current = { kind: 'reviewBtn' };
    setMode('edit');
  };

  const handleCommitDecisions = () => {
    const result = commitDraftDecisions(files, drafts, serverOverrides);
    setFiles(result.nextFiles);
    setDrafts(result.nextDrafts);

    // Clear consumed server overrides for files that were updated to latest server revision
    if (result.staleIds.length > 0) {
      const nextVisibleWithCurrentFilters = applyFilters(
        result.nextFiles,
        filters
      );
      const allStaleVisible = result.staleIds.every(id =>
        nextVisibleWithCurrentFilters.some(f => f.id === id)
      );
      const effectiveFilters = allStaleVisible
        ? filters
        : createDefaultFilters();
      const seededVisible = allStaleVisible
        ? nextVisibleWithCurrentFilters
        : applyFilters(result.nextFiles, effectiveFilters);
      if (!allStaleVisible) {
        setFilters(effectiveFilters);
      }
      setVisibleFiles(seededVisible);
      runFilterQuery(result.nextFiles, effectiveFilters, false);

      setServerOverrides(prev => {
        const next = { ...prev };
        for (const id of result.staleIds) {
          delete next[id];
        }
        return next;
      });
      const firstStaleId = result.staleIds[0] ?? null;
      const staleNames = result.nextFiles
        .filter(f => result.staleIds.includes(f.id))
        .map(f => f.name)
        .join(', ');
      const committedNote =
        result.committedIds.length > 0
          ? `${result.committedIds.length} ${result.committedIds.length === 1 ? 'decision' : 'decisions'} applied. `
          : '';
      const bannerText = `${committedNote}${staleNames}: Shared copy changed since you opened it. Review the new revision and retry.`;
      pendingFocusRef.current = { kind: 'detailHeading' };
      setCommitBanner({ tone: 'warning', text: bannerText });
      setLiveAnnouncement(bannerText);
      onStatus?.(bannerText);
      setSelectedFileId(firstStaleId);
      setMode('edit');
      if (isNarrow) {
        setNarrowStep('detail');
      }
      return;
    }

    setVisibleFiles(applyFilters(result.nextFiles, filters));
    runFilterQuery(result.nextFiles, filters, false);

    const count = result.committedIds.length;
    const bannerText = `Applied ${count} ${count === 1 ? 'decision' : 'decisions'}.`;
    pendingFocusRef.current = { kind: 'commitBanner' };
    setCommitBanner({ tone: 'success', text: bannerText });
    setLiveAnnouncement(bannerText);
    onStatus?.(bannerText);
    setMode('edit');
    if (isNarrow) {
      setNarrowStep('list');
    }
  };

  const handleSimulateFailure = () => {
    const posterFile = files.find(f => f.id === 'poster');
    if (!posterFile || posterFile.state !== 'needs_decision') {
      const msg =
        'Reset example first to simulate a stale shared revision on poster.png.';
      setCommitBanner({ tone: 'warning', text: msg });
      setLiveAnnouncement(msg);
      return;
    }
    const staleUpdate = createStalePosterSharedRevision();
    setServerOverrides(prev => ({
      ...prev,
      poster: staleUpdate
    }));
    const msg =
      'Simulated remote change: shared poster.png updated to v8. Applying a draft made against v7 will trigger stale-revision recovery.';
    setCommitBanner({ tone: 'warning', text: msg });
    setLiveAnnouncement(msg);
    onStatus?.('Simulated stale shared revision for poster.png.');
  };

  const handleResetExample = () => {
    const freshFiles = createInitialConflictFiles();
    const freshFilters = createDefaultFilters();
    requestSeqRef.current += 1;
    setFiles(freshFiles);
    setFilters(freshFilters);
    setVisibleFiles(applyFilters(freshFiles, freshFilters));
    setQueryBusy(false);
    setQueryError(null);
    setSelectedFileId('poster');
    lastOpenedFileIdRef.current = 'poster';
    setDrafts({});
    setRevealByFile({ poster: 50 });
    setPreviewFailedByFile({});
    setServerOverrides({});
    setMode('edit');
    setCommitBanner(null);
    setWindowOpen(true);
    setNarrowStep('list');
    setLiveAnnouncement('Sync conflicts example reset.');
    onStatus?.('Sync conflicts example reset.');
  };

  const addFilterConfig = useMemo(
    () => ({
      fields: (Object.keys(FILTER_FIELD_LABELS) as FilterField[]).map(
        field => ({
          value: field,
          label: FILTER_FIELD_LABELS[field]
        })
      ),
      operators: [
        { value: 'is', label: 'is' },
        { value: 'is_not', label: 'is not' }
      ],
      getValueOptions: (field: string) =>
        FILTER_VALUE_OPTIONS[field as FilterField] ?? [],
      onApply: handleAddFilter
    }),
    [handleAddFilter]
  );

  const rawSelectedDraft = selectedFile ? drafts[selectedFile.id] : undefined;
  const selectedDraft =
    selectedFile &&
    rawSelectedDraft &&
    rawSelectedDraft.localRevisionId === selectedFile.local.revisionId &&
    rawSelectedDraft.sharedRevisionId === selectedFile.shared.revisionId
      ? rawSelectedDraft
      : undefined;
  const selectedReveal = selectedFile
    ? (revealByFile[selectedFile.id] ?? 50)
    : 50;
  const selectedPreviewFailed = selectedFile
    ? Boolean(previewFailedByFile[selectedFile.id])
    : false;

  const showListPane = !isNarrow || narrowStep === 'list';
  const showDetailPane = !isNarrow || narrowStep === 'detail';

  const applyButtonLabel = `Apply ${activeDraftList.length} ${activeDraftList.length === 1 ? 'decision' : 'decisions'}`;

  return (
    <div
      ref={containerRef}
      className='pg-sc-root'
      data-narrow={isNarrow ? 'true' : 'false'}
    >
      <div className='pg-sc-study-bar'>
        <Button type='button' size='sm' onClick={handleSimulateFailure}>
          Simulate failure
        </Button>
        <Button
          type='button'
          size='sm'
          onClick={() => {
            if (!selectedFile || selectedFile.kind !== 'image') return;
            setPreviewFailedByFile(prev => ({
              ...prev,
              [selectedFile.id]: !prev[selectedFile.id]
            }));
          }}
          disabled={!selectedFile || selectedFile.kind !== 'image'}
        >
          {selectedPreviewFailed ? 'Restore preview' : 'Fail preview'}
        </Button>
        <Button
          type='button'
          size='sm'
          aria-pressed={forceNarrow}
          onClick={() => setForceNarrow(v => !v)}
        >
          320px narrow
        </Button>
        <Button
          type='button'
          size='sm'
          aria-pressed={rtl}
          onClick={() => setRtl(v => !v)}
        >
          RTL
        </Button>
        <Button type='button' size='sm' onClick={handleResetExample}>
          Reset example
        </Button>
      </div>

      {!windowOpen ? (
        <Frame variant='status' className='pg-sc-closed-bar'>
          <span>
            Sync conflicts hidden. {activeDraftList.length} draft{' '}
            {activeDraftList.length === 1 ? 'decision' : 'decisions'} retained.
          </span>
          <Button type='button' size='sm' onClick={() => setWindowOpen(true)}>
            Reopen Sync conflicts
          </Button>
        </Frame>
      ) : (
        <div
          className='pg-sc-window-shell'
          style={forceNarrow ? { maxWidth: 320 } : undefined}
          dir={rtl ? 'rtl' : 'ltr'}
        >
          <Window className='pg-sc-window'>
            <WindowHeader className='pg-window-header'>
              <span className='pg-window-title'>Sync conflicts</span>
              <Button
                type='button'
                size='sm'
                aria-label='Close sync conflicts'
                onClick={() => setWindowOpen(false)}
              >
                ×
              </Button>
            </WindowHeader>

            <WindowContent className='pg-sc-content'>
              {commitBanner && (
                <Frame
                  ref={commitBannerRef}
                  tabIndex={-1}
                  variant='status'
                  className='pg-sc-banner'
                  data-tone={commitBanner.tone}
                  role={commitBanner.tone === 'warning' ? 'alert' : 'status'}
                >
                  <bdi dir='ltr'>{commitBanner.text}</bdi>
                </Frame>
              )}

              <FilterBar
                filters={filters}
                onRemove={handleRemoveFilter}
                onClear={handleClearFilters}
                resultCount={effectiveVisibleFiles.length}
                totalCount={files.length}
                busy={queryBusy}
                liveAnnouncement={liveAnnouncement}
                addFilterConfig={addFilterConfig}
              />

              {queryError && (
                <Frame
                  variant='status'
                  className='pg-sc-closed-bar'
                  role='alert'
                >
                  <bdi dir='ltr'>{queryError}</bdi>
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => runFilterQuery(files, filters, true)}
                  >
                    Retry filter
                  </Button>
                </Frame>
              )}

              {mode === 'review' ? (
                <section
                  className='pg-sc-review'
                  aria-labelledby={`${baseId}-review-heading`}
                >
                  <h3
                    id={`${baseId}-review-heading`}
                    ref={reviewHeadingRef}
                    tabIndex={-1}
                    className='pg-sc-detail-heading'
                  >
                    Review choices
                  </h3>
                  <p className='pg-sc-review-intro'>
                    <bdi dir='ltr'>
                      Confirm each file replacement or copy name before
                      applying. Revisions are rechecked when you apply.
                    </bdi>
                  </p>
                  <ul className='pg-sc-review-list'>
                    {activeDraftList.map(({ file, draft }) => (
                      <li key={file.id} className='pg-sc-review-item'>
                        <strong>{file.name}</strong>
                        <bdi dir='ltr'>
                          {describeDraftOutcome(file, draft.choice)}
                        </bdi>
                      </li>
                    ))}
                  </ul>
                  <div className='pg-sc-review-actions'>
                    <Button
                      type='button'
                      size='sm'
                      onClick={handleCancelReview}
                    >
                      Cancel
                    </Button>
                    <Button
                      type='button'
                      size='sm'
                      primary
                      disabled={activeDraftList.length === 0}
                      onClick={handleCommitDecisions}
                    >
                      {applyButtonLabel}
                    </Button>
                  </div>
                </section>
              ) : effectiveVisibleFiles.length === 0 ? (
                <Frame variant='field' className='pg-sc-empty'>
                  <p style={{ margin: '0 0 8px 0', fontWeight: 700 }}>
                    <bdi dir='ltr'>No files match the current filters.</bdi>
                  </p>
                  <p style={{ margin: '0 0 10px 0', fontSize: 12 }}>
                    <bdi dir='ltr'>
                      Adjust a filter above or clear all filters to see every
                      file.
                    </bdi>
                  </p>
                  {filters.length > 0 && (
                    <Button
                      type='button'
                      size='sm'
                      onClick={handleClearFilters}
                    >
                      Clear all filters
                    </Button>
                  )}
                </Frame>
              ) : (
                <div
                  className='pg-sc-panes'
                  aria-busy={queryBusy ? 'true' : undefined}
                >
                  <nav
                    className='pg-sc-list-pane'
                    aria-label='Conflicting files'
                    hidden={!showListPane}
                  >
                    <div className='pg-sc-pane-title'>Files</div>
                    <Frame variant='field' className='pg-sc-file-well'>
                      <ul className='pg-sc-file-list'>
                        {effectiveVisibleFiles.map(file => {
                          const isCurrent = selectedFile?.id === file.id;
                          const hasDraft = Boolean(drafts[file.id]);
                          const marker = isCurrent
                            ? '>'
                            : file.state === 'resolved'
                              ? '✓'
                              : hasDraft
                                ? '•'
                                : '';
                          return (
                            <li key={file.id}>
                              <button
                                ref={el => {
                                  if (el) {
                                    fileBtnRefs.current.set(file.id, el);
                                  } else {
                                    fileBtnRefs.current.delete(file.id);
                                  }
                                }}
                                type='button'
                                className='pg-sc-file-btn'
                                aria-current={isCurrent ? 'true' : undefined}
                                onClick={() => handleSelectFile(file.id)}
                              >
                                <span
                                  className='pg-sc-file-marker'
                                  aria-hidden='true'
                                >
                                  {marker}
                                </span>
                                <span className='pg-sc-file-name'>
                                  {file.name}
                                </span>
                                <span className='pg-sc-file-tag'>
                                  {file.state === 'resolved'
                                    ? 'Resolved'
                                    : file.staleNotice
                                      ? 'Changed'
                                      : hasDraft
                                        ? 'Draft'
                                        : 'Pending'}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </Frame>
                  </nav>

                  <section
                    className='pg-sc-detail-pane'
                    aria-label={
                      selectedFile
                        ? `${selectedFile.name} details`
                        : 'Conflict details'
                    }
                    hidden={!showDetailPane}
                  >
                    {isNarrow && (
                      <div className='pg-sc-back-row'>
                        <Button
                          type='button'
                          size='sm'
                          onClick={handleBackToConflicts}
                        >
                          Back to conflicts
                        </Button>
                      </div>
                    )}

                    {selectedFile && (
                      <>
                        <div className='pg-sc-detail-head'>
                          <h3
                            ref={detailHeadingRef}
                            tabIndex={-1}
                            className='pg-sc-detail-heading'
                          >
                            {selectedFile.name}
                          </h3>
                          <span className='pg-sc-detail-owner'>
                            Owner: {selectedFile.owner}
                          </span>
                        </div>

                        {selectedFile.staleNotice && (
                          <Frame
                            variant='status'
                            className='pg-sc-stale-notice'
                            role='alert'
                          >
                            <bdi dir='ltr'>
                              <strong>{selectedFile.staleNotice}</strong> — Now
                              comparing against{' '}
                              {selectedFile.shared.versionLabel} (
                              {selectedFile.shared.timestamp},{' '}
                              {selectedFile.shared.sizeLabel}). Choose a fresh
                              resolution below.
                            </bdi>
                          </Frame>
                        )}

                        {selectedFile.kind === 'image' &&
                        selectedFile.local.preview &&
                        selectedFile.shared.preview ? (
                          <VersionCompare
                            before={{
                              label: 'My copy',
                              ...selectedFile.local.preview,
                              failed: selectedPreviewFailed
                            }}
                            after={{
                              label: 'Shared copy',
                              ...selectedFile.shared.preview
                            }}
                            description={selectedFile.changeDescription}
                            reveal={selectedReveal}
                            dir={rtl ? 'rtl' : 'ltr'}
                            onRevealChange={pct =>
                              setRevealByFile(prev => ({
                                ...prev,
                                [selectedFile.id]: pct
                              }))
                            }
                            onRetryPreview={() =>
                              setPreviewFailedByFile(prev => ({
                                ...prev,
                                [selectedFile.id]: false
                              }))
                            }
                          />
                        ) : (
                          <div className='pg-sc-doc-compare'>
                            <div className='pg-sc-doc-grid'>
                              <Frame variant='field' className='pg-sc-doc-card'>
                                <div className='pg-sc-doc-title'>My copy</div>
                                <dl className='pg-sc-doc-meta'>
                                  <div>
                                    <dt>Author</dt>
                                    <dd>{selectedFile.local.author}</dd>
                                  </div>
                                  <div>
                                    <dt>Modified</dt>
                                    <dd className='pg-tabular'>
                                      <bdi dir='ltr'>
                                        {selectedFile.local.timestamp}
                                      </bdi>
                                    </dd>
                                  </div>
                                  <div>
                                    <dt>Size</dt>
                                    <dd className='pg-tabular'>
                                      <bdi dir='ltr'>
                                        {selectedFile.local.sizeLabel}
                                      </bdi>
                                    </dd>
                                  </div>
                                  <div>
                                    <dt>Version</dt>
                                    <dd>{selectedFile.local.versionLabel}</dd>
                                  </div>
                                </dl>
                                <p className='pg-sc-doc-summary'>
                                  <bdi dir='ltr'>
                                    {selectedFile.local.summary}
                                  </bdi>
                                </p>
                              </Frame>

                              <Frame variant='field' className='pg-sc-doc-card'>
                                <div className='pg-sc-doc-title'>
                                  Shared copy
                                </div>
                                <dl className='pg-sc-doc-meta'>
                                  <div>
                                    <dt>Author</dt>
                                    <dd>{selectedFile.shared.author}</dd>
                                  </div>
                                  <div>
                                    <dt>Modified</dt>
                                    <dd className='pg-tabular'>
                                      <bdi dir='ltr'>
                                        {selectedFile.shared.timestamp}
                                      </bdi>
                                    </dd>
                                  </div>
                                  <div>
                                    <dt>Size</dt>
                                    <dd className='pg-tabular'>
                                      <bdi dir='ltr'>
                                        {selectedFile.shared.sizeLabel}
                                      </bdi>
                                    </dd>
                                  </div>
                                  <div>
                                    <dt>Version</dt>
                                    <dd>{selectedFile.shared.versionLabel}</dd>
                                  </div>
                                </dl>
                                <p className='pg-sc-doc-summary'>
                                  <bdi dir='ltr'>
                                    {selectedFile.shared.summary}
                                  </bdi>
                                </p>
                              </Frame>
                            </div>

                            <Frame
                              variant='status'
                              className='pg-vc-description'
                            >
                              <bdi dir='ltr'>
                                {selectedFile.changeDescription}
                              </bdi>
                            </Frame>
                          </div>
                        )}

                        {selectedFile.state === 'resolved' ? (
                          <Frame
                            variant='status'
                            className='pg-sc-resolved-box'
                          >
                            <strong>Resolved:</strong>{' '}
                            {selectedFile.resolvedOutcome}
                          </Frame>
                        ) : (
                          <fieldset className='pg-sc-fieldset'>
                            <legend className='pg-sc-legend'>
                              Resolution for {selectedFile.name}
                            </legend>

                            <label className='pg-sc-radio-row'>
                              <input
                                type='radio'
                                name={`${baseId}-choice-${selectedFile.id}`}
                                value='keep_local'
                                checked={selectedDraft?.choice === 'keep_local'}
                                onChange={() =>
                                  handleChoiceChange(selectedFile, 'keep_local')
                                }
                              />
                              <span className='pg-sc-radio-label'>
                                Keep my copy
                              </span>
                              <bdi
                                dir='ltr'
                                className='pg-sc-radio-meta pg-tabular'
                              >
                                {selectedFile.local.timestamp} ·{' '}
                                {selectedFile.local.sizeLabel}
                              </bdi>
                            </label>

                            <label className='pg-sc-radio-row'>
                              <input
                                type='radio'
                                name={`${baseId}-choice-${selectedFile.id}`}
                                value='keep_shared'
                                checked={
                                  selectedDraft?.choice === 'keep_shared'
                                }
                                onChange={() =>
                                  handleChoiceChange(
                                    selectedFile,
                                    'keep_shared'
                                  )
                                }
                              />
                              <span className='pg-sc-radio-label'>
                                Keep shared copy
                              </span>
                              <bdi
                                dir='ltr'
                                className='pg-sc-radio-meta pg-tabular'
                              >
                                {selectedFile.shared.timestamp} ·{' '}
                                {selectedFile.shared.sizeLabel}
                              </bdi>
                            </label>

                            <label className='pg-sc-radio-row'>
                              <input
                                type='radio'
                                name={`${baseId}-choice-${selectedFile.id}`}
                                value='keep_both'
                                checked={selectedDraft?.choice === 'keep_both'}
                                onChange={() =>
                                  handleChoiceChange(selectedFile, 'keep_both')
                                }
                              />
                              <span className='pg-sc-radio-label'>
                                Keep both as {selectedFile.copyBothName}
                              </span>
                            </label>
                          </fieldset>
                        )}
                      </>
                    )}
                  </section>
                </div>
              )}

              <div className='pg-sc-footer'>
                <Frame
                  variant='status'
                  className='pg-sc-footer-status pg-tabular'
                >
                  <bdi dir='ltr'>
                    {pendingFiles.length === 0
                      ? 'All conflicts resolved'
                      : `${activeDraftList.length} of ${pendingFiles.length} ${pendingFiles.length === 1 ? 'decision' : 'decisions'} saved`}
                  </bdi>
                </Frame>
                {mode === 'edit' && (
                  <Button
                    ref={reviewBtnRef}
                    type='button'
                    size='sm'
                    primary
                    disabled={activeDraftList.length === 0}
                    onClick={handleOpenReview}
                  >
                    <bdi dir='ltr'>Review choices…</bdi>
                  </Button>
                )}
              </div>
            </WindowContent>
          </Window>
        </div>
      )}
    </div>
  );
}
