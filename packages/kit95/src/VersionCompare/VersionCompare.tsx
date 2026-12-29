import {
  forwardRef,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties
} from 'react';

import { Button } from '../Button/Button';
import { Frame } from '../Frame/Frame';
import {
  bindPreviewDrag,
  comparison,
  createSteps,
  sides,
  type Side,
  type VersionCompareOptions
} from './model';

export {
  VERSION_COMPARE_CLASS_NAME,
  type VersionCompareSide,
  type VersionCompareOptions
} from './model';

export type VersionCompareProps = VersionCompareOptions & {
  style?: CSSProperties;
};

export const VersionCompare = forwardRef<HTMLDivElement, VersionCompareProps>(
  function VersionCompare(props, ref) {
    const {
      before,
      after,
      description,
      dir,
      style,
      onRevealChange,
      onRetryPreview
    } = props;
    const [errors, setErrors] = useState<Partial<Record<Side, string>>>({});
    const [expanded, setExpanded] = useState(false);
    const descId = useId();
    const describe = useRef<HTMLButtonElement>(null);
    const [steps] = useState(createSteps);
    const status = useRef<HTMLElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const focused = useRef<HTMLElement | null>(null);
    const current = useRef(props);
    const view = comparison(props, errors);
    const { reveal, fitted, draggable } = view;
    const readout = useRef<HTMLElement>(null);
    const [initialReadout] = useState(view.readout);

    useLayoutEffect(() => {
      const previous = current.current;
      current.current = props;
      if (
        before.src !== previous.before.src ||
        after.src !== previous.after.src
      ) {
        setExpanded(false);
        setErrors(old => {
          const next = { ...old };
          for (const side of sides)
            if (next[side] !== props[side].src) delete next[side];
          return next;
        });
      }
    }, [props, before.src, after.src]);
    useLayoutEffect(() => {
      const prior = focused.current;
      if (prior && !prior.isConnected) {
        focused.current = null;
        if (prior.ownerDocument.activeElement === prior.ownerDocument.body)
          describe.current?.focus();
      }
    });
    useLayoutEffect(() => {
      // React supplies the server text. Replace the text node on edits as
      // the DOM adapter does. In-place edits can make Orca repeat the value.
      if (readout.current && readout.current.textContent !== view.readout)
        readout.current.textContent = view.readout;
      if (status.current)
        status.current.textContent = steps.report(fitted ? '' : view.readout);
    }, [steps, fitted, view.readout]);
    useLayoutEffect(() => {
      if (draggable && stage.current)
        return bindPreviewDrag(
          stage.current,
          steps.cancel,
          () => current.current
        );
      return;
    }, [draggable, before.src, after.src, steps]);

    function retry(side: Side) {
      describe.current?.focus();
      setErrors(previous => {
        const next = { ...previous };
        delete next[side];
        return next;
      });
      onRetryPreview?.(side);
    }

    return (
      <div
        ref={ref}
        className={view.className}
        dir={dir}
        style={style}
        onFocusCapture={event => {
          focused.current = event.target;
        }}
        onBlurCapture={event => {
          if (event.relatedTarget) focused.current = null;
        }}
      >
        {!fitted && (
          <div className='kit95-version-compare__buttons'>
            {view.endpoints.map(({ label, value }) => (
              <Button
                key={value}
                size='sm'
                active={reveal === value}
                aria-pressed={reveal === value}
                onClick={() => {
                  steps.cancel();
                  onRevealChange(value);
                }}
              >
                <bdi>{label}</bdi>
              </Button>
            ))}
          </div>
        )}
        {view.mismatch && (
          <bdi>
            Aspect ratios differ. Both revisions fit without stretching.
          </bdi>
        )}
        {view.failed.length > 0 && <strong>Preview unavailable</strong>}
        <div
          className='kit95-version-compare__preview'
          style={{ maxWidth: view.width }}
        >
          <Frame variant='field'>
            <div
              ref={stage}
              className='kit95-version-compare__stage'
              data-fitted={fitted || undefined}
              data-draggable={draggable || undefined}
              style={
                {
                  aspectRatio: view.aspectRatio,
                  '--kit95-reveal': reveal + '%'
                } as CSSProperties
              }
            >
              {sides.map(side => {
                const { label, alt, src } = props[side];
                const { dimensions, error, retryLabel } = view.preview(side);
                return (
                  <figure key={side} data-side={side}>
                    {fitted && (
                      <figcaption>
                        <strong>
                          <bdi>{label}</bdi>
                        </strong>
                        <bdi dir='ltr'>{dimensions}</bdi>
                      </figcaption>
                    )}
                    {error ? (
                      <>
                        <bdi dir='ltr'>{error}</bdi>
                        <Button
                          size='sm'
                          aria-label={retryLabel}
                          onClick={() => retry(side)}
                        >
                          Retry preview
                        </Button>
                      </>
                    ) : (
                      <img
                        key={src}
                        src={src}
                        alt={alt}
                        draggable={false}
                        style={
                          side === 'before'
                            ? { clipPath: view.clipPath }
                            : undefined
                        }
                        onError={() =>
                          setErrors(previous => ({ ...previous, [side]: src }))
                        }
                      />
                    )}
                  </figure>
                );
              })}
              {!fitted && (
                <div
                  className='kit95-version-compare__divider'
                  aria-hidden='true'
                >
                  <span>||</span>
                </div>
              )}
            </div>
          </Frame>
          {!fitted && (
            <div
              className='kit95-slider'
              style={
                { '--kit95-slider-position': reveal + '%' } as CSSProperties
              }
            >
              <input
                type='range'
                min={0}
                max={100}
                step={1}
                value={reveal}
                aria-label={view.rangeLabel}
                aria-valuetext={view.valueText}
                className='kit95-slider-input'
                onChange={event => {
                  steps.cancel();
                  onRevealChange(event.currentTarget.valueAsNumber);
                }}
              />
              <span className='kit95-slider-groove' />
              <span className='kit95-slider-thumb' />
            </div>
          )}
        </div>
        <div className='kit95-version-compare__buttons'>
          {!fitted && (
            <>
              <Button
                size='sm'
                aria-label={view.decrease}
                aria-disabled={reveal === 0}
                onClick={event => steps.step(props, event.currentTarget, -5)}
              >
                −
              </Button>
              <bdi ref={readout} dir='ltr'>
                {initialReadout}
              </bdi>
              <Button
                size='sm'
                aria-label={view.increase}
                aria-disabled={reveal === 100}
                onClick={event => steps.step(props, event.currentTarget, 5)}
              >
                +
              </Button>
            </>
          )}
          <bdi ref={status} aria-live='polite' dir='ltr' />
          <Button
            ref={describe}
            size='sm'
            aria-expanded={expanded}
            aria-controls={descId}
            onClick={() => setExpanded(!expanded)}
          >
            Describe changes
          </Button>
        </div>
        <Frame variant='status' hidden={!expanded} id={descId}>
          {expanded && <bdi dir='ltr'>{description}</bdi>}
        </Frame>
      </div>
    );
  }
);
