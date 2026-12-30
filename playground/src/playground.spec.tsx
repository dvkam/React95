import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import * as kit95 from 'kit95';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { transformWithOxc } from 'vite';

import original from '../../packages/kit95/src/common/themes/original';
import { App } from './App';
import { PlaygroundTheme } from './PlaygroundTheme';
import {
  buildAppSetupSnippet,
  buildComponentJsxSnippet,
  buildDocsSetupSnippet,
  buildManyOptions,
  DEMO_OPTIONS,
  SELECT_ARIA_LABEL,
  SELECT_MENU_MAX_HEIGHT,
  SELECT_WIDTH,
  TEXT_INPUT_ARIA_LABEL,
  TEXT_INPUT_MULTILINE_ARIA_LABEL,
  WORST_OPTIONS
} from './snippets';
import {
  getContrastRatio,
  getReadableSelectedColors,
  getReadableSidebarColors,
  THEME_ENTRIES
} from './themes';
import { COMMAND_PALETTE_SNIPPET } from './views/commandExample';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const styleText = readFileSync(join(import.meta.dirname, 'styles.css'), 'utf8');

async function compileSnippetToComponent<T = React.ComponentType>(
  source: string,
  exportName = 'Example'
): Promise<T> {
  const transformed = await transformWithOxc(source, 'snippet.tsx', {
    jsx: { runtime: 'automatic' }
  });
  const rewritten = transformed.code
    .replace(
      /import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/g,
      (_match, specifiers: string, pkg: string) => {
        const mapped = specifiers
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
          .map(s => s.replace(/\s+as\s+/, ': '))
          .join(', ');
        return `const { ${mapped} } = __deps[${JSON.stringify(pkg)}];`;
      }
    )
    .replace(
      new RegExp(`export\\s+function\\s+${exportName}\\b`),
      `function ${exportName}`
    );

  return runInNewContext(
    `(() => {\n${rewritten}\nreturn ${exportName};\n})()`,
    {
      window,
      document,
      HTMLElement,
      __deps: {
        react: React,
        'react/jsx-runtime': jsxRuntime,
        kit95
      }
    }
  ) as T;
}

async function openExamples() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));
    await vi.dynamicImportSettled();
  });
}

async function flushRaf() {
  return new Promise<void>(resolve => {
    window.requestAnimationFrame(() => resolve());
  });
}

describe('Kit95 Playground regressions', () => {
  let scrollIntoViewMock: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    scrollIntoViewMock = vi.fn<() => void>();
    Element.prototype.scrollIntoView = scrollIntoViewMock;
    Element.prototype.scrollTo = vi.fn<() => void>();
  });

  describe('Transfer Desk retry status', () => {
    function finishRetry() {
      // Commit the transport result before the delayed batch announcement.
      act(() => {
        vi.advanceTimersByTime(1040);
      });
      act(() => {
        vi.advanceTimersByTime(160);
      });
    }

    beforeEach(async () => {
      vi.useFakeTimers();
      render(<App />);
      await openExamples();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      { verifyFail: false, outcome: 'uploaded', count: '3 of 3 uploaded' },
      { verifyFail: true, outcome: 'failed', count: '2 of 3 uploaded' }
    ])(
      'shows $outcome and announces the result only in Transfers',
      ({ verifyFail, outcome, count }) => {
        if (verifyFail) {
          fireEvent.click(screen.getByText('Verify fail'));
        }
        const bar = document.querySelector<HTMLElement>('.pg-statusbar');
        const desk = document.querySelector<HTMLElement>('.td-study-shell');
        if (!bar || !desk) {
          throw new Error('Missing status bar or Transfer Desk');
        }
        const announcer = within(bar).getByRole('status');
        const queue = within(desk).getByRole('status');
        expect(bar).not.toHaveAttribute('aria-live');
        expect(bar).not.toHaveAttribute('role', 'status');
        expect(announcer).toHaveAttribute('aria-live', 'polite');
        expect(queue).toHaveAttribute('aria-live', 'polite');

        const observer = new MutationObserver(vi.fn());
        observer.observe(bar, { attributeFilter: ['role', 'aria-live'] });
        for (const region of [announcer, queue]) {
          observer.observe(region, {
            subtree: true,
            attributeFilter: ['role', 'aria-live'],
            childList: true,
            characterData: true
          });
        }
        function liveChanges() {
          return observer.takeRecords().map(record => {
            if (record.type === 'attributes') return record.attributeName;
            const region = announcer.contains(record.target) ? 'bar' : 'queue';
            const text =
              record.type === 'characterData'
                ? record.target.textContent
                : Array.from(record.addedNodes, node => node.textContent).join(
                    ''
                  );
            return [region, text];
          });
        }

        fireEvent.click(screen.getByRole('button', { name: 'Retry map.png' }));
        expect(liveChanges()).toEqual([['bar', 'Retrying map.png.']]);

        finishRetry();

        expect(bar).toHaveTextContent(`map.png ${outcome}.`);
        expect(screen.getByText(count)).toBeInTheDocument();
        expect(liveChanges()).toEqual([
          ['bar', ''],
          ['queue', expect.stringContaining(`map.png ${outcome}. ${count}.`)]
        ]);

        fireEvent.click(
          screen.getByRole('button', { name: 'Close transfers' })
        );
        expect(liveChanges()).toEqual([
          ['bar', 'Transfers window hidden. Queue retained in background.']
        ]);
        expect(within(bar).getByRole('status')).toBe(announcer);
        observer.disconnect();
      }
    );

    it('keeps a newer playground status when the retry finishes', () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry map.png' }));
      fireEvent.click(screen.getByRole('button', { name: 'Tokyo Dark' }));
      finishRetry();

      expect(screen.getByText('All files uploaded')).toBeInTheDocument();
      expect(
        screen.getByText('Theme switched to Tokyo Dark.')
      ).toBeInTheDocument();
      expect(
        screen.getByText('map.png uploaded. 3 of 3 uploaded.')
      ).toBeInTheDocument();
    });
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
    await openExamples();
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
    await openExamples();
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

  it('leaves palette shortcuts and Escape to the input method', async () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true, isComposing: true });
    expect(
      screen.queryByRole('combobox', { name: 'Filter commands' })
    ).toBeNull();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });
    const input = screen.getByRole('combobox', { name: 'Filter commands' });
    const canceled = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true
    });
    input.addEventListener('keydown', event => event.preventDefault(), {
      once: true
    });
    fireEvent(input, canceled);
    expect(input).toHaveFocus();
    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    fireEvent.keyDown(input, { key: 'Escape', keyCode: 229 });
    expect(input).toHaveFocus();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(
      screen.queryByRole('combobox', { name: 'Filter commands' })
    ).toBeNull();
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
    await openExamples();
    const openPaletteBtn = screen.getByRole('button', {
      name: 'Open Run / Command'
    });
    openPaletteBtn.focus();
    fireEvent.click(openPaletteBtn);
    await act(async () => {
      await flushRaf();
    });
    fireEvent.click(screen.getByText('Open Theme studio'));
    await screen.findByRole('heading', { name: 'Theme studio' });
    await act(async () => {
      await flushRaf();
    });
    expect(
      screen.getByRole('heading', { name: 'Theme studio' })
    ).toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
  });

  describe('Component catalog', () => {
    function openCatalog() {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: 'Catalog' }));
      return screen.getByRole('table', { name: 'Component catalog' });
    }

    it('opens the FilterBar example and moves focus to it', async () => {
      const table = openCatalog();
      fireEvent.click(
        within(table).getByRole('button', { name: 'Open FilterBar example' })
      );
      const panel = await screen.findByRole('group', {
        name: /Sync conflicts with FilterBar/
      });
      await act(flushRaf);
      expect(panel).toHaveFocus();
    });

    it('opens the VersionCompare example and moves focus to it', async () => {
      const table = openCatalog();
      fireEvent.click(
        within(table).getByRole('button', {
          name: 'Open VersionCompare example'
        })
      );
      const panel = await screen.findByRole('group', {
        name: /Sync conflicts with FilterBar/
      });
      await act(flushRaf);
      expect(panel).toHaveFocus();
    });

    it('opens the TokenField example and moves focus to it', async () => {
      const table = openCatalog();
      fireEvent.click(
        within(table).getByRole('button', { name: 'Open TokenField example' })
      );
      const panel = await screen.findByRole('group', {
        name: /Share access with TokenField/
      });
      await act(flushRaf);
      expect(panel).toHaveFocus();
    });

    it('opens the PresenceGroup example and moves focus to it', async () => {
      const table = openCatalog();
      fireEvent.click(
        within(table).getByRole('button', {
          name: 'Open PresenceGroup example'
        })
      );
      const panel = await screen.findByRole('group', {
        name: /Share access with TokenField/
      });
      await act(flushRaf);
      expect(panel).toHaveFocus();
    });

    it('uses native sort buttons and exposes only the active sort direction', () => {
      const table = openCatalog();
      const catalog = within(table);
      const component = catalog.getByRole('columnheader', {
        name: 'Component'
      });
      const sort = within(component).getByRole('button', { name: 'Component' });
      const firstCell = () => table.querySelector('tbody tr td');
      expect(sort.tagName).toBe('BUTTON');
      expect(component).toHaveAttribute('aria-sort', 'ascending');
      expect(firstCell()).toHaveTextContent('AppBar');
      sort.focus();
      fireEvent.click(sort);
      expect(sort).toHaveFocus();
      expect(component).toHaveAttribute('aria-sort', 'descending');
      expect(firstCell()).toHaveTextContent('Window');

      for (const name of ['Group', 'Keyboard']) {
        const header = catalog.getByRole('columnheader', { name });
        fireEvent.click(within(header).getByRole('button', { name }));
        expect(header).toHaveAttribute('aria-sort', 'ascending');
        expect(table.querySelectorAll('[aria-sort]')).toHaveLength(1);
      }
      expect(catalog.queryByRole('button', { name: 'Key props' })).toBeNull();
    });

    it('returns focus from the inspector and moves it to the selected workbench', async () => {
      const catalog = within(openCatalog());
      const inspect = catalog.getByRole('button', { name: 'Inspect AppBar' });
      fireEvent.click(inspect);
      await act(flushRaf);
      expect(
        screen.getByRole('button', { name: 'Close drawer' })
      ).toHaveFocus();
      fireEvent.keyDown(window, { key: 'Escape' });
      await act(flushRaf);
      expect(inspect).toHaveFocus();

      fireEvent.click(
        catalog.getByRole('button', { name: 'Open TextInput in workbench' })
      );
      expect(
        screen.getByRole('heading', { name: 'Component workbench' })
      ).toHaveFocus();
      expect(screen.getByRole('radio', { name: 'TextInput' })).toHaveAttribute(
        'aria-checked',
        'true'
      );
    });
  });

  it('syncs Empty ProgressBar value/snippet, disables inapplicable stress modes, and persists workbench choices across nav until reset', async () => {
    render(<App />);

    // On Button, 1,000 rows is inapplicable and disabled
    expect(screen.getByRole('radio', { name: '1,000 rows' })).toBeDisabled();

    // Enable Worst case + RTL + 200% zoom, navigate to Docs and back -> choices persist
    fireEvent.click(screen.getByRole('radio', { name: 'Worst case' }));
    fireEvent.click(screen.getByRole('button', { name: 'RTL' }));
    fireEvent.click(screen.getByRole('button', { name: '200% zoom' }));

    fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
    await screen.findByRole('heading', { name: 'Docs and setup' });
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
    expect(
      screen.getByRole('progressbar', { name: 'Copying files' })
    ).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText(/aria-label="Copying files"/)).toBeInTheDocument();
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

  it('handles touch swipe dismissal on tray alerts and cleans up split-pane listeners on pointercancel', async () => {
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
    await openExamples();
    const splitHandle = screen.getByRole('separator', {
      name: 'Resize message list'
    });
    expect(splitHandle).toHaveAttribute(
      'aria-controls',
      screen.getByRole('group', { name: 'Messages' }).id
    );
    const canceledEnd = new KeyboardEvent('keydown', {
      key: 'End',
      bubbles: true,
      cancelable: true
    });
    canceledEnd.preventDefault();
    fireEvent(splitHandle, canceledEnd);
    fireEvent.keyDown(splitHandle, { key: 'End', isComposing: true });
    fireEvent.keyDown(splitHandle, { key: 'End', keyCode: 229 });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '44');
    fireEvent.keyDown(splitHandle, { key: 'End' });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '80');
    fireEvent.keyDown(splitHandle, { key: 'Home' });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '20');
    const shrink = screen.getByRole('button', { name: 'Shrink list' });
    expect(shrink).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(shrink);
    expect(splitHandle).toHaveAttribute('aria-valuenow', '20');
    fireEvent.click(screen.getByRole('button', { name: 'Reset panes' }));
    expect(splitHandle).toHaveAttribute('aria-valuetext', '44%');
    fireEvent.click(screen.getByRole('button', { name: 'Train times' }));
    expect(screen.getByText('From Luis')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Shrink list' }));
    expect(splitHandle).toHaveAttribute('aria-valuenow', '40');
    fireEvent.click(screen.getByRole('button', { name: 'Grow list' }));
    expect(splitHandle).toHaveAttribute('aria-valuenow', '44');
    splitHandle.style.direction = 'rtl';
    fireEvent.keyDown(splitHandle, { key: 'ArrowLeft' });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '48');
    splitHandle.style.direction = '';
    const splitContainer = splitHandle.parentElement as HTMLElement;
    Object.defineProperty(splitContainer, 'clientWidth', { value: 424 });
    Object.defineProperty(splitHandle, 'offsetWidth', { value: 24 });

    // Simulated pointers lack a native capture target in jsdom.
    const capture = vi
      .spyOn(splitHandle, 'setPointerCapture')
      .mockImplementation(() => {});
    fireEvent.pointerDown(splitHandle, {
      pointerId: 7,
      isPrimary: true,
      button: 0,
      clientX: 200
    });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '48');
    expect(capture).toHaveBeenCalledWith(7);
    capture.mockRestore();
    fireEvent.pointerMove(window, { pointerId: 3, clientX: 360 });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '48');
    fireEvent.pointerMove(window, { pointerId: 7, clientX: 288 });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '70');

    // Cancel drag; subsequent pointermove must NOT change split value
    fireEvent.pointerCancel(window, { pointerId: 7 });
    fireEvent.pointerMove(window, { pointerId: 7, clientX: 100 });
    expect(splitHandle).toHaveAttribute('aria-valuenow', '70');
  });

  it('renders distinct Tabs worst-case copy, human-readable sidebar status labels, and Show all 59 aria-pressed semantics', async () => {
    render(<App />);

    // Tabs Demo vs Worst case must differ, and live .pg-stage Tab keeps native theme styling (not playground selected override)
    fireEvent.click(screen.getByRole('radio', { name: 'Tabs' }));
    const generalTab = screen.getByRole('tab', { name: 'General' });
    expect(generalTab).toBeInTheDocument();
    expect(generalTab.closest('.pg-stage')).not.toBeNull();
    expect(getComputedStyle(generalTab).backgroundColor).not.toBe(
      'rgb(0, 0, 128)'
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Worst case' }));
    expect(
      screen.getByText('General workstation settings')
    ).toBeInTheDocument();

    // Show all 59 button has aria-pressed semantics
    fireEvent.click(screen.getByRole('button', { name: 'Themes' }));
    await screen.findByRole('heading', { name: 'Theme studio' });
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
    const themeSelect = screen.getByRole<HTMLSelectElement>('combobox', {
      name: 'Select theme'
    });
    expect(themeSelect.selectedOptions[0]?.textContent).toBe('Violet Dark');
    expect(screen.getByText('Theme: Violet Dark')).toBeInTheDocument();

    // Docs use the selected theme stylesheet and show the command palette pattern.
    fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
    await screen.findByRole('heading', { name: 'Docs and setup' });
    expect(
      screen.getByText(/pnpm add .*react@19 react-dom@19/)
    ).toHaveTextContent('pnpm run pack:kit kit95 ../candidates');
    expect(
      screen.getByText(/import 'kit95\/themes\/violetDark\.css'/)
    ).toBeInTheDocument();
    expect(screen.getByText('Command palette pattern')).toBeInTheDocument();
    expect(
      screen.getByText('Command palette keyboard and ARIA contract')
    ).toBeInTheDocument();
  });

  it('scopes every palette to the playground, including readable sidebar and selection colors', () => {
    const view = (theme: typeof original) => (
      <PlaygroundTheme theme={theme}>
        <span>Preview</span>
      </PlaygroundTheme>
    );
    const { rerender } = render(view(original));
    const host = screen.getByText('Preview').parentElement;
    if (!host) throw new Error('Missing theme scope');
    for (const { theme } of THEME_ENTRIES) {
      rerender(view(theme));
      const selected = getReadableSelectedColors(theme);
      const sidebar = getReadableSidebarColors(theme);
      expect(host.dataset['kit95Theme']).toBe(theme.name);
      const tokens = {
        ...kit95.themeToCssVariables(theme),
        '--pg-selected-bg': selected.bg,
        '--pg-selected-fg': selected.fg,
        '--pg-sidebar-bg': sidebar.bg,
        '--pg-sidebar-fg': sidebar.fg
      };
      for (const [key, value] of Object.entries(tokens))
        expect(host.style.getPropertyValue(key)).toBe(value);
    }
    expect(
      document.documentElement.style.getPropertyValue('--kit95-material')
    ).toBe('');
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

  it('runs custom scoped commands and nested pages in the embedded ExamplesView command palette', async () => {
    render(<App />);

    await openExamples();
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
    await openExamples();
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

  it('synchronizes Select JSX snippet with selection, props, and all stress modes', () => {
    const writeText = vi
      .fn<(text: string) => Promise<void>>()
      .mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });

    render(<App />);
    fireEvent.click(screen.getByRole('radio', { name: 'Select' }));

    const getCode = () =>
      document.querySelector('.pg-code-box')?.textContent ?? '';
    const stage = screen.getByTestId('workbench-stage');

    // Demo mode defaults match live preview width (240) and menuMaxHeight (160)
    expect(getCode()).toContain(`width={${SELECT_WIDTH}}`);
    expect(getCode()).toContain(`menuMaxHeight={${SELECT_MENU_MAX_HEIGHT}}`);
    expect(getCode()).toContain('useState<string>("win95")');
    expect(getCode()).toContain('Windows 95');
    expect(getCode()).not.toContain('width={220}');

    // Change Select selection in Demo mode -> snippet updates selected value
    const selectOption = (name: string) => {
      const option = screen.getByRole('option', { name });
      fireEvent.mouseEnter(option);
      fireEvent.click(option);
    };
    const selectTrigger = within(stage).getByRole('button', {
      name: 'Workbench select'
    });
    fireEvent.mouseDown(selectTrigger);
    selectOption('Windows 98');
    expect(getCode()).toContain('useState<string>("win98")');

    // Toggle variant="flat" and disabled -> snippet reflects both props
    const propControls = screen
      .getByText('Prop controls')
      .closest('fieldset') as HTMLElement;
    fireEvent.change(within(propControls).getByRole('combobox'), {
      target: { value: 'flat' }
    });
    expect(getCode()).toContain('variant="flat"');

    const disabledCheckbox = within(propControls).getByRole('checkbox', {
      name: 'disabled'
    });
    fireEvent.click(disabledCheckbox);
    expect(getCode()).toContain('\n      disabled\n');
    fireEvent.click(disabledCheckbox);
    expect(getCode()).not.toContain('\n      disabled\n');

    // Worst case mode -> long options and effective value long-1, then select long-2
    const [firstWorst, secondWorst] = WORST_OPTIONS;
    if (!firstWorst || !secondWorst) {
      throw new Error('Expected WORST_OPTIONS to contain at least two options');
    }
    fireEvent.click(screen.getByRole('radio', { name: 'Worst case' }));
    expect(getCode()).toContain(firstWorst.value);
    expect(getCode()).toContain(firstWorst.label);
    expect(getCode()).toContain('useState<string>("long-1")');

    fireEvent.mouseDown(
      within(stage).getByRole('button', { name: 'Workbench select' })
    );
    selectOption(secondWorst.label);
    expect(getCode()).toContain('useState<string>("long-2")');

    // Empty mode -> empty typed options array, disabled, empty value, safe to interact with
    fireEvent.click(screen.getByRole('radio', { name: 'Empty' }));
    const emptyCode = getCode();
    expect(emptyCode).toContain(
      'const options: Array<{ value: string; label: string }> = [];'
    );
    expect(emptyCode).toContain('useState<string>("")');
    expect(emptyCode).toContain('\n      disabled\n');

    const emptyTrigger = within(stage).getByRole('button', {
      name: 'Workbench select'
    });
    expect(emptyTrigger).toHaveAttribute('aria-disabled', 'true');
    fireEvent.mouseDown(emptyTrigger);
    fireEvent.keyDown(emptyTrigger, { key: 'ArrowDown' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith(emptyCode);

    // 1,000 rows mode -> deterministic Array.from helper instead of 1,000 literals
    fireEvent.click(screen.getByRole('radio', { name: '1,000 rows' }));
    const manyCode = getCode();
    expect(manyCode).toContain('Array.from({ length: 1000 }');
    expect(manyCode).toContain('useState<string>("item-1")');
    expect(manyCode).not.toContain('item-999');

    fireEvent.mouseDown(
      within(stage).getByRole('button', { name: 'Workbench select' })
    );
    selectOption('Option 3');
    expect(getCode()).toContain('useState<string>("item-3")');
  });

  it('synchronizes Tabs, Checkbox/Radio, TextInput, and App setup snippets with workbench state', () => {
    render(<App />);
    const getCode = () =>
      document.querySelector('.pg-code-box')?.textContent ?? '';
    const stage = screen.getByTestId('workbench-stage');

    // Tabs: activeTab, rows, and worst-case copy
    fireEvent.click(screen.getByRole('radio', { name: 'Tabs' }));
    expect(getCode()).toContain('useState<number>(0)');
    fireEvent.click(within(stage).getByRole('tab', { name: 'Network' }));
    expect(getCode()).toContain('useState<number>(2)');

    fireEvent.click(screen.getByRole('radio', { name: 'Worst case' }));
    expect(getCode()).toContain('General workstation settings');
    expect(getCode()).toContain('Long worst-case network configuration');

    const tabsControls = screen
      .getByText('Prop controls')
      .closest('fieldset') as HTMLElement;
    fireEvent.change(within(tabsControls).getByRole('combobox'), {
      target: { value: '2' }
    });
    expect(getCode()).toContain('rows={2}');

    // Checkbox / Radio: checked state, radio mode, and label parity
    fireEvent.click(screen.getByRole('radio', { name: 'Checkbox / Radio' }));
    expect(getCode()).toContain('useState(true)');
    expect(getCode()).toContain('useState("standard")');
    expect(getCode()).toContain(
      'Synchronize all local environment variables across workstation profiles'
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Demo' }));
    expect(getCode()).toContain('label="Enable startup sound"');

    fireEvent.click(
      within(stage).getByRole('checkbox', { name: 'Enable startup sound' })
    );
    expect(getCode()).toContain('useState(false)');

    fireEvent.click(within(stage).getByRole('radio', { name: 'Compact' }));
    expect(getCode()).toContain('useState("compact")');

    // TextInput: placeholder and escaped user input
    fireEvent.click(screen.getByRole('radio', { name: 'TextInput' }));
    expect(getCode()).toContain('placeholder="Type text..."');
    fireEvent.change(
      within(stage).getByRole('textbox', { name: 'Workbench text input' }),
      { target: { value: 'C:\\Temp\\"quoted"' } }
    );
    expect(getCode()).toContain(
      `useState(${JSON.stringify('C:\\Temp\\"quoted"')})`
    );

    // App setup: reflects selected theme and public package import
    fireEvent.change(screen.getByRole('combobox', { name: 'Select theme' }), {
      target: { value: 'tokyoDark' }
    });
    fireEvent.click(screen.getByRole('tab', { name: 'App setup' }));
    expect(getCode()).toContain("import 'kit95/themes/tokyoDark.css';");
    expect(getCode()).toContain("import 'kit95/controls.css';");
    expect(getCode()).toContain("import 'kit95/reset.css';");
  });

  it('generates strict TypeScript-compilable snippets for every component, stress mode, and setup tab', () => {
    const manyOptions = buildManyOptions();
    const snippets: Record<string, string> = {
      'button-demo.tsx': buildComponentJsxSnippet({
        activeComponent: 'button',
        variant: 'raised',
        size: 'lg',
        primary: true,
        active: false,
        disabled: false,
        fullWidth: true,
        label: 'Save <settings> & {apply}'
      }),
      'button-many.tsx': buildComponentJsxSnippet({
        activeComponent: 'button',
        variant: 'default',
        size: 'md',
        primary: false,
        active: false,
        disabled: false,
        fullWidth: false,
        label: 'Apply changes (3 clicks)',
        stress: 'many',
        clicks: 3
      }),
      'text-input-single.tsx': buildComponentJsxSnippet({
        activeComponent: 'textInput',
        variant: 'default',
        multiline: false,
        fullWidth: true,
        disabled: false,
        value: 'C:\\WINDOWS\\"SYSTEM32"'
      }),
      'text-input-multiline.tsx': buildComponentJsxSnippet({
        activeComponent: 'textInput',
        variant: 'flat',
        multiline: true,
        fullWidth: false,
        disabled: true,
        value: ''
      }),
      'select-demo.tsx': buildComponentJsxSnippet({
        activeComponent: 'select',
        variant: 'default',
        disabled: false,
        stress: 'demo',
        options: DEMO_OPTIONS,
        value: 'win98'
      }),
      'select-worst.tsx': buildComponentJsxSnippet({
        activeComponent: 'select',
        variant: 'flat',
        disabled: false,
        stress: 'worst',
        options: WORST_OPTIONS,
        value: 'long-2'
      }),
      'select-empty.tsx': buildComponentJsxSnippet({
        activeComponent: 'select',
        variant: 'default',
        disabled: false,
        stress: 'empty',
        options: [],
        value: ''
      }),
      'Example.tsx': buildComponentJsxSnippet({
        activeComponent: 'select',
        variant: 'default',
        disabled: false,
        stress: 'many',
        options: manyOptions,
        value: 'item-42'
      }),
      'progress-bar.tsx': buildComponentJsxSnippet({
        activeComponent: 'progressBar',
        variant: 'tile',
        value: 0,
        hideValue: true
      }),
      'tabs-worst.tsx': buildComponentJsxSnippet({
        activeComponent: 'tabs',
        rows: 2,
        activeTab: 2,
        stress: 'worst'
      }),
      'choice-worst.tsx': buildComponentJsxSnippet({
        activeComponent: 'choice',
        variant: 'flat',
        disabled: false,
        checked: false,
        indeterminate: true,
        radioValue: 'compact',
        checkboxLabel: 'Enable "quoted" & <audio>'
      }),
      'docs.tsx': buildDocsSetupSnippet('violetDark'),
      'app-setup.tsx': buildAppSetupSnippet('select', 'tokyoDark'),
      'command-palette.tsx': COMMAND_PALETTE_SNIPPET
    };

    const tempDir = mkdtempSync(join(tmpdir(), 'kit95-snippets-'));
    try {
      for (const [filename, content] of Object.entries(snippets)) {
        writeFileSync(join(tempDir, filename), content, 'utf8');
      }
      const tsconfigPath = join(tempDir, 'tsconfig.json');
      writeFileSync(
        tsconfigPath,
        JSON.stringify(
          {
            compilerOptions: {
              target: 'ES2026',
              lib: ['ES2026', 'DOM', 'DOM.Iterable'],
              module: 'ESNext',
              moduleResolution: 'bundler',
              jsx: 'react-jsx',
              strict: true,
              noUnusedLocals: true,
              noUnusedParameters: true,
              noFallthroughCasesInSwitch: true,
              noImplicitReturns: true,
              noUncheckedIndexedAccess: true,
              isolatedModules: true,
              verbatimModuleSyntax: true,
              erasableSyntaxOnly: true,
              skipLibCheck: true,
              noEmit: true,
              typeRoots: [join(REPO_ROOT, 'node_modules/@types')],
              paths: {
                kit95: [join(REPO_ROOT, 'packages/kit95/src/index.ts')],
                react: [join(REPO_ROOT, 'node_modules/@types/react')],
                'react/*': [join(REPO_ROOT, 'node_modules/@types/react/*')]
              }
            },
            include: [
              './*.tsx',
              join(REPO_ROOT, 'internal/renderers/types/**/*.d.ts'),
              join(REPO_ROOT, 'node_modules/vite/client.d.ts')
            ]
          },
          null,
          2
        ),
        'utf8'
      );

      const tscJs = join(REPO_ROOT, 'node_modules/typescript/bin/tsc');
      let output = '';
      try {
        output = execFileSync(
          process.execPath,
          [tscJs, '--noEmit', '-p', tsconfigPath],
          {
            cwd: REPO_ROOT,
            stdio: 'pipe',
            encoding: 'utf8'
          }
        );
      } catch (err) {
        const execErr = err as { stdout?: string; stderr?: string };
        throw new Error(
          `tsc failed:\n${execErr.stdout ?? ''}\n${execErr.stderr ?? ''}`
        );
      }
      expect(output.trim()).toBe('');
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('renders copied Select, Tabs, and Choice examples with behavior matching the preview', async () => {
    const manyOptions = buildManyOptions();

    // 1. Select 1,000 rows snippet renders with initial value and supports selection
    const SelectManyExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'select',
        variant: 'default',
        disabled: false,
        stress: 'many',
        options: manyOptions,
        value: 'item-3'
      })
    );
    const { unmount: unmountMany } = render(
      <PlaygroundTheme theme={original}>
        <SelectManyExample />
      </PlaygroundTheme>
    );
    const manyTrigger = screen.getByRole('button', {
      name: SELECT_ARIA_LABEL
    });
    expect(manyTrigger).toHaveTextContent('Option 3');
    fireEvent.mouseDown(manyTrigger);
    const option5 = screen.getByRole('option', { name: 'Option 5' });
    fireEvent.mouseEnter(option5);
    fireEvent.click(option5);
    expect(manyTrigger).toHaveTextContent('Option 5');
    unmountMany();

    // 2. Select Empty snippet renders disabled with accessible name and safe to interact with
    const SelectEmptyExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'select',
        variant: 'default',
        disabled: false,
        stress: 'empty',
        options: [],
        value: ''
      })
    );
    const { unmount: unmountEmpty } = render(
      <PlaygroundTheme theme={original}>
        <SelectEmptyExample />
      </PlaygroundTheme>
    );
    const emptyTrigger = screen.getByRole('button', {
      name: SELECT_ARIA_LABEL
    });
    expect(emptyTrigger).toHaveAttribute('aria-disabled', 'true');
    fireEvent.mouseDown(emptyTrigger);
    expect(screen.queryByRole('listbox')).toBeNull();
    unmountEmpty();

    // 3. TextInput single-line & multiline snippets preserve preview accessible names
    const TextInputSingleExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'textInput',
        variant: 'default',
        multiline: false,
        fullWidth: true,
        disabled: false,
        value: 'hello'
      })
    );
    const { unmount: unmountSingleInput } = render(
      <PlaygroundTheme theme={original}>
        <TextInputSingleExample />
      </PlaygroundTheme>
    );
    const singleInput = screen.getByRole<HTMLInputElement>('textbox', {
      name: TEXT_INPUT_ARIA_LABEL
    });
    expect(singleInput.value).toBe('hello');
    fireEvent.change(singleInput, { target: { value: 'updated' } });
    expect(singleInput.value).toBe('updated');
    unmountSingleInput();

    const TextInputMultiExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'textInput',
        variant: 'flat',
        multiline: true,
        fullWidth: true,
        disabled: false,
        value: 'line 1'
      })
    );
    const { unmount: unmountMultiInput } = render(
      <PlaygroundTheme theme={original}>
        <TextInputMultiExample />
      </PlaygroundTheme>
    );
    const multiInput = screen.getByRole<HTMLTextAreaElement>('textbox', {
      name: TEXT_INPUT_MULTILINE_ARIA_LABEL
    });
    expect(multiInput.value).toBe('line 1');
    unmountMultiInput();

    // 4. Button 1,000 rows snippet initializes counter from preview count and increments on click
    const ButtonManyExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'button',
        variant: 'default',
        size: 'md',
        primary: false,
        active: false,
        disabled: false,
        fullWidth: false,
        label: 'Apply changes (3 clicks)',
        stress: 'many',
        clicks: 3
      })
    );
    const { unmount: unmountButtonMany } = render(
      <PlaygroundTheme theme={original}>
        <ButtonManyExample />
      </PlaygroundTheme>
    );
    const counterButton = screen.getByRole('button', {
      name: 'Apply changes (3 clicks)'
    });
    fireEvent.click(counterButton);
    expect(counterButton).toHaveTextContent('Apply changes (4 clicks)');
    unmountButtonMany();

    // 3. Tabs snippet renders with activeTab=2 and switches panels on click
    const TabsExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'tabs',
        rows: 2,
        activeTab: 2,
        stress: 'demo'
      })
    );
    const { unmount: unmountTabs } = render(
      <PlaygroundTheme theme={original}>
        <TabsExample />
      </PlaygroundTheme>
    );
    expect(screen.getByRole('tab', { name: 'Network' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(
      screen.getByText(
        'Primary adapter: TCP/IP enabled. DNS and gateway settings active.'
      )
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Sounds' }));
    expect(
      screen.getByText(
        'System audio scheme: Windows Default. Startup chime enabled.'
      )
    ).toBeInTheDocument();
    unmountTabs();

    // 4. Choice snippet renders with checked=false, mode="compact", and toggles interactively
    const ChoiceExample = await compileSnippetToComponent(
      buildComponentJsxSnippet({
        activeComponent: 'choice',
        variant: 'default',
        disabled: false,
        checked: false,
        indeterminate: false,
        radioValue: 'compact',
        checkboxLabel: 'Enable startup sound'
      })
    );
    const { unmount: unmountChoice } = render(
      <PlaygroundTheme theme={original}>
        <ChoiceExample />
      </PlaygroundTheme>
    );
    const checkbox = screen.getByRole('checkbox', {
      name: 'Enable startup sound'
    });
    expect(checkbox).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Compact' })).toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    unmountChoice();
  });
  it('matches the Docs copied command palette example to the documented keyboard and ARIA contract', async () => {
    let copiedSnippet = '';
    const writeText = vi.fn<(text: string) => Promise<void>>(async text => {
      copiedSnippet = text;
      return Promise.resolve();
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText }
    });

    const { unmount: unmountApp } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
    await screen.findByRole('heading', { name: 'Docs and setup' });

    const patternFieldset = screen
      .getByText('Command palette pattern')
      .closest('fieldset') as HTMLElement;
    fireEvent.click(
      within(patternFieldset).getByRole('button', { name: 'Copy' })
    );
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(copiedSnippet).toBe(COMMAND_PALETTE_SNIPPET);
    unmountApp();

    const QuickCommand = await compileSnippetToComponent<
      React.ComponentType<{ onRun: (id: string) => void }>
    >(copiedSnippet, 'QuickCommand');

    const ran: string[] = [];
    const { unmount } = render(
      <PlaygroundTheme theme={original}>
        <button type='button'>Trigger</button>
        <QuickCommand onRun={id => ran.push(id)} />
      </PlaygroundTheme>
    );

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();

    // Polite live region stays mounted while closed so opening produces an update
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('');

    // Hidden alertdialog, display:none ancestor wrapper, and closed <dialog role="alertdialog"> do not block Ctrl+K
    const hiddenAlert = document.createElement('div');
    hiddenAlert.setAttribute('role', 'alertdialog');
    hiddenAlert.hidden = true;
    document.body.appendChild(hiddenAlert);

    const closedDialogAlert = document.createElement('dialog');
    closedDialogAlert.setAttribute('role', 'alertdialog');
    document.body.appendChild(closedDialogAlert);

    const hiddenWrapper = document.createElement('div');
    hiddenWrapper.style.display = 'none';
    const wrappedAlert = document.createElement('div');
    wrappedAlert.setAttribute('role', 'alertdialog');
    const wrappedAlertBtn = document.createElement('button');
    wrappedAlertBtn.type = 'button';
    wrappedAlertBtn.textContent = 'Confirm wrapped alert';
    wrappedAlert.appendChild(wrappedAlertBtn);
    hiddenWrapper.appendChild(wrappedAlert);
    document.body.appendChild(hiddenWrapper);

    // Visible blocking alertdialog suppresses Ctrl+K
    const alertEl = document.createElement('div');
    alertEl.setAttribute('role', 'alertdialog');
    document.body.appendChild(alertEl);
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    alertEl.remove();

    // Ctrl+K opens dialog in 0ms while hidden/closed/display:none-wrapped alerts remain mounted
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const dialog = screen.getByRole('dialog');
    const input = within(dialog).getByRole('combobox', {
      name: 'Filter commands'
    });
    expect(document.activeElement).toBe(input);
    hiddenAlert.remove();
    closedDialogAlert.remove();

    // Grouped listbox and visible active selection
    const listbox = within(dialog).getByRole('listbox', { name: 'Commands' });
    const groups = within(listbox).getAllByRole('group');
    expect(groups.length).toBe(3);
    const options = within(listbox).getAllByRole('option');
    expect(options.length).toBe(7);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[0]?.style.background).toBeTruthy();
    expect(options[0]?.style.color).toBeTruthy();
    expect(options[0]?.style.fontWeight).toBe('700');
    expect(options[1]?.style.background).toBe('');

    // Polite live region announces count and active option on open
    expect(status).toHaveTextContent(
      /7 commands\. Open Workbench, Views, 1 of 7/
    );

    // Navigation: Down, Up, End, Home, PageDown, PageUp + scrollIntoView
    scrollIntoViewMock.mockClear();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1]?.id);
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]?.style.background).toBeTruthy();
    expect(document.activeElement).toBe(input);
    expect(scrollIntoViewMock).toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'End' });
    expect(input.getAttribute('aria-activedescendant')).toBe(
      options[options.length - 1]?.id
    );
    expect(status).toHaveTextContent(/7 of 7/);

    fireEvent.keyDown(input, { key: 'Home' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]?.id);

    // Shift+End preserves filter text selection instead of jumping the list
    fireEvent.keyDown(input, { key: 'End', shiftKey: true });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]?.id);

    fireEvent.keyDown(input, { key: 'PageDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[4]?.id);

    fireEvent.keyDown(input, { key: 'PageUp' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]?.id);

    // Nested directory via Enter and return via Backspace on empty input
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toContain(
      'browse-themes'
    );
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(within(dialog).getByText('C:\\Command\\themes')).toBeInTheDocument();
    expect(within(listbox).getAllByRole('option').length).toBe(4);
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(within(dialog).queryByText('C:\\Command\\themes')).toBeNull();
    expect(within(listbox).getAllByRole('option').length).toBe(7);
    expect(document.activeElement).toBe(input);

    // Zero-match filter keeps listbox mounted and announces 0 commands
    fireEvent.change(input, { target: { value: 'zzzz-no-match' } });
    expect(within(dialog).getByRole('listbox')).toBeInTheDocument();
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    expect(status).toHaveTextContent('0 commands. No matching commands.');
    fireEvent.change(input, { target: { value: '' } });

    // Alert opened over active palette keeps Tab focus and receives Escape without closing palette
    const overlayAlert = document.createElement('div');
    overlayAlert.setAttribute('role', 'alertdialog');
    const alertBtn = document.createElement('button');
    alertBtn.type = 'button';
    alertBtn.textContent = 'Confirm alert';
    overlayAlert.appendChild(alertBtn);
    document.body.appendChild(overlayAlert);

    let alertEscapes = 0;
    overlayAlert.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        alertEscapes += 1;
      }
    });
    alertBtn.focus();
    const tabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true
    });
    alertBtn.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(alertBtn);

    fireEvent.keyDown(alertBtn, { key: 'Escape' });
    expect(alertEscapes).toBe(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    overlayAlert.remove();

    // Tab traps inside dialog (including from clicked scroll frame) and Escape from Close restores focus
    // while the display:none alert wrapper remains mounted
    const scrollFrame = listbox.parentElement as HTMLElement;
    scrollFrame.focus();
    const closeBtn = within(dialog).getByRole('button', { name: 'Close' });
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);
    input.focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(input);
    closeBtn.focus();
    fireEvent.keyDown(closeBtn, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Reopen while display:none wrapper is mounted, then show the wrapper and verify alert takes priority
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const reopenedInput = screen.getByRole('combobox', {
      name: 'Filter commands'
    });
    hiddenWrapper.style.display = 'block';
    let wrappedAlertEscapes = 0;
    wrappedAlert.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        wrappedAlertEscapes += 1;
      }
    });
    wrappedAlertBtn.focus();
    const wrappedTabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true
    });
    wrappedAlertBtn.dispatchEvent(wrappedTabEvent);
    expect(wrappedTabEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(wrappedAlertBtn);
    fireEvent.keyDown(wrappedAlertBtn, { key: 'Escape' });
    expect(wrappedAlertEscapes).toBe(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Hide wrapper again, run a command with Enter, verify callback + close + focus restore
    hiddenWrapper.style.display = 'none';
    reopenedInput.focus();
    fireEvent.keyDown(reopenedInput, { key: 'Enter' });
    expect(ran).toEqual(['open-workbench']);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Showing the wrapper while closed blocks Ctrl+K from reopening the palette
    hiddenWrapper.style.display = 'block';
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).toBeNull();
    hiddenWrapper.remove();

    unmount();
  });

  it('uses concise search hints and narrow-screen wrapping styles for modal and embedded command palettes', async () => {
    render(<App />);

    // Modal command palette
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });
    const modalDialog = screen.getByRole('dialog');
    const modalInput = within(modalDialog).getByRole<HTMLInputElement>(
      'combobox',
      {
        name: 'Filter commands'
      }
    );
    expect(modalInput.placeholder).toBe(
      'Filter views, components, or themes...'
    );
    expect(modalDialog.querySelector('.pg-cmdk-content')).not.toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });

    // Embedded command palette in Examples view
    await openExamples();
    const embeddedInput = screen.getByRole<HTMLInputElement>('combobox', {
      name: 'Filter workspace commands'
    });
    expect(embeddedInput.placeholder).toBe(
      'Filter files, utilities, or dfrg...'
    );
    expect(
      document.querySelector('.pg-cmdk-embedded .pg-cmdk-content')
    ).not.toBeNull();

    // Narrow-screen CSS wraps option rows, labels, and nested titles instead of clipping them
    expect(styleText).toMatch(
      /@media\s*\(max-width:\s*860px\)\s*\{[\s\S]*?\.pg-cmdk-window\s+\.pg-window-title\s*\{[^}]*white-space:\s*normal/
    );
    expect(styleText).toMatch(
      /@media\s*\(max-width:\s*860px\)\s*\{[\s\S]*?\.pg-cmdk-option\s*\{[^}]*flex-wrap:\s*wrap/
    );
    expect(styleText).toMatch(
      /@media\s*\(max-width:\s*860px\)\s*\{[\s\S]*?\.pg-cmdk-option-label\s*\{[^}]*white-space:\s*normal/
    );
  });

  it('keeps the taskbar window button single-line and prevents tray wrapping on narrow screens', () => {
    render(<App />);

    expect(document.querySelector('.pg-taskbar-toolbar')).not.toBeNull();
    expect(document.querySelector('.pg-taskbar-left')).not.toBeNull();
    expect(document.querySelector('.pg-taskbar-start')).not.toBeNull();
    expect(
      document.querySelector('.pg-taskbar-window-btn .pg-taskbar-window-label')
    ).toHaveTextContent('Kit95 Playground');
    expect(
      document.querySelector('.pg-taskbar-tray .pg-taskbar-tray-btn')
    ).toHaveTextContent('Alerts: 0');
    expect(
      document.querySelector('.pg-taskbar-tray .pg-taskbar-clock')
    ).not.toBeNull();

    expect(styleText).toMatch(
      /\.pg-taskbar-window-label\s*\{[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/
    );
    expect(styleText).toMatch(
      /\.pg-taskbar-tray\s*\{[^}]*flex-shrink:\s*0[^}]*white-space:\s*nowrap/
    );
    expect(styleText).toMatch(
      /@media\s*\(max-width:\s*860px\)\s*\{[\s\S]*?\.pg-taskbar-tray\s*\{[^}]*padding:\s*3px 6px/
    );
  });
});
