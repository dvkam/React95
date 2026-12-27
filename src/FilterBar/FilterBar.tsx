import {
  forwardRef,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode
} from 'react';

import { Button } from '../Button/Button';
import { openEditor } from './editor';
import {
  filterSummary,
  focusAfterRemoval,
  rememberFocus,
  removalLabel,
  type FilterBarAddConfig,
  type FilterBarOptions
} from './model';

export {
  FILTER_BAR_CLASS_NAME,
  type FilterBarAddConfig,
  type FilterBarOptions,
  type FilterBarItem
} from './model';

export type FilterBarProps = Omit<FilterBarOptions, 'addTriggerSlot'> & {
  addTriggerSlot?: ReactNode;
  style?: CSSProperties;
};

function AddFilter({ config }: { config: FilterBarAddConfig }) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const editor = useRef<ReturnType<typeof openEditor> | null>(null);
  useLayoutEffect(() => {
    if (!open || !panel.current) return;
    editor.current = openEditor(panel.current, () => {
      setOpen(false);
      trigger.current?.focus();
    });
    return () => {
      editor.current?.destroy();
      editor.current = null;
    };
  }, [open]);
  useLayoutEffect(() => editor.current?.update(config), [config, open]);
  useLayoutEffect(() => {
    if (open) editor.current?.focus();
  }, [open]);

  return (
    <>
      <Button
        ref={trigger}
        size='sm'
        aria-controls={panelId}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <bdi dir='ltr'>Add filter…</bdi>
      </Button>
      <div
        hidden={!open}
        id={panelId}
        role='group'
        aria-label='Add filter'
        className='kit95-filter-bar__panel'
        ref={panel}
      />
    </>
  );
}

export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(
  function FilterBar(props, ref) {
    const {
      filters,
      onRemove,
      onClear,
      addFilterConfig,
      addTriggerSlot,
      dir,
      style,
      busy
    } = props;
    const { className, count, announcement } = filterSummary(props);
    const list = useRef<HTMLUListElement>(null);
    const restore = useRef<(() => void) | null>(null);
    useLayoutEffect(() => {
      restore.current?.();
      const node = list.current;
      const active = node?.ownerDocument.activeElement;
      if (node && active && node.contains(active)) {
        restore.current = rememberFocus(node, active);
      }
    });
    return (
      <div
        className={className}
        dir={dir}
        style={style}
        ref={ref}
        onFocusCapture={event => {
          if (list.current)
            restore.current = rememberFocus(list.current, event.target);
        }}
        onBlurCapture={event => {
          if (event.relatedTarget) restore.current = null;
        }}
      >
        <strong tabIndex={-1}>Filters</strong>
        <ul aria-label='Filters' ref={list}>
          {filters.map((item, index) => (
            <li key={item.id}>
              <Button
                size='sm'
                aria-label={removalLabel(item)}
                onClick={() => {
                  if (list.current) focusAfterRemoval(list.current, index);
                  onRemove(item.id);
                }}
              >
                <bdi>{item.label}</bdi>
                <span aria-hidden='true'>×</span>
              </Button>
            </li>
          ))}
        </ul>
        <div className='kit95-filter-bar__add'>
          {addFilterConfig ? (
            <AddFilter config={addFilterConfig} />
          ) : (
            addTriggerSlot
          )}
        </div>
        <div className='kit95-filter-bar__meta'>
          {filters.length > 0 && (
            <Button
              size='sm'
              onClick={() => {
                if (list.current) focusAfterRemoval(list.current);
                onClear();
              }}
            >
              Clear all
            </Button>
          )}
          <div aria-busy={busy}>
            {busy && <bdi dir='ltr'>Updating… · </bdi>}
            <bdi dir='ltr'>{count}</bdi>
          </div>
        </div>
        <div role='status' aria-atomic='true'>
          {announcement}
        </div>
      </div>
    );
  }
);
