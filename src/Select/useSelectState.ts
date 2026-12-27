import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { KEYBOARD_KEY_CODES } from '../common/constants';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import { clamp } from '../common/utils';

import type { ForwardedSelectProps, SelectOption } from './Select.types';

const TYPING_RESET_DELAY = 1000;

export const useSelectState = <T>({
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
  options: SelectOption<T>[];
  readOnly?: boolean;
  selectRef: React.MutableRefObject<HTMLDivElement | null>;
  setValue: (newValue: React.SetStateAction<T | undefined>) => void;
  value: T | undefined;
  wrapperRef: React.MutableRefObject<HTMLDivElement | null>;
}) => {
  // Element references for scrolling to the active option
  const dropdownRef = useRef<HTMLUListElement | null>(null);
  const optionElementsRef = useRef<(HTMLLIElement | null)[]>([]);
  const hadDropdownFocusRef = useRef(false);
  const prevOptionsRef = useRef(options);

  // Exposed selected option
  const { selectedOption, computedSelectedIndex } = useMemo(() => {
    const index = options.findIndex(option => option.value === value);
    return {
      selectedOption: index >= 0 ? options[index] : undefined,
      computedSelectedIndex: index
    };
  }, [options, value]);

  // State references so callbacks are not reset on every change
  const selectedIndexRef = useRef<number>(computedSelectedIndex);
  const initialActiveIndex =
    options.length === 0
      ? -1
      : computedSelectedIndex >= 0
        ? computedSelectedIndex
        : 0;
  const activeIndexRef = useRef<number>(initialActiveIndex);

  // Buffer to focus option after it is rendered and the reference becomes known
  const focusIndexWhenSetRef = useRef<number | undefined>(undefined);

  // Typing state references so callbacks are not reset on every change
  const typingModeRef = useRef<'search' | 'cycleFirstLetter'>('search');
  const typedStringRef = useRef<string>('');
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  // Open state
  const [open, setOpen] = useControlledOrUncontrolled({
    defaultValue: false,
    onChange: onOpen,
    onChangePropName: 'onOpen',
    readOnly,
    value: openProp,
    valuePropName: 'open'
  });

  // Exposed active option
  const [rawActiveOption, setActiveOption] = useState<
    SelectOption<T> | undefined
  >(() => (initialActiveIndex >= 0 ? options[initialActiveIndex] : undefined));

  const { activeOption, computedActiveIndex } = useMemo(() => {
    if (options.length === 0) {
      return {
        activeOption: undefined,
        computedActiveIndex: -1
      };
    }

    const matchedIndex =
      rawActiveOption !== undefined
        ? options.findIndex(
            option =>
              option === rawActiveOption ||
              option.value === rawActiveOption.value
          )
        : -1;
    const nextIndex =
      matchedIndex >= 0
        ? matchedIndex
        : computedSelectedIndex >= 0
          ? computedSelectedIndex
          : 0;

    return {
      activeOption: options[nextIndex],
      computedActiveIndex: nextIndex
    };
  }, [computedSelectedIndex, options, rawActiveOption]);

  // Focuses and scrolls to the option, pinning it to the top or bottom of the
  // scroll area. The default focus behavior scrolls inconsistently.
  const focusOption = useCallback(
    (index: number) => {
      const dropdownEl = dropdownRef.current;
      const optionEl = optionElementsRef.current[index];
      if (!optionEl || !dropdownEl) {
        focusIndexWhenSetRef.current = index;
        return;
      }
      focusIndexWhenSetRef.current = undefined;

      const dropdownHeight = dropdownEl.clientHeight;
      const dropdownScrollTop = dropdownEl.scrollTop;
      const dropdownScrollEnd = dropdownEl.scrollTop + dropdownHeight;
      const optionTop = optionEl.offsetTop;
      const optionHeight = optionEl.offsetHeight;
      const optionBottom = optionEl.offsetTop + optionEl.offsetHeight;

      if (optionTop < dropdownScrollTop) {
        dropdownEl.scrollTo(0, optionTop);
      }
      if (optionBottom > dropdownScrollEnd) {
        dropdownEl.scrollTo(0, optionTop - dropdownHeight + optionHeight);
      }
      hadDropdownFocusRef.current = true;
      optionEl.focus({ preventScroll: true });
    },
    [dropdownRef]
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

    const activeEl = document.activeElement;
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
    } else if (lostFocusToDocument) {
      dropdownEl.focus();
    }
  });

  // Activates an option relatively or absolutely
  const activateOption = useCallback(
    (
      indexOrOption:
        | number
        | 'first'
        | 'last'
        | 'next'
        | 'previous'
        | 'selected',
      { scroll }: { scroll?: boolean } = {}
    ) => {
      if (options.length === 0) {
        activeIndexRef.current = -1;
        focusIndexWhenSetRef.current = undefined;
        setActiveOption(undefined);
        return;
      }

      const lastIndex = options.length - 1;
      let index;
      switch (indexOrOption) {
        case 'first': {
          index = 0;
          break;
        }
        case 'last': {
          index = lastIndex;
          break;
        }
        case 'next': {
          index = clamp(activeIndexRef.current + 1, 0, lastIndex);
          break;
        }
        case 'previous': {
          index = clamp(activeIndexRef.current - 1, 0, lastIndex);
          break;
        }
        case 'selected': {
          const fallbackIndex =
            selectedIndexRef.current >= 0 ? selectedIndexRef.current : 0;
          index = clamp(fallbackIndex, 0, lastIndex);
          break;
        }
        default:
          index = clamp(indexOrOption, 0, lastIndex);
      }

      activeIndexRef.current = index;
      setActiveOption(options[index]);

      if (scroll) {
        focusOption(index);
      }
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
    typingModeRef.current = 'search';
    typedStringRef.current = '';
    clearTimeout(typingTimerRef.current);
  }, []);

  // Closes the dropdown and resets its state
  const closeDropdown = useCallback(
    ({
      focusSelect,
      fromEvent
    }: {
      focusSelect: boolean;
      fromEvent: Event | React.SyntheticEvent;
    }) => {
      onClose?.({ fromEvent });
      setOpen(false);
      hadDropdownFocusRef.current = false;
      activeIndexRef.current = options.length > 0 ? 0 : -1;
      setActiveOption(options[0]);
      clearSearchFromTyping();
      focusIndexWhenSetRef.current = undefined;
      if (focusSelect) {
        selectRef.current?.focus();
      }
    },
    [clearSearchFromTyping, onClose, options, selectRef, setOpen]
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
      if (!option) {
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
      if (
        typingModeRef.current === 'cycleFirstLetter' &&
        letter !== typedStringRef.current
      ) {
        typingModeRef.current = 'search';
      }

      if (letter === typedStringRef.current) {
        typingModeRef.current = 'cycleFirstLetter';
      } else {
        typedStringRef.current += letter;
      }

      switch (typingModeRef.current) {
        case 'search': {
          let foundOptionIndex = options.findIndex(
            option =>
              option.label
                ?.toLocaleUpperCase()
                .indexOf(typedStringRef.current) === 0
          );
          if (foundOptionIndex < 0) {
            foundOptionIndex = options.findIndex(
              option => option.label?.toLocaleUpperCase().indexOf(letter) === 0
            );
            typedStringRef.current = letter;
          }
          if (foundOptionIndex >= 0) {
            if (select) {
              selectOptionIndex(foundOptionIndex, { fromEvent });
            } else {
              activateOption(foundOptionIndex, { scroll: true });
            }
          }
          break;
        }
        case 'cycleFirstLetter': {
          const currentOptionIndex = select
            ? selectedIndexRef.current
            : activeIndexRef.current;
          let foundOptionIndex = options.findIndex(
            (option, index) =>
              index > currentOptionIndex &&
              option.label?.toLocaleUpperCase().indexOf(letter) === 0
          );
          if (foundOptionIndex < 0) {
            foundOptionIndex = options.findIndex(
              option => option.label?.toLocaleUpperCase().indexOf(letter) === 0
            );
          }
          if (foundOptionIndex >= 0) {
            if (select) {
              selectOptionIndex(foundOptionIndex, { fromEvent });
            } else {
              activateOption(foundOptionIndex, { scroll: true });
            }
          }

          break;
        }
        default:
      }

      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        if (typingModeRef.current === 'search') {
          typedStringRef.current = '';
        }
      }, TYPING_RESET_DELAY);
    },
    [activateOption, options, selectOptionIndex]
  );

  // MouseDown handler for the select button
  const handleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      // ignore everything but left-click
      if (event.button !== 0) {
        return;
      }

      // hijack the default focus behavior.
      event.preventDefault();
      selectRef.current?.focus();

      toggleDropdown({ fromEvent: event });

      onMouseDown?.(event);
    },
    [onMouseDown, selectRef, toggleDropdown]
  );

  // Click handler for every option
  const handleOptionClick = useCallback(
    (event: React.MouseEvent<HTMLLIElement>, index?: number) => {
      if (index !== undefined) {
        selectOptionIndex(index, { fromEvent: event });
        closeDropdown({ focusSelect: true, fromEvent: event });
        return;
      }
      selectActiveOptionAndClose({ focusSelect: true, fromEvent: event });
    },
    [closeDropdown, selectActiveOptionAndClose, selectOptionIndex]
  );

  // KeyDown handler for select button and dropdown menu, implementing
  // recommended keyboard interactions from [ARIA's document][1] as well as some
  // common practices for listboxes on Windows and macOS.
  // [1]: https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboard-interaction-11
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement | HTMLUListElement>) => {
      const { altKey, code, ctrlKey, metaKey, shiftKey } = event;
      const { ARROW_DOWN, ARROW_UP, END, ENTER, ESC, HOME, SPACE, TAB } =
        KEYBOARD_KEY_CODES;

      const modifierKey = altKey || ctrlKey || metaKey || shiftKey;
      const modifierKeyButShift = altKey || ctrlKey || metaKey;

      // Skips handling if any modifier key is set, but allows shift + tab to select the
      if (
        (code === TAB && modifierKeyButShift) ||
        (code !== TAB && modifierKey)
      ) {
        return;
      }

      switch (code) {
        case ARROW_DOWN: {
          event.preventDefault();

          if (!open) {
            openDropdown({ fromEvent: event });
            return;
          }

          activateOption('next', { scroll: true });
          break;
        }
        case ARROW_UP: {
          event.preventDefault();

          if (!open) {
            openDropdown({ fromEvent: event });
            return;
          }

          activateOption('previous', { scroll: true });
          break;
        }
        case END: {
          event.preventDefault();

          if (!open) {
            openDropdown({ fromEvent: event });
            return;
          }

          activateOption('last', { scroll: true });
          break;
        }
        case ENTER: {
          if (!open) {
            return;
          }

          event.preventDefault();

          selectActiveOptionAndClose({ focusSelect: true, fromEvent: event });
          break;
        }
        case ESC: {
          if (!open) {
            return;
          }

          event.preventDefault();

          closeDropdown({ focusSelect: true, fromEvent: event });
          break;
        }
        case HOME: {
          event.preventDefault();

          if (!open) {
            openDropdown({ fromEvent: event });
            return;
          }

          activateOption('first', { scroll: true });
          break;
        }
        case SPACE: {
          event.preventDefault();
          if (open) {
            selectActiveOptionAndClose({ focusSelect: true, fromEvent: event });
          } else {
            openDropdown({ fromEvent: event });
          }

          break;
        }
        case TAB: {
          if (!open) {
            return;
          }

          if (!shiftKey) {
            event.preventDefault();
          }

          selectActiveOptionAndClose({
            focusSelect: !shiftKey,
            fromEvent: event
          });
          break;
        }
        default:
          if (!modifierKey && code.match(/^Key/)) {
            event.preventDefault();
            event.stopPropagation();

            searchFromTyping(code.replace(/^Key/, ''), {
              select: !open,
              fromEvent: event
            });
          }
      }
    },
    [
      activateOption,
      closeDropdown,
      open,
      openDropdown,
      searchFromTyping,
      selectActiveOptionAndClose
    ]
  );

  // KeyDown handler for the select button
  const handleButtonKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      handleKeyDown(event);
      onKeyDown?.(event);
    },
    [handleKeyDown, onKeyDown]
  );

  // Activate handler when MouseEntering an option
  const handleActivateOptionIndex = useCallback(
    (index: number) => {
      activateOption(index);
    },
    [activateOption]
  );

  // Blur handler for the select button
  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      // Trigger onBlur only when dropdown is closed, otherwise it would be
      // triggered when switching focus to the menu.
      if (open) {
        return;
      }
      clearSearchFromTyping();
      onBlur?.(event);
    },
    [clearSearchFromTyping, onBlur, open]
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
    (event: React.FocusEvent<HTMLUListElement>) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (nextTarget && !dropdownRef.current?.contains(nextTarget)) {
        hadDropdownFocusRef.current = false;
      }
    },
    []
  );

  // Handles setting the dropdown ref and focusing the active option
  const handleSetDropdownRef = useCallback(
    (ref: HTMLUListElement | null) => {
      dropdownRef.current = ref;
      if (focusIndexWhenSetRef.current !== undefined) {
        focusOption(focusIndexWhenSetRef.current);
      }
    },
    [focusOption]
  );

  // Handles setting each option ref and focusing the active option
  const handleSetOptionRef = useCallback(
    (optionRef: HTMLLIElement | null, index: number) => {
      optionElementsRef.current[index] = optionRef;
      if (focusIndexWhenSetRef.current === index) {
        focusOption(focusIndexWhenSetRef.current);
      }
    },
    [focusOption]
  );

  // Listen to mousedown outside of the element to close the dropdown
  useEffect(() => {
    if (!open) {
      return () => {};
    }

    const outsideMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;

      if (!wrapperRef.current?.contains(target)) {
        event.preventDefault();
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
      activeOption,
      handleActivateOptionIndex,
      handleBlur,
      handleButtonKeyDown,
      handleDropdownBlur,
      handleDropdownFocus,
      handleDropdownKeyDown: handleKeyDown,
      handleFocus,
      handleMouseDown,
      handleOptionClick,
      handleSetDropdownRef,
      handleSetOptionRef,
      open,
      selectedOption
    }),
    [
      activeOption,
      handleActivateOptionIndex,
      handleBlur,
      handleButtonKeyDown,
      handleDropdownBlur,
      handleDropdownFocus,
      handleFocus,
      handleKeyDown,
      handleMouseDown,
      handleOptionClick,
      handleSetDropdownRef,
      handleSetOptionRef,
      open,
      selectedOption
    ]
  );
};
