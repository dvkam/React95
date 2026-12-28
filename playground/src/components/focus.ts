import React, { useEffect, useRef } from 'react';

function canTabTo(element: HTMLElement) {
  if (
    element.tabIndex < 0 ||
    element.matches(':disabled, input[type="hidden"]') ||
    element.closest('[hidden], [inert], [aria-hidden="true"]')
  )
    return false;
  if (typeof element.checkVisibility === 'function')
    return element.checkVisibility({ visibilityProperty: true });
  // DOM test environments lack a layout engine.
  for (
    let node: HTMLElement | null = element;
    node;
    node = node.parentElement
  ) {
    if (getComputedStyle(node).display === 'none') return false;
    if (
      node.matches('details:not([open])') &&
      !node.querySelector(':scope > summary')?.contains(element)
    )
      return false;
  }
  return getComputedStyle(element).visibility === 'visible';
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex], summary, iframe, [contenteditable="true"]'
    )
  ).filter(canTabTo);
}

export function focusMainFallback() {
  const target =
    document.querySelector<HTMLElement>('.pg-main h1') ??
    document.querySelector<HTMLElement>('.pg-main');
  if (!target) return;
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
  }
  target.focus();
}

export function useDialogFocusTrap(
  open: boolean,
  isActive: boolean,
  containerRef: React.RefObject<HTMLElement | null>,
  options?: {
    initialFocusRef?: React.RefObject<HTMLElement | null>;
    focusKey?: string;
  }
) {
  const initialFocusRef = options?.initialFocusRef;
  const focusKey = options?.focusKey ?? 'default';
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  // Capture opener when transitioning closed -> open, and restore when closing
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      wasOpenRef.current = true;
    } else if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      requestAnimationFrame(() => {
        const activeOverlay = document.querySelector<HTMLElement>(
          '[role="dialog"], [role="alertdialog"], [role="menu"]'
        );
        if (activeOverlay?.contains(document.activeElement)) {
          return;
        }
        if (prev && prev.isConnected && prev !== document.body) {
          prev.focus();
        } else {
          focusMainFallback();
        }
      });
    }
  }, [open]);

  // Resume at the last control even if the overlay above us was replaced.
  const resume = useRef<HTMLElement | null>(null);
  useEffect(() => {
    resume.current = null;
    const container = containerRef.current;
    if (!open || !container) return;
    const remember = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) resume.current = event.target;
    };
    container.addEventListener('focusin', remember);
    return () => container.removeEventListener('focusin', remember);
  }, [open, focusKey, containerRef]);

  useEffect(() => {
    if (!open || !isActive) return;
    const rafId = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;
      const target = resume.current ?? initialFocusRef?.current;
      if (target && container.contains(target) && canTabTo(target)) {
        target.focus();
        return;
      }
      const focusables = getFocusableElements(container);
      const firstFocusable = focusables[0];
      if (firstFocusable) {
        firstFocusable.focus();
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [open, isActive, focusKey, containerRef, initialFocusRef]);

  // Trap Tab only while this overlay is the active owner
  useEffect(() => {
    if (!open || !isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key !== 'Tab' ||
        e.defaultPrevented ||
        e.isComposing ||
        e.keyCode === 229
      )
        return;
      const container = containerRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !container.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, isActive, containerRef]);
}
