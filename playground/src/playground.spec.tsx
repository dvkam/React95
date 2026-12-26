import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from './App';
import {
  getContrastRatio,
  getReadableSelectedColors,
  getReadableSidebarColors,
  THEME_ENTRIES
} from './themes';

function flushRaf() {
  return new Promise<void>(resolve => {
    window.requestAnimationFrame(() => resolve());
  });
}

describe('React95 Playground regressions', () => {
  let scrollIntoViewMock: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    scrollIntoViewMock = vi.fn<() => void>();
    Element.prototype.scrollIntoView = scrollIntoViewMock;
    Element.prototype.scrollTo = vi.fn<() => void>();
  });

  it('operates Start menu and Shift+F10 context menu with keyboard and restores focus', async () => {
    render(<App />);

    // 1. Start menu
    const startBtn = screen.getByRole('button', { name: 'Start' });
    startBtn.focus();
    fireEvent.click(startBtn);
    await act(async () => {
      await flushRaf();
    });

    const startMenu = screen.getByRole('menu', { name: 'Start menu' });
    const startItems = within(startMenu).getAllByRole('menuitem');
    expect(startItems.length).toBeGreaterThan(3);
    expect(document.activeElement).toBe(startItems[0]);

    fireEvent.keyDown(document, { key: 'ArrowDown' });
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).toBe(startItems[1]);

    // Tab must not escape behind backdrop
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(startMenu.contains(document.activeElement)).toBe(true);

    // Escape closes and restores focus to Start button
    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => {
      await flushRaf();
    });
    expect(screen.queryByRole('menu', { name: 'Start menu' })).toBeNull();
    expect(document.activeElement).toBe(startBtn);

    // 2. Shift+F10 context menu on Examples view
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    const ctxPad = screen.getByText(/Right-click here \(or Shift\+F10\)/i);
    ctxPad.focus();
    fireEvent.keyDown(ctxPad, { key: 'F10', shiftKey: true });
    await act(async () => {
      await flushRaf();
    });

    const ctxMenu = screen.getByRole('menu', { name: 'Example context menu' });
    const ctxItems = within(ctxMenu).getAllByRole('menuitem');
    expect(document.activeElement).toBe(ctxItems[0]);

    fireEvent.keyDown(document, { key: 'ArrowDown' });
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).toBe(ctxItems[1]);

    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => {
      await flushRaf();
    });
    expect(
      screen.queryByRole('menu', { name: 'Example context menu' })
    ).toBeNull();
    expect(document.activeElement).toBe(ctxPad);
  });

  it('respects blocking alert dialogs and single active overlay ownership', async () => {
    render(<App />);

    // Open blocking Confirm reset alert dialog
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open alert dialog' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    // Ctrl+K during blocking alert must not open CommandPalette
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(
      screen.queryByRole('combobox', { name: 'Filter commands' })
    ).toBeNull();

    // Close alert dialog via Cancel
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    // Open Inspector drawer, then open Ctrl+K over it; Escape closes ONLY CommandPalette
    fireEvent.click(screen.getByRole('button', { name: 'Inspector' }));
    expect(screen.getByText('Theme token inspector')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });
    expect(
      screen.getByRole('combobox', { name: 'Filter commands' })
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    await act(async () => {
      await flushRaf();
    });
    expect(
      screen.queryByRole('combobox', { name: 'Filter commands' })
    ).toBeNull();
    expect(screen.getByText('Theme token inspector')).toBeInTheDocument();
  });

  it('closes CommandPalette on Escape from close button and scrolls/announces active option after 15 ArrowDowns', async () => {
    render(<App />);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });

    const input = screen.getByRole('combobox', { name: 'Filter commands' });
    for (let i = 0; i < 15; i += 1) {
      fireEvent.keyDown(input, { key: 'ArrowDown' });
    }

    const activeId = input.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    const activeOption = document.getElementById(activeId as string);
    expect(activeOption).toHaveAttribute('aria-selected', 'true');
    expect(scrollIntoViewMock).toHaveBeenCalled();

    // Tab to close button, then Escape must still close palette
    const closeBtn = screen.getByRole('button', {
      name: 'Close command palette'
    });
    closeBtn.focus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.queryByRole('combobox', { name: 'Filter commands' })
    ).toBeNull();
  });

  it('gives focus a meaningful destination when opener unmounts (Menu -> Inspector and Examples -> Theme studio)', async () => {
    render(<App />);

    // 1. Mobile Menu -> Open token inspector
    fireEvent.click(
      screen.getByRole('button', { name: 'Open navigation menu' })
    );
    await act(async () => {
      await flushRaf();
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Open token inspector' })
    );
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(
      true
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));

    // 2. Examples -> Open Run / Command -> Open Theme studio
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    const openPaletteBtn = screen.getByRole('button', {
      name: 'Open Run / Command'
    });
    openPaletteBtn.focus();
    fireEvent.click(openPaletteBtn);
    await act(async () => {
      await flushRaf();
    });
    fireEvent.click(screen.getByText('Open Theme studio'));
    await act(async () => {
      await flushRaf();
    });
    expect(
      screen.getByRole('heading', { name: 'Theme studio' })
    ).toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('syncs Empty ProgressBar value/snippet, disables inapplicable stress modes, and persists workbench choices across nav until reset', () => {
    render(<App />);

    // On Button, 1,000 rows is inapplicable and disabled
    expect(screen.getByRole('radio', { name: '1,000 rows' })).toBeDisabled();

    // Enable Worst case + RTL + 200% zoom, navigate to Docs and back -> choices persist
    fireEvent.click(screen.getByRole('radio', { name: 'Worst case' }));
    fireEvent.click(screen.getByRole('button', { name: 'RTL' }));
    fireEvent.click(screen.getByRole('button', { name: '200% zoom' }));

    fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
    fireEvent.click(screen.getByRole('button', { name: 'Workbench' }));

    expect(screen.getByRole('radio', { name: 'Worst case' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('button', { name: 'RTL' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: '200% zoom' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // Reset restores defaults
    fireEvent.click(
      screen.getByRole('button', { name: 'Reset playground state' })
    );
    expect(screen.getByRole('radio', { name: 'Demo' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('button', { name: 'RTL' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('button', { name: '200% zoom' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    // ProgressBar Empty mode keeps rendered value and copied JSX at 0
    fireEvent.click(screen.getByRole('radio', { name: 'ProgressBar' }));
    expect(screen.getByRole('radio', { name: 'Worst case' })).toBeDisabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Empty' }));
    expect(screen.getByText(/value=\{0\}/)).toBeInTheDocument();
  });

  it('maintains >= 4.5:1 readable sidebar and selected control contrast across all 59 built-in themes', () => {
    expect(THEME_ENTRIES.length).toBe(59);
    for (const entry of THEME_ENTRIES) {
      const selected = getReadableSelectedColors(entry.theme);
      const sidebar = getReadableSidebarColors(entry.theme);
      expect(getContrastRatio(selected.fg, selected.bg)).toBeGreaterThanOrEqual(
        4.5
      );
      expect(getContrastRatio(sidebar.fg, sidebar.bg)).toBeGreaterThanOrEqual(
        4.5
      );
    }
  });

  it('handles touch swipe dismissal on tray alerts and cleans up split-pane listeners on pointercancel', () => {
    render(<App />);

    // Tray alert touch swipe right > 72px dismisses alert
    fireEvent.click(screen.getByRole('button', { name: 'Alert' }));
    const toast = document.querySelector('.pg-toast-item') as HTMLElement;
    expect(toast).toBeTruthy();

    fireEvent.pointerDown(toast, { pointerId: 1, clientX: 20, clientY: 20 });
    fireEvent.pointerCancel(toast, { pointerId: 1 });
    expect(toast.getAttribute('data-closing')).toBe('false');

    fireEvent.pointerDown(toast, { pointerId: 2, clientX: 20, clientY: 20 });
    fireEvent.pointerUp(toast, { pointerId: 2, clientX: 140, clientY: 20 });
    expect(toast.getAttribute('data-closing')).toBe('true');

    // Split pane touch drag and pointercancel cleanup
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    const splitHandle = screen.getByRole('slider', {
      name: 'Resize panes'
    });
    const splitContainer = splitHandle.parentElement as HTMLElement;
    vi.spyOn(splitContainer, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 400,
      bottom: 120,
      width: 400,
      height: 120,
      x: 0,
      y: 0,
      toJSON: () => ({})
    });

    fireEvent.pointerDown(splitHandle, { pointerId: 7, clientX: 200 });
    fireEvent.pointerMove(window, { pointerId: 7, clientX: 280 });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '70');

    // Cancel drag; subsequent pointermove must NOT change split value
    fireEvent.pointerCancel(window, { pointerId: 7 });
    fireEvent.pointerMove(window, { pointerId: 7, clientX: 100 });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '70');
  });

  it('renders distinct Tabs worst-case copy, human-readable sidebar status labels, and Show all 59 aria-pressed semantics', () => {
    render(<App />);

    // Tabs Demo vs Worst case must differ, and live .pg-stage Tab keeps native theme styling (not playground selected override)
    fireEvent.click(screen.getByRole('radio', { name: 'Tabs' }));
    const generalTab = screen.getByRole('tab', { name: 'General' });
    expect(generalTab).toBeInTheDocument();
    expect(generalTab.closest('.pg-stage')).not.toBeNull();
    expect(getComputedStyle(generalTab).backgroundColor).not.toBe(
      'rgb(6, 0, 132)'
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Worst case' }));
    expect(
      screen.getByText('General workstation settings')
    ).toBeInTheDocument();

    // Show all 59 button has aria-pressed semantics
    fireEvent.click(screen.getByRole('button', { name: 'Themes' }));
    const showAllBtn = screen.getByRole('button', { name: 'Show all 59' });
    expect(showAllBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(showAllBtn);
    expect(
      screen.getByRole('button', { name: 'Showing all (59)' })
    ).toHaveAttribute('aria-pressed', 'true');

    // Non-featured theme card Selected button exposes aria-pressed and toolbar/status use readable names
    fireEvent.change(screen.getByRole('textbox', { name: 'Search themes' }), {
      target: { value: 'Violet Dark' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByRole('button', { name: 'Selected' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    const themeSelect = screen.getByRole('combobox', {
      name: 'Select theme'
    }) as HTMLSelectElement;
    expect(themeSelect.selectedOptions[0]?.textContent).toBe('Violet Dark');
    expect(screen.getByText('Theme: Violet Dark')).toBeInTheDocument();

    // Docs install snippet includes @types/styled-components and command palette docs
    fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
    expect(
      screen.getByText(/pnpm add -D @types\/styled-components/)
    ).toBeInTheDocument();
    expect(screen.getByText('Command palette pattern')).toBeInTheDocument();
    expect(
      screen.getByText('Command palette keyboard and ARIA contract')
    ).toBeInTheDocument();
  });

  it('supports grouped results, fuzzy search highlights, nested pages with Backspace, Home/End/PageDown, and recent commands', async () => {
    render(<App />);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });

    const input = screen.getByRole('combobox', { name: 'Filter commands' });
    const listbox = screen.getByRole('listbox', { name: 'Available commands' });
    const groups = within(listbox).getAllByRole('group');
    expect(groups.length).toBeGreaterThanOrEqual(4);

    // Home / End / PageDown keyboard navigation
    fireEvent.keyDown(input, { key: 'End' });
    const endId = input.getAttribute('aria-activedescendant');
    const allOptions = within(listbox).getAllByRole('option');
    expect(endId).toBe(allOptions[allOptions.length - 1]?.id);

    fireEvent.keyDown(input, { key: 'Home' });
    expect(input.getAttribute('aria-activedescendant')).toBe(allOptions[0]?.id);

    fireEvent.keyDown(input, { key: 'PageDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(allOptions[6]?.id);

    // Drill into nested Themes page and return with Backspace on empty input
    fireEvent.click(screen.getByText('Browse all 59 themes'));
    expect(screen.getByText('C:\\Command\\Themes')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('listbox', { name: 'Available commands' })
      ).getAllByRole('option').length
    ).toBe(59);

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(screen.queryByText('C:\\Command\\Themes')).toBeNull();

    // Fuzzy search across all 59 themes from root and verify match highlight + execution
    fireEvent.change(input, { target: { value: 'vlt drk' } });
    const violetOption = screen.getByRole('option', {
      name: /Switch theme: Violet Dark/i
    });
    expect(violetOption.querySelector('mark')).not.toBeNull();
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(screen.getByText('Theme: Violet Dark')).toBeInTheDocument();

    // Reopen palette: Recent group appears at top with Violet Dark and can be cleared
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });
    const reopenedListbox = screen.getByRole('listbox', {
      name: 'Available commands'
    });
    const recentGroup = within(reopenedListbox).getByRole('group', {
      name: 'Recent'
    });
    expect(
      within(recentGroup).getByRole('option', {
        name: /Switch theme: Violet Dark/i
      })
    ).toBeInTheDocument();
    // No button inside listbox; group accessible names exclude counts/Clear
    expect(within(reopenedListbox).queryByRole('button')).toBeNull();
    expect(
      within(reopenedListbox).getByRole('group', { name: 'Views' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear recent' }));
    expect(
      within(reopenedListbox).queryByRole('group', { name: 'Recent' })
    ).toBeNull();

    // Zero-match filter keeps listbox mounted so aria-controls/aria-expanded remain valid
    const reopenedInput = screen.getByRole('combobox', {
      name: 'Filter commands'
    });
    const controlledId = reopenedInput.getAttribute('aria-controls');
    expect(controlledId).toBeTruthy();
    fireEvent.change(reopenedInput, { target: { value: 'zzzz-no-match' } });
    expect(reopenedInput).toHaveAttribute('aria-expanded', 'true');
    expect(reopenedInput.getAttribute('aria-activedescendant')).toBeNull();
    const emptyListbox = document.getElementById(controlledId as string);
    expect(emptyListbox).not.toBeNull();
    expect(emptyListbox).toHaveAttribute('role', 'listbox');
    expect(
      within(emptyListbox as HTMLElement).queryAllByRole('option')
    ).toEqual([]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'No matching commands for "zzzz-no-match".'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reset filter' }));
    expect(
      within(emptyListbox as HTMLElement).getAllByRole('option').length
    ).toBeGreaterThan(0);
    expect(reopenedInput.getAttribute('aria-activedescendant')).toBeTruthy();
  });

  it('runs custom scoped commands and nested pages in the embedded ExamplesView command palette', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    const embeddedInput = screen.getByRole('combobox', {
      name: 'Filter workspace commands'
    });

    // Fuzzy match "dfrg" finds nested "Defragment drive C:" from root
    fireEvent.change(embeddedInput, { target: { value: 'dfrg' } });
    fireEvent.keyDown(embeddedInput, { key: 'Enter' });
    expect(
      screen.getByText('Queued Disk Defragmenter for drive C:.')
    ).toBeInTheDocument();

    // Clear filter and drill into nested System utilities page
    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    fireEvent.click(screen.getByText('Open System utilities'));
    expect(screen.getByText('C:\\Command\\Utilities')).toBeInTheDocument();

    fireEvent.keyDown(embeddedInput, { key: 'Backspace' });
    expect(screen.queryByText('C:\\Command\\Utilities')).toBeNull();
  });

  it('handles workbench-only reset, embedded selection pinning, advertised shortcuts, and IME composition', async () => {
    render(<App />);

    // Switch theme and enable RTL so we can verify workbench reset preserves theme
    fireEvent.click(screen.getByRole('button', { name: 'RTL' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Select theme' }), {
      target: { value: 'tokyoDark' }
    });
    expect(screen.getByText('Theme: Tokyo Dark')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });

    const input = screen.getByRole('combobox', { name: 'Filter commands' });
    fireEvent.change(input, {
      target: { value: 'Reset all workbench settings' }
    });

    // IME composition Enter must not execute the command
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(
      screen.getByRole('combobox', { name: 'Filter commands' })
    ).toBeInTheDocument();

    // Real Enter executes workbench reset without resetting the theme
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText('Theme: Tokyo Dark')).toBeInTheDocument();
    expect(screen.getByText('Workbench settings reset.')).toBeInTheDocument();

    // Embedded palette: Alt+Shift+W shortcut runs WIN.INI and active selection stays pinned to it
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    const embeddedInput = screen.getByRole('combobox', {
      name: 'Filter workspace commands'
    });
    fireEvent.keyDown(embeddedInput, {
      key: 'W',
      altKey: true,
      shiftKey: true
    });
    expect(screen.getByText('Opened WIN.INI.')).toBeInTheDocument();

    // Pressing Enter again keeps executing WIN.INI instead of jumping to another command
    const winIniOption = screen.getByRole('option', {
      name: /Open WIN\.INI/i
    });
    expect(embeddedInput.getAttribute('aria-activedescendant')).toBe(
      winIniOption.id
    );
    fireEvent.keyDown(embeddedInput, { key: 'Enter' });
    expect(screen.getByText('Opened WIN.INI.')).toBeInTheDocument();
  });
});
