export const TOKEN_FIELD_CLASS_NAME = 'kit95-token-field';

export type PersonRef = {
  id: string;
  name: string;
  email: string;
  team: string;
};

export type TokenFieldOptions = {
  value: readonly PersonRef[];
  query: string;
  suggestions: readonly PersonRef[];
  busy?: boolean;
  error?: string | null;
  onQueryChange: (nextQuery: string) => void;
  onChange: (nextValue: PersonRef[]) => void;
  onRetry?: () => void;
  existingIds?: ReadonlySet<string>;
  errorById?: Readonly<Record<string, string>>;
  searchLabel?: string;
  committedLabel?: string;
  placeholder?: string;
};

export type FieldState = {
  open: boolean;
  active?: { index: number; query: string; suggestions: readonly PersonRef[] };
  announcement?: string;
};

function countLabel(count: number) {
  return count === 1 ? '1 person to add' : `${count} people to add`;
}

function getTokens({ value, errorById }: TokenFieldOptions) {
  const names = new Map<string, number>();
  for (const person of value)
    names.set(person.name, (names.get(person.name) ?? 0) + 1);
  return value.map(({ id, name, email }) => ({
    id,
    label: names.get(name) === 1 ? name : `${name} (${email})`,
    reason:
      errorById && Object.hasOwn(errorById, id) ? errorById[id] : undefined
  }));
}

export function scrollToActive(root: HTMLElement | null) {
  const active = root?.querySelector('[aria-selected="true"]');
  if (typeof active?.scrollIntoView === 'function')
    active.scrollIntoView({ block: 'nearest' });
}

export function getField(
  options: TokenFieldOptions,
  state: FieldState,
  setState: (next: FieldState) => void,
  id: string,
  // A focus handler or a selection callback can unmount the field.
  mounted = (root: HTMLElement | null) => Boolean(root?.parentNode)
) {
  const {
    query,
    value,
    suggestions,
    error,
    busy,
    searchLabel = 'Find a person',
    committedLabel = 'People to add',
    placeholder = 'Search by name or address'
  } = options;
  const term = query.trim();
  const listId = id + '-listbox';
  const available = !error && !busy && suggestions.length > 0;
  const visible = state.open && available;
  const active =
    visible &&
    state.active?.query === query &&
    state.active.suggestions === suggestions
      ? state.active.index
      : -1;
  const activeId =
    active >= 0 && suggestions[active] ? listId + '-' + active : undefined;
  const selected = new Set(value.map(person => person.id));
  const alreadyAdded = (person: PersonRef) =>
    selected.has(person.id) || options.existingIds?.has(person.id);
  const feedback = error
    ? `Directory unavailable. ${error}`
    : !state.open
      ? ''
      : busy
        ? 'Searching directory…'
        : !suggestions.length
          ? `No matches${term ? ' for ' + term : ''}.`
          : '';

  function focusInput(root: HTMLElement | null, target?: HTMLElement) {
    (target ?? root?.querySelector('input'))?.focus();
    return mounted(root);
  }
  const removals = (root: HTMLElement | null) =>
    root?.querySelectorAll<HTMLButtonElement>('li button');
  const close = () => setState({ open: false });
  const open = () => {
    if (term || suggestions.length) setState({ open: true });
  };
  function change(text: string, root: HTMLElement | null) {
    setState({ open: true });
    if (mounted(root)) options.onQueryChange(text);
  }
  function commit(index: number, root: HTMLElement | null) {
    const person = suggestions[index];
    if (!visible || !person) return;
    if (!focusInput(root)) return;
    if (alreadyAdded(person)) {
      setState({ ...state, announcement: `Already added: ${person.name}.` });
      return;
    }
    const next = [...value, person];
    setState({
      open: false,
      announcement: `Added ${person.name}. ${countLabel(next.length)}.`
    });
    options.onChange(next);
    if (mounted(root)) options.onQueryChange('');
  }
  function remove(index: number, root: HTMLElement | null) {
    const person = value[index];
    if (!person) return;
    const buttons = removals(root);
    const target = buttons?.[index + 1] ?? buttons?.[index - 1];
    if (!focusInput(root, target)) return;
    const next = value.filter(item => item.id !== person.id);
    setState({
      open: false,
      announcement: `Removed ${person.name}. ${countLabel(next.length)}.`
    });
    options.onChange(next);
  }
  function retry(root: HTMLElement | null) {
    if (!focusInput(root)) return;
    setState({ open: true });
    options.onRetry?.();
  }
  function keyDown(
    event: Pick<
      KeyboardEvent,
      'key' | 'keyCode' | 'repeat' | 'stopPropagation' | 'preventDefault'
    > & { isComposing?: boolean; nativeEvent?: KeyboardEvent },
    composing: boolean,
    root: HTMLElement | null
  ) {
    const { key } = event;
    const nativeComposition =
      event.nativeEvent?.isComposing ?? event.isComposing;
    if (composing || nativeComposition || event.keyCode === 229) {
      if (key === 'Escape' || key === 'Enter') {
        event.stopPropagation();
        // Keep real IME candidate selection native. Suppress implicit form
        // submission when a browser sends an ordinary Enter during composition.
        if (event.keyCode !== 229 && !nativeComposition) event.preventDefault();
      }
      return;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (!available) {
        setState({ open: true });
        return;
      }
      const index =
        key === 'ArrowDown'
          ? (active + 1) % suggestions.length
          : active <= 0
            ? suggestions.length - 1
            : active - 1;
      setState({ open: true, active: { index, query, suggestions } });
    } else if (key === 'Enter' && (state.open || query || event.repeat)) {
      event.preventDefault();
      if (activeId && !event.repeat) commit(active, root);
    } else if (key === 'Escape' && state.open) {
      event.stopPropagation();
      event.preventDefault();
      close();
    } else if (key === 'Tab') {
      close();
    } else if (key === 'Backspace' && !query && value.length) {
      event.preventDefault();
      close();
      removals(root)?.[value.length - 1]?.focus();
    }
  }

  return {
    inputId: id + '-input',
    listId,
    searchLabel,
    committedLabel,
    placeholder,
    count: `${committedLabel} (${value.length})`,
    tokens: getTokens(options),
    activeId,
    visible,
    feedback,
    status: feedback || state.announcement || '',
    results: visible
      ? suggestions.map((person, index) => ({
          person,
          id: listId + '-' + index,
          selected: index === active,
          disabled: alreadyAdded(person)
        }))
      : [],
    change,
    open,
    close,
    commit,
    remove,
    retry,
    keyDown,
    focusInput
  };
}
