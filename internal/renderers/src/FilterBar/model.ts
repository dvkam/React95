export const FILTER_BAR_CLASS_NAME = 'kit95-filter-bar';

export type FilterBarItem = {
  id: string;
  label: string;
  ariaLabel?: string;
};

export type FilterBarAddConfig = {
  fields: ReadonlyArray<{ value: string; label: string }>;
  operators: ReadonlyArray<{ value: string; label: string }>;
  getValueOptions: (
    field: string
  ) => ReadonlyArray<{ value: string; label: string }>;
  onApply: (draft: { field: string; operator: string; value: string }) => void;
};

export type FilterBarOptions = {
  filters: readonly FilterBarItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
  resultCount: number;
  totalCount: number;
  singularUnit?: string;
  pluralUnit?: string;
  busy?: boolean;
  liveAnnouncement?: string;
  addFilterConfig?: FilterBarAddConfig;
  addTriggerSlot?: HTMLElement;
  dir?: 'ltr' | 'rtl';
  className?: string;
};

export function removalLabel(item: FilterBarItem) {
  return item.ariaLabel ?? `${item.label}, remove filter`;
}

export function filterSummary({
  resultCount,
  totalCount,
  filters,
  singularUnit = 'file',
  pluralUnit = 'files',
  liveAnnouncement,
  busy,
  className
}: Omit<FilterBarOptions, 'addTriggerSlot'>) {
  const unit = totalCount === 1 ? singularUnit : pluralUnit;
  const count =
    filters.length || resultCount !== totalCount
      ? `${resultCount} of ${totalCount} ${unit}`
      : `${totalCount} ${unit}`;
  return {
    className: className
      ? FILTER_BAR_CLASS_NAME + ' ' + className
      : FILTER_BAR_CLASS_NAME,
    count,
    announcement: busy ? '' : (liveAnnouncement ?? count + ' shown.')
  };
}

function focusTarget(list: HTMLUListElement, row?: Element | null) {
  const target =
    row?.querySelector('button') ??
    list.nextElementSibling?.querySelector<HTMLElement>(
      'button:not(:disabled), a[href], [tabindex="0"]'
    ) ??
    list.parentElement?.querySelector<HTMLElement>('strong');
  target?.focus();
}

export function focusAfterRemoval(list: HTMLUListElement, index?: number) {
  const row =
    index === undefined
      ? null
      : (list.children[index + 1] ?? list.children[index - 1]);
  focusTarget(list, row);
}

// Hosts may also replace a query without clicking a removal button.
export function rememberFocus(list: HTMLUListElement, element: Element) {
  const row = element.closest('li');
  const index = row ? Array.from(list.children).indexOf(row) : -1;
  return () => {
    const doc = list.ownerDocument;
    if (element.isConnected || doc.activeElement !== doc.body) return;
    focusTarget(
      list,
      index < 0 ? null : (list.children[index] ?? list.lastElementChild)
    );
  };
}
