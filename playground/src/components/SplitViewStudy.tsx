import { Button, GroupBox } from 'kit95';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent
} from 'react';

const messages = [
  {
    subject: 'Print proof',
    sender: 'Nina',
    body: 'The map fits on one page. Please check the station names before we print the next batch.'
  },
  {
    subject: 'Train times',
    sender: 'Luis',
    body: 'The last train leaves at 18:20. The timetable is on the notice board.'
  },
  {
    subject: 'New route',
    sender: 'Kai',
    body: 'The footbridge is open again. Use the blue line for the riverside path.'
  }
] as const;

const clamp = (value: number) => Math.max(20, Math.min(80, value));

export function SplitViewStudy() {
  const paneId = useId();
  const [message, setMessage] = useState<(typeof messages)[number]>(
    messages[0]
  );
  const [stacked, setStacked] = useState(false);
  const [splitPct, setSplitPct] = useState(44);
  const splitRef = useRef<HTMLDivElement>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const node = splitRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setStacked(entry.contentRect.width < 520);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => dragCleanupRef.current?.(), [stacked]);

  const handleSplitPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    dragCleanupRef.current?.();

    const target = e.currentTarget;
    const container = splitRef.current;
    if (!container) return;
    const width = stacked
      ? container.clientHeight - target.offsetHeight
      : container.clientWidth - target.offsetWidth;
    if (width <= 0) return;
    const { pointerId } = e;
    const start = stacked ? e.clientY : e.clientX;
    const direction =
      !stacked && getComputedStyle(container).direction === 'rtl' ? -1 : 1;
    target.setPointerCapture(pointerId);

    // Keep the grab point under the pointer, including the edge of a touch target.
    const resize = (position: number) => {
      const percent = splitPct + (direction * (position - start) * 100) / width;
      setSplitPct(clamp(Math.round(percent)));
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      target.removeEventListener('lostpointercapture', onLostCapture);
      if (target.hasPointerCapture(pointerId))
        target.releasePointerCapture(pointerId);
      if (dragCleanupRef.current === cleanup) {
        dragCleanupRef.current = null;
      }
    };

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      resize(stacked ? ev.clientY : ev.clientX);
    };

    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      cleanup();
    };

    const onLostCapture = (event: PointerEvent) => {
      if (event.pointerId === pointerId) cleanup();
    };

    dragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    target.addEventListener('lostpointercapture', onLostCapture);
  };

  const tracks = `minmax(0, ${splitPct}fr) auto minmax(0, ${100 - splitPct}fr)`;
  const step = (amount: number) => setSplitPct(p => clamp(p + amount));
  return (
    <GroupBox label='Resizable inbox'>
      <div
        className='pg-split'
        ref={splitRef}
        data-stacked={stacked}
        style={
          stacked
            ? { gridTemplateRows: tracks }
            : { gridTemplateColumns: tracks }
        }
      >
        <div
          id={paneId}
          className='pg-split-pane'
          role='group'
          aria-label='Messages'
        >
          {messages.map(item => (
            <button
              type='button'
              key={item.subject}
              aria-pressed={message === item}
              onClick={() => setMessage(item)}
            >
              {item.subject}
            </button>
          ))}
        </div>
        <div
          className='pg-split-handle'
          role='separator'
          aria-orientation={stacked ? 'horizontal' : 'vertical'}
          aria-label='Resize message list'
          aria-controls={paneId}
          aria-valuenow={splitPct}
          aria-valuetext={`${splitPct}%`}
          aria-valuemin={20}
          aria-valuemax={80}
          // A movable separator takes focus for keyboard resizing.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          onPointerDown={handleSplitPointerDown}
          onKeyDown={e => {
            if (
              e.defaultPrevented ||
              e.nativeEvent.isComposing ||
              e.keyCode === 229 ||
              e.altKey ||
              e.ctrlKey ||
              e.metaKey
            )
              return;
            if (e.key === 'Home') setSplitPct(20);
            else if (e.key === 'End') setSplitPct(80);
            else if (stacked && (e.key === 'ArrowDown' || e.key === 'ArrowUp'))
              step(e.key === 'ArrowDown' ? 4 : -4);
            else if (
              !stacked &&
              (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
            ) {
              const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
              step((e.key === 'ArrowRight') !== rtl ? 4 : -4);
            } else return;
            e.preventDefault();
          }}
        />
        <div
          className='pg-split-pane pg-reader'
          // The reading pane must support keyboard scrolling at its smallest size.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          role='region'
          aria-label='Message preview'
        >
          <strong>{message.subject}</strong>
          <div>From {message.sender}</div>
          <p>{message.body}</p>
        </div>
      </div>
      <p>
        Drag the divider or use the arrow keys. Home and End take it to either
        limit.
      </p>
      <div className='pg-split-controls'>
        <Button
          size='sm'
          aria-disabled={splitPct === 20}
          onClick={splitPct === 20 ? undefined : () => step(-4)}
        >
          Shrink list
        </Button>
        <Button
          size='sm'
          aria-disabled={splitPct === 80}
          onClick={splitPct === 80 ? undefined : () => step(4)}
        >
          Grow list
        </Button>
        <Button size='sm' onClick={() => setSplitPct(44)}>
          Reset panes
        </Button>
        <span className='pg-tabular'>
          List <strong>{splitPct}%</strong>
        </span>
      </div>
    </GroupBox>
  );
}
