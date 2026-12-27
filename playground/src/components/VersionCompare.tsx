import React, { useEffect, useId, useRef, useState } from 'react';
import { Button, Frame } from 'react95';

export type VersionCompareSide = {
  label: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  failed?: boolean;
};

export type VersionCompareProps = {
  before: VersionCompareSide;
  after: VersionCompareSide;
  description: string;
  reveal: number;
  onRevealChange: (percent: number) => void;
  onRetryPreview?: (side: 'before' | 'after') => void;
  dir?: 'ltr' | 'rtl';
  disablePreviewDrag?: boolean;
};

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function VersionCompare({
  before,
  after,
  description,
  reveal,
  onRevealChange,
  onRetryPreview,
  dir = 'ltr',
  disablePreviewDrag = false
}: VersionCompareProps) {
  const baseId = useId();
  const rangeId = `${baseId}-range`;
  const descId = `${baseId}-desc`;
  const [descOpen, setDescOpen] = useState(false);
  const [failedSrcs, setFailedSrcs] = useState<{
    before: string | null;
    after: string | null;
  }>({
    before: null,
    after: null
  });
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  const beforeFailed =
    Boolean(before.failed) || failedSrcs.before === before.src;
  const afterFailed = Boolean(after.failed) || failedSrcs.after === after.src;
  const anyFailed = beforeFailed || afterFailed;

  const beforeRatio = before.width / Math.max(1, before.height);
  const afterRatio = after.width / Math.max(1, after.height);
  const mismatchedAspectRatio = Math.abs(beforeRatio - afterRatio) > 0.02;

  const safeReveal = clampPercent(reveal);
  const sharedPct = 100 - safeReveal;
  const valueText = `${safeReveal}% ${before.label.toLowerCase()}, ${sharedPct}% ${after.label.toLowerCase()}`;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disablePreviewDrag || anyFailed || mismatchedAspectRatio) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    dragCleanupRef.current?.();

    const target = e.currentTarget;
    const pointerId = e.pointerId;
    try {
      target.setPointerCapture?.(pointerId);
    } catch {
      // Synthetic test events may have no active pointer capture
    }

    const updateFromClientX = (clientX: number) => {
      const container = frameRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const raw =
        dir === 'rtl'
          ? ((rect.right - clientX) / rect.width) * 100
          : ((clientX - rect.left) / rect.width) * 100;
      onRevealChange(clampPercent(raw));
    };

    updateFromClientX(e.clientX);

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      target.removeEventListener('lostpointercapture', onLostCapture);
      try {
        if (target.hasPointerCapture?.(pointerId)) {
          target.releasePointerCapture?.(pointerId);
        }
      } catch {
        // Ignore release errors on detached elements
      }
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      updateFromClientX(ev.clientX);
    };

    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
    };

    const onLostCapture = () => {
      cleanup();
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    target.addEventListener('lostpointercapture', onLostCapture);
  };

  const clipPath =
    dir === 'rtl'
      ? `inset(0 0 0 ${100 - safeReveal}%)`
      : `inset(0 ${100 - safeReveal}% 0 0)`;

  return (
    <div className='pg-vc' dir={dir}>
      {mismatchedAspectRatio ? (
        <div className='pg-vc-mismatch'>
          <p className='pg-vc-note'>
            <bdi dir='ltr'>
              Aspect ratios differ ({before.width} × {before.height} px vs{' '}
              {after.width} × {after.height} px). Showing both revisions fitted
              without stretching.
            </bdi>
          </p>
          <div className='pg-vc-pair'>
            <figure className='pg-vc-figure'>
              <figcaption className='pg-vc-caption'>
                <strong>{before.label}</strong>
                <bdi dir='ltr' className='pg-tabular'>
                  {before.width} × {before.height} px
                </bdi>
              </figcaption>
              <Frame variant='field' className='pg-vc-fitted-frame'>
                {beforeFailed ? (
                  <div className='pg-vc-error'>
                    <p>
                      <bdi dir='ltr'>
                        Preview unavailable for {before.label}.
                      </bdi>
                    </p>
                    <Button
                      type='button'
                      size='sm'
                      onClick={() => {
                        setFailedSrcs(prev => ({ ...prev, before: null }));
                        onRetryPreview?.('before');
                      }}
                    >
                      Retry preview
                    </Button>
                  </div>
                ) : (
                  <img
                    src={before.src}
                    alt={before.alt}
                    className='pg-vc-fitted-img'
                    onError={() =>
                      setFailedSrcs(prev => ({ ...prev, before: before.src }))
                    }
                  />
                )}
              </Frame>
            </figure>

            <figure className='pg-vc-figure'>
              <figcaption className='pg-vc-caption'>
                <strong>{after.label}</strong>
                <bdi dir='ltr' className='pg-tabular'>
                  {after.width} × {after.height} px
                </bdi>
              </figcaption>
              <Frame variant='field' className='pg-vc-fitted-frame'>
                {afterFailed ? (
                  <div className='pg-vc-error'>
                    <p>
                      <bdi dir='ltr'>
                        Preview unavailable for {after.label}.
                      </bdi>
                    </p>
                    <Button
                      type='button'
                      size='sm'
                      onClick={() => {
                        setFailedSrcs(prev => ({ ...prev, after: null }));
                        onRetryPreview?.('after');
                      }}
                    >
                      Retry preview
                    </Button>
                  </div>
                ) : (
                  <img
                    src={after.src}
                    alt={after.alt}
                    className='pg-vc-fitted-img'
                    onError={() =>
                      setFailedSrcs(prev => ({ ...prev, after: after.src }))
                    }
                  />
                )}
              </Frame>
            </figure>
          </div>
        </div>
      ) : (
        <>
          <div className='pg-vc-header'>
            <span>{before.label}</span>
            <span>{after.label}</span>
          </div>

          <div className='pg-vc-endpoints'>
            <Button
              type='button'
              size='sm'
              onClick={() => onRevealChange(100)}
              aria-pressed={safeReveal === 100}
            >
              {before.label}
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => onRevealChange(50)}
              aria-pressed={safeReveal === 50}
            >
              Equal split
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => onRevealChange(0)}
              aria-pressed={safeReveal === 0}
            >
              {after.label}
            </Button>
          </div>

          {anyFailed ? (
            <Frame variant='field' className='pg-vc-error-box'>
              <p style={{ margin: '0 0 8px 0', fontWeight: 700 }}>
                Preview unavailable
              </p>
              <ul className='pg-vc-error-list'>
                <li>
                  <bdi dir='ltr'>
                    <strong>{before.label}</strong> ({before.width} ×{' '}
                    {before.height} px) —{' '}
                    {beforeFailed ? 'Failed to load' : 'Ready'}
                  </bdi>
                </li>
                <li>
                  <bdi dir='ltr'>
                    <strong>{after.label}</strong> ({after.width} ×{' '}
                    {after.height} px) —{' '}
                    {afterFailed ? 'Failed to load' : 'Ready'}
                  </bdi>
                </li>
              </ul>
              <Button
                type='button'
                size='sm'
                onClick={() => {
                  setFailedSrcs({ before: null, after: null });
                  if (beforeFailed) onRetryPreview?.('before');
                  if (afterFailed) onRetryPreview?.('after');
                }}
              >
                Retry preview
              </Button>
            </Frame>
          ) : (
            <Frame variant='field' className='pg-vc-frame-wrap'>
              <div
                ref={frameRef}
                className='pg-vc-stage'
                data-drag-disabled={disablePreviewDrag ? 'true' : 'false'}
                style={{
                  aspectRatio: `${before.width} / ${before.height}`,
                  maxWidth: `${Math.round((320 * before.width) / Math.max(1, before.height))}px`
                }}
                onPointerDown={handlePointerDown}
              >
                <img
                  src={after.src}
                  alt={after.alt}
                  className='pg-vc-img pg-vc-img-after'
                  draggable={false}
                  onError={() =>
                    setFailedSrcs(prev => ({ ...prev, after: after.src }))
                  }
                />
                <img
                  src={before.src}
                  alt={before.alt}
                  className='pg-vc-img pg-vc-img-before'
                  style={{ clipPath }}
                  draggable={false}
                  onError={() =>
                    setFailedSrcs(prev => ({ ...prev, before: before.src }))
                  }
                />
                <div
                  className='pg-vc-divider'
                  style={{ insetInlineStart: `${safeReveal}%` }}
                  aria-hidden='true'
                >
                  <span className='pg-vc-grip'>||</span>
                </div>
              </div>
            </Frame>
          )}

          <div className='pg-vc-range-row'>
            <Button
              type='button'
              size='sm'
              className='pg-vc-step-btn'
              aria-label={`Decrease ${before.label.toLowerCase()} reveal by 5%`}
              disabled={safeReveal <= 0}
              onClick={() => onRevealChange(Math.max(0, safeReveal - 5))}
            >
              −
            </Button>
            <label htmlFor={rangeId} className='pg-sr-only'>
              Reveal {before.label.toLowerCase()} versus{' '}
              {after.label.toLowerCase()}
            </label>
            <input
              id={rangeId}
              type='range'
              min={0}
              max={100}
              step={1}
              value={safeReveal}
              aria-valuetext={valueText}
              className='pg-vc-range'
              onChange={e =>
                onRevealChange(clampPercent(Number(e.target.value)))
              }
            />
            <Button
              type='button'
              size='sm'
              className='pg-vc-step-btn'
              aria-label={`Increase ${before.label.toLowerCase()} reveal by 5%`}
              disabled={safeReveal >= 100}
              onClick={() => onRevealChange(Math.min(100, safeReveal + 5))}
            >
              +
            </Button>
            <bdi dir='ltr' className='pg-vc-readout pg-tabular'>
              {safeReveal}% {before.label.toLowerCase()}
            </bdi>
          </div>
        </>
      )}

      <div className='pg-vc-desc-row'>
        <Button
          type='button'
          size='sm'
          aria-expanded={descOpen}
          aria-controls={descId}
          onClick={() => setDescOpen(open => !open)}
        >
          Describe changes
        </Button>
      </div>

      {descOpen && (
        <Frame variant='status' id={descId} className='pg-vc-description'>
          <bdi dir='ltr'>{description}</bdi>
        </Frame>
      )}
    </div>
  );
}
