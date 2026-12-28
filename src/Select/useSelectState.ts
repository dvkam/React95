import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import {
  getSelectKeyAction,
  getSelectState,
  moveSelectIndex,
  searchSelectOptions,
  type SelectMove
} from './core';
import { createCloseGuard, revealOption } from './options';
import type { ForwardedSelectProps, SelectOption } from './Select.types';
import { useSelectReset } from './useSelectReset';

const TYPING_RESET_DELAY = 1000;

export const useSelectState = <T>({
  combobox,
  controlled,
  inputRef,
  resetValue,
  onBlur,
  onChange,
  onClose,
  onFocus,
  onKeyDown,
  onMouseDown,
  onOpen,
  open: openProp,
  options,
  readOnly,
  value,
  selectRef,
  setValue,
  wrapperRef
}: ForwardedSelectProps<
  T,
  | 'onBlur'
  | 'onChange'
  | 'onClose'
  | 'onFocus'
  | 'onKeyDown'
  | 'onMouseDown'
  | 'onOpen'
  | 'open'
> & {
  combobox: boolean;
  controlled: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  resetValue: T | undefined;
  options: SelectOption<T>[];
  readOnly?: boolean;
  selectRef: React.MutableRefObject<HTMLDivElement | null>;
  setValue: (newValue: React.SetStateAction<T | undefined>) => void;
  value: T | undefined;
  wrapperRef: React.MutableRefObject<HTMLDivElement | null>;
}) => {
  // Element references for scrolling to the active option
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const optionElementsRef = useRef<(HTMLDivElement | null)[]>([]);
  const hadDropdownFocusRef = useRef(false);
  const focusOnClose = useRef(false);
  const canRequestClose = useMemo(() => createCloseGuard(), []);
  const prevOptionsRef = useRef(options);

  const [rawActiveOption, setActiveOption] = useState<SelectOption<T>>();
  const {
    selectedOption,
    selectedIndex: computedSelectedIndex,
    activeIndex: computedActiveIndex
  } = useMemo(
    () => getSelectState(options, value, rawActiveOption),
    [options, value, rawActiveOption]
  );

  const selectedIndexRef = useRef(computedSelectedIndex);
  const activeIndexRef = useRef(computedActiveIndex);

  // Buffer to focus option after it is rendered and the reference becomes known
  const focusIndexWhenSetRef = useRef<number | undefined>(undefined);

  // Typing state references so callbacks are not reset on every change
  const typedStringRef = useRef<string>('');
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  // Open state
  const [openValue, setOpen] = useControlledOrUncontrolled({
    defaultValue: false,
    onChange: onOpen,
    onChangePropName: 'onOpen',
    readOnly,
    value: openProp,
    valuePropName: 'open'
  });

  const open = !readOnly && openValue;
  // Keep the fallback active if the old option returns on a later update.
  const active = open ? options[computedActiveIndex] : undefined;
  if (rawActiveOption && !Object.is(rawActiveOption.value, active?.value))
    setActiveOption(active);

  useEffect(() => {
    if (readOnly && openValue && openProp === undefined) setOpen(false);
  }, [readOnly, openValue, openProp, setOpen]);

  // A controlled popup may stay open after onClose. Restore focus only
  // after its owner closes it, and leave an outside focus target alone.
  useLayoutEffect(() => {
    if (open) return;
    hadDropdownFocusRef.current = false;
    focusIndexWhenSetRef.current = undefined;
    if (!focusOnClose.current) return;
    focusOnClose.current = false;
    const trigger = selectRef.current;
    const doc = trigger?.ownerDocument;
    if (doc && doc.activeElement === doc.body) trigger.focus();
  }, [open, selectRef]);

  // Focuses and scrolls to the option, pinning it to the top or bottom of the
  // scroll area. The default focus behavior scrolls inconsistently.
  const focusOption = useCallback(
    (index: number) => {
      const dropdownEl = dropdownRef.current;
      // A button transfers focus to the list while it has no enabled rows.
      const target = index < 0 ? dropdownEl : optionElementsRef.current[index];
      if (!target || !dropdownEl) {
        focusIndexWhenSetRef.current = index;
        return;
      }
      focusIndexWhenSetRef.current = undefined;

      if (target !== dropdownEl) revealOption(dropdownEl, target);
      if (combobox) return;
      hadDropdownFocusRef.current = true;
      target.focus({ preventScroll: true });
    },
    [combobox, dropdownRef]
  );

  useEffect(() => {
    const optionsChanged = prevOptionsRef.current !== options;
    prevOptionsRef.current = options;

    selectedIndexRef.current = computedSelectedIndex;
    activeIndexRef.current = computedActiveIndex;
    optionElementsRef.current.length = options.length;
    if (options.length === 0) {
      focusIndexWhenSetRef.current = undefined;
    }

    if (!open || !optionsChanged) {
      return;
    }

    const dropdownEl = dropdownRef.current;
    if (!dropdownEl) {
      return;
    }

    const document = dropdownEl.ownerDocument;
    const tree = dropdownEl.getRootNode() as Partial<DocumentOrShadowRoot>;
    const activeEl = tree.activeElement ?? document.activeElement;
    const dropdownHasFocus = activeEl !== null && dropdownEl.contains(activeEl);
    const lostFocusToDocument =
      hadDropdownFocusRef.current &&
      (activeEl === null || activeEl === document.body);

    if (!dropdownHasFocus && !lostFocusToDocument) {
      return;
    }

    if (computedActiveIndex >= 0) {
      const targetOptionEl = optionElementsRef.current[computedActiveIndex];
      if (activeEl !== targetOptionEl) {
        focusOption(computedActiveIndex);
      }
    } else if (activeEl !== dropdownEl) {
      dropdownEl.focus();
    }
  });

  // Activates an option relatively or absolutely
  const activateOption = useCallback(
    (move: SelectMove, { scroll }: { scroll?: boolean } = {}) => {
      const index = moveSelectIndex(
        move,
        options,
        activeIndexRef.current,
        selectedIndexRef.current
      );
      activeIndexRef.current = index;
      setActiveOption(options[index]);

      if (scroll) focusOption(index);
    },
    [options, focusOption]
  );

  // Opens the dropdown and activates the selected option
  const openDropdown = useCallback(
    ({ fromEvent }: { fromEvent: React.SyntheticEvent }) => {
      setOpen(true);
      activateOption('selected', { scroll: true });
      onOpen?.({ fromEvent });
    },
    [activateOption, onOpen, setOpen]
  );

  // Resets the typing states and clears timers
  const clearSearchFromTyping = useCallback(() => {
    typedStringRef.current = '';
    clearTimeout(typingTimerRef.current);
  }, []);

  useEffect(() => clearSearchFromTyping, [clearSearchFromTyping]);

  const flushReset = useSelectReset(inputRef, () => {
    const focused = dropdownRef.current?.matches(':focus-within');
    if (open && openProp === undefined) {
      setOpen(false);
      if (focused) selectRef.current?.focus();
    }
    const next = getSelectState(options, controlled ? value : resetValue);
    selectedIndexRef.current = next.selectedIndex;
    activeIndexRef.current = next.activeIndex;
    setActiveOption(next.activeOption);
    if (openProp && focused && next.activeIndex >= 0)
      focusOption(next.activeIndex);
    clearSearchFromTyping();
    if (controlled) return undefined;
    setValue(() => resetValue);
    return resetValue === undefined ? '' : String(resetValue);
  });

  // Closes the dropdown and resets its state
  const closeDropdown = useCallback(
    ({
      focusSelect,
      fromEvent
    }: {
      focusSelect: boolean;
      fromEvent: Event | React.SyntheticEvent;
    }) => {
      if (openProp !== undefined) {
        if (combobox && !focusSelect && !canRequestClose(fromEvent.type))
          return;
        focusOnClose.current = focusSelect;
        onClose?.({ fromEvent });
        return;
      }
      onClose?.({ fromEvent });
      setOpen(false);
      hadDropdownFocusRef.current = false;
      activeIndexRef.current = options.length > 0 ? 0 : -1;
      setActiveOption(undefined);
      clearSearchFromTyping();
      focusIndexWhenSetRef.current = undefined;
      if (focusSelect) {
        selectRef.current?.focus();
      }
    },
    [
      canRequestClose,
      clearSearchFromTyping,
      combobox,
      onClose,
      openProp,
      options,
      selectRef,
      setOpen
    ]
  );

  // Toggles the dropdown open state
  const toggleDropdown = useCallback(
    ({ fromEvent }: { fromEvent: React.SyntheticEvent }) => {
      if (open) {
        closeDropdown({ focusSelect: false, fromEvent });
      } else {
        openDropdown({ fromEvent });
      }
    },
    [closeDropdown, openDropdown, open]
  );

  // Selects an option and updates the exposed state
  const selectOptionIndex = useCallback(
    (
      optionIndex: number,
      { fromEvent }: { fromEvent: Event | React.SyntheticEvent }
    ) => {
      if (optionIndex < 0 || optionIndex >= options.length) {
        return;
      }
      if (
        selectedIndexRef.current >= 0 &&
        selectedIndexRef.current === optionIndex
      ) {
        return;
      }

      const option = options[optionIndex];
      if (!option || option.disabled) {
        return;
      }

      setValue(option.value);
      onChange?.(option, { fromEvent });
    },
    [onChange, options, setValue]
  );

  // Selects the active option and close the dropdown
  const selectActiveOptionAndClose = useCallback(
    ({
      focusSelect,
      fromEvent
    }: {
      focusSelect: boolean;
      fromEvent: Event | React.SyntheticEvent;
    }) => {
      selectOptionIndex(activeIndexRef.current, { fromEvent });
      closeDropdown({ focusSelect, fromEvent });
    },
    [closeDropdown, selectOptionIndex]
  );

  // Searches options for the typed letter and activates it (if open) or selects
  // it (if closed)
  const searchFromTyping = useCallback(
    (
      letter: string,
      {
        fromEvent,
        select
      }: { fromEvent: React.SyntheticEvent; select: boolean }
    ) => {
      const { prefix, index } = searchSelectOptions(
        options,
        typedStringRef.current,
        letter,
        select ? selectedIndexRef.current : activeIndexRef.current
      );
      typedStringRef.current = prefix;
      if (index >= 0) {
        if (select) {
          selectOptionIndex(index, { fromEvent });
        } else {
          activateOption(index, { scroll: true });
        }
      }
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(
        clearSearchFromTyping,
        TYPING_RESET_DELAY
      );
    },
    [activateOption, clearSearchFromTyping, options, selectOptionIndex]
  );

  // Assistive clicks can arrive without a preceding mouse down. Either
  // the click listener or focusing the trigger can unmount this field.
  const handleTriggerPress = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const trigger = event.currentTarget;
      if (event.type === 'mousedown') onMouseDown?.(event);
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        selectRef.current !== trigger ||
        inputRef.current?.matches(':disabled')
      )
        return;
      flushReset();
      event.preventDefault();
      trigger.focus();
      if (selectRef.current !== trigger) return;
      toggleDropdown({ fromEvent: event });
    },
    [flushReset, inputRef, onMouseDown, selectRef, toggleDropdown]
  );

  const handleOptionClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.defaultPrevented || inputRef.current?.matches(':disabled'))
        return;
      flushReset();
      const index = optionElementsRef.current.findIndex(option =>
        option?.contains(event.target as Node)
      );
      if (index < 0 || options[index]?.disabled) return;
      if (openProp) activateOption(index, { scroll: true });
      selectOptionIndex(index, { fromEvent: event });
      closeDropdown({ focusSelect: true, fromEvent: event });
    },
    [
      activateOption,
      closeDropdown,
      flushReset,
      inputRef,
      openProp,
      options,
      selectOptionIndex
    ]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (
        event.defaultPrevented ||
        event.nativeEvent.isComposing ||
        inputRef.current?.matches(':disabled')
      )
        return;
      flushReset();
      const action = getSelectKeyAction(event, open, combobox);
      if (!action) return;

      if (action.type !== 'commit' || action.focusTrigger)
        event.preventDefault();
      if (
        combobox &&
        !open &&
        (action.type === 'move' || action.type === 'search')
      ) {
        openDropdown({ fromEvent: event });
      }
      switch (action.type) {
        case 'open':
          openDropdown({ fromEvent: event });
          break;
        case 'move':
          activateOption(action.move, { scroll: true });
          break;
        case 'commit':
          selectActiveOptionAndClose({
            focusSelect: action.focusTrigger,
            fromEvent: event
          });
          break;
        case 'dismiss':
          closeDropdown({ focusSelect: true, fromEvent: event });
          break;
        case 'search':
          event.stopPropagation();
          searchFromTyping(action.letter, {
            select: !open && !combobox,
            fromEvent: event
          });
          break;
      }
    },
    [
      activateOption,
      closeDropdown,
      combobox,
      flushReset,
      inputRef,
      open,
      openDropdown,
      searchFromTyping,
      selectActiveOptionAndClose
    ]
  );

  // KeyDown handler for the select button
  const handleButtonKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (selectRef.current === event.currentTarget) handleKeyDown(event);
    },
    [handleKeyDown, onKeyDown, selectRef]
  );

  // The row already has its option. Keep the handler stable when a
  // parent changes one row and reuses the rest.
  const handleActivateOptionIndex = useCallback(
    (index: number, option: SelectOption<T>) => {
      activeIndexRef.current = index;
      setActiveOption(option);
    },
    []
  );

  // Blur handler for the select button
  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      // With the default button, opening moves focus into the menu.
      if (open) {
        if (!combobox) return;
        closeDropdown({ focusSelect: false, fromEvent: event });
      }
      clearSearchFromTyping();
      onBlur?.(event);
    },
    [clearSearchFromTyping, closeDropdown, combobox, onBlur, open]
  );

  // Focus handler for the select button
  const handleFocus = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      clearSearchFromTyping();
      onFocus?.(event);
    },
    [clearSearchFromTyping, onFocus]
  );

  const handleDropdownFocus = useCallback(() => {
    hadDropdownFocusRef.current = true;
  }, []);

  const handleDropdownBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (nextTarget && !dropdownRef.current?.contains(nextTarget)) {
        hadDropdownFocusRef.current = false;
        if (openProp === undefined && !wrapperRef.current?.contains(nextTarget))
          closeDropdown({ focusSelect: false, fromEvent: event });
      }
    },
    [closeDropdown, openProp, wrapperRef]
  );

  // Handles setting the dropdown ref and focusing the active option
  const handleSetDropdownRef = useCallback(
    (ref: HTMLDivElement | null) => {
      dropdownRef.current = ref;
      if (focusIndexWhenSetRef.current !== undefined) {
        focusOption(focusIndexWhenSetRef.current);
      }
    },
    [focusOption]
  );

  // Handles setting each option ref and focusing the active option
  const handleSetOptionRef = useCallback(
    (optionRef: HTMLDivElement | null, index: number) => {
      optionElementsRef.current[index] = optionRef;
      if (focusIndexWhenSetRef.current === index) {
        focusOption(focusIndexWhenSetRef.current);
      }
    },
    [focusOption]
  );

  // Listen to mousedown outside of the element to close the dropdown
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!open || !wrapper) return undefined;
    const document = wrapper.ownerDocument;

    const outsideMouseDown = (event: MouseEvent) => {
      if (!event.composedPath().includes(wrapper)) {
        closeDropdown({ focusSelect: false, fromEvent: event });
      }
    };

    document.addEventListener('mousedown', outsideMouseDown);
    return () => {
      document.removeEventListener('mousedown', outsideMouseDown);
    };
  }, [closeDropdown, open, wrapperRef]);

  return useMemo(
    () => ({
      activeIndex: computedActiveIndex,
      handleActivateOptionIndex,
      handleBlur,
      handleButtonKeyDown,
      handleDropdownBlur,
      handleDropdownFocus,
      handleDropdownKeyDown: handleKeyDown,
      handleFocus,
      handleTriggerPress,
      handleOptionClick,
      handleSetDropdownRef,
      handleSetOptionRef,
      open,
      selectedOption
    }),
    [
      computedActiveIndex,
      handleActivateOptionIndex,
      handleBlur,
      handleButtonKeyDown,
      handleDropdownBlur,
      handleDropdownFocus,
      handleFocus,
      handleKeyDown,
      handleTriggerPress,
      handleOptionClick,
      handleSetDropdownRef,
      handleSetOptionRef,
      open,
      selectedOption
    ]
  );
};
