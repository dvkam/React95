import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import * as kit95 from 'kit95';

import original from '../../packages/kit95/src/common/themes/original';
import { App } from './App';
import { PresenceGroup } from './components/PresenceGroup';
import {
  DIRECTORY_PEOPLE,
  filterDirectory,
  INITIAL_PRESENCE_PEOPLE,
  type PersonRef
} from './components/shareAccessModel';
import { ShareAccessStudy } from './components/ShareAccessStudy';
import { PlaygroundTheme } from './PlaygroundTheme';
import {
  getContrastRatio,
  getReadableSelectedColors,
  getReadableSidebarColors,
  getThemeByKey,
  THEME_ENTRIES
} from './themes';

function renderWithTheme(ui: React.ReactElement) {
  return render(<PlaygroundTheme theme={original}>{ui}</PlaygroundTheme>);
}

function flushRaf() {
  return new Promise<void>(resolve => {
    window.requestAnimationFrame(() => resolve());
  });
}

const STYLES_SOURCE =
  readFileSync(resolve(import.meta.dirname, 'styles.css'), 'utf8') +
  readFileSync(
    resolve(
      import.meta.dirname,
      '../../internal/renderers/src/TokenField/TokenField.css'
    ),
    'utf8'
  );

function getDeclaredRuleProperty(
  selector: string,
  property: string
): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `${escaped}\\s*\\{[^}]*${property}:\\s*([^;\\n]+)`,
    'g'
  );
  let found: string | null = null;
  for (const match of STYLES_SOURCE.matchAll(pattern)) {
    const value = match[1];
    if (value !== undefined) {
      found = value.trim();
    }
  }
  return found;
}

function getOverlayZIndex(element: Element, selector: string): number {
  const computed = Number(window.getComputedStyle(element).zIndex);
  if (!Number.isNaN(computed)) {
    return computed;
  }
  const declared = getDeclaredRuleProperty(selector, 'z-index');
  return declared ? Number(declared) : Number.NaN;
}

describe('Share access study (TokenField and PresenceGroup)', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn<() => void>();
  });

  it('ignores stale directory responses when "sa" resolves after "sam"', async () => {
    const resolvers = new Map<string, (people: PersonRef[]) => void>();
    const directoryLookup = (q: string) =>
      new Promise<PersonRef[]>(resolve => {
        resolvers.set(q, resolve);
      });

    renderWithTheme(<ShareAccessStudy directoryLookup={directoryLookup} />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'sa' } });
    fireEvent.change(input, { target: { value: 'sam' } });

    // Resolve newer "sam" first
    await act(async () => {
      resolvers.get('sam')?.(filterDirectory('sam'));
      await Promise.resolve();
    });

    const listbox = screen.getByRole('listbox', {
      name: 'Directory suggestions'
    });
    expect(within(listbox).getByText('Sam Bell')).toBeInTheDocument();
    expect(within(listbox).queryByText('Sara Chen')).not.toBeInTheDocument();

    // Now resolve stale "sa" (which includes Sara Chen)
    await act(async () => {
      resolvers.get('sa')?.(filterDirectory('sa'));
      await Promise.resolve();
    });

    // Stale response must not replace "sam" suggestions
    expect(within(listbox).getByText('Sam Bell')).toBeInTheDocument();
    expect(within(listbox).queryByText('Sara Chen')).not.toBeInTheDocument();

    // Pressing ArrowDown + Enter adds Sam Lee / Sam Bell from "sam", never Sara Chen
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const activeId = input.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    expect(activeId ? document.getElementById(activeId) : null).not.toBeNull();
  });

  it('leaves Enter to the IME during Japanese composition without adding or submitting', () => {
    const onSubmit = vi.fn();
    renderWithTheme(
      <form onSubmit={onSubmit}>
        <ShareAccessStudy />
      </form>
    );

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'sam' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });

    const committedBefore = within(
      screen.getByRole('list', { name: 'People to add' })
    ).getAllByRole('listitem').length;

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    fireEvent.compositionEnd(input);

    const committedAfter = within(
      screen.getByRole('list', { name: 'People to add' })
    ).getAllByRole('listitem').length;

    expect(committedAfter).toBe(committedBefore);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not close the Share access modal on Escape during IME composition', async () => {
    renderWithTheme(<ShareAccessStudy />);

    const opener = screen.getByRole('button', { name: 'Open as modal dialog' });
    opener.focus();
    fireEvent.click(opener);
    await act(async () => {
      await flushRaf();
    });

    const dialog = screen.getByRole('dialog', { name: 'Share access' });
    const input = within(dialog).getByRole('combobox', {
      name: 'Find a person'
    });

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: 'Escape', keyCode: 229 });
    fireEvent.compositionEnd(input);

    expect(
      screen.getByRole('dialog', { name: 'Share access' })
    ).toBeInTheDocument();
  });

  it('closes popup on first Escape preserving draft, and closes modal on second Escape', async () => {
    renderWithTheme(<ShareAccessStudy />);

    const opener = screen.getByRole('button', { name: 'Open as modal dialog' });
    opener.focus();
    fireEvent.click(opener);
    await act(async () => {
      await flushRaf();
    });

    const dialog = screen.getByRole('dialog', { name: 'Share access' });
    const input = within(dialog).getByRole('combobox', {
      name: 'Find a person'
    });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'sam' } });
    expect(
      within(dialog).getByRole('listbox', { name: 'Directory suggestions' })
    ).toBeInTheDocument();

    // First Escape closes popup only and keeps draft text
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(
      within(dialog).queryByRole('listbox', { name: 'Directory suggestions' })
    ).not.toBeInTheDocument();
    expect(input).toHaveValue('sam');
    expect(
      screen.getByRole('dialog', { name: 'Share access' })
    ).toBeInTheDocument();

    // Second Escape closes the modal dialog and restores focus to opener
    fireEvent.keyDown(input, { key: 'Escape' });
    await act(async () => {
      await flushRaf();
    });
    expect(
      screen.queryByRole('dialog', { name: 'Share access' })
    ).not.toBeInTheDocument();
    expect(document.activeElement).toBe(opener);
  });

  it('does not silently accept highlighted person on Tab or blur', () => {
    renderWithTheme(<ShareAccessStudy />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Sam Bell' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Tab' });
    fireEvent.blur(input);

    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    const committed = screen.getByRole('list', { name: 'People to add' });
    expect(within(committed).queryByText('Sam Bell')).not.toBeInTheDocument();
  });

  it('supports Backspace focus-then-remove and recovers focus to next, previous, then input', () => {
    renderWithTheme(<ShareAccessStudy />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    // Add Sam Bell and Marta Nowak so we have [Jo Lin, Sam Bell, Marta Nowak]
    for (const name of ['Sam Bell', 'Marta Nowak']) {
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: name } });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
    }

    // Backspace in nonempty input does not jump to Remove
    input.focus();
    fireEvent.change(input, { target: { value: 'x' } });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(document.activeElement).toBe(input);

    // Backspace in empty input focuses last Remove button without removing
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'Backspace' });
    const removeMarta = screen.getByRole('button', {
      name: 'Remove Marta Nowak'
    });
    expect(document.activeElement).toBe(removeMarta);

    // Remove middle item (Sam Bell) -> focuses next (Marta Nowak)
    const removeSam = screen.getByRole('button', { name: 'Remove Sam Bell' });
    fireEvent.click(removeSam);
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Remove Marta Nowak' })
    );

    // Remove last item (Marta Nowak) -> focuses previous (Jo Lin)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Marta Nowak' }));
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Remove Jo Lin' })
    );

    // Remove final item (Jo Lin) -> focuses input
    fireEvent.click(screen.getByRole('button', { name: 'Remove Jo Lin' }));
    expect(document.activeElement).toBe(input);
  });

  it('disambiguates people sharing a name, keeps Retry outside listbox, and handles Already added', () => {
    renderWithTheme(<ShareAccessStudy />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Sam Lee' } });

    const listbox = screen.getByRole('listbox', {
      name: 'Directory suggestions'
    });
    // No buttons belong inside listbox options
    expect(within(listbox).queryAllByRole('button')).toHaveLength(0);

    const options = within(listbox).getAllByRole('option');
    expect(options).toHaveLength(2);
    const firstOption = options[0];
    const secondOption = options[1];
    expect(firstOption).toBeDefined();
    expect(secondOption).toBeDefined();
    if (!firstOption || !secondOption) return;

    // Sam Lee (Design) is already in Current access
    expect(firstOption).toHaveAttribute('aria-disabled', 'true');
    expect(within(firstOption).getByText('Already added')).toBeInTheDocument();
    // Sam Lee (Legal) is distinct and selectable
    expect(secondOption).not.toHaveAttribute('aria-disabled', 'true');
    expect(within(secondOption).getByText('Legal')).toBeInTheDocument();

    // Clicking already-added person does not duplicate
    fireEvent.click(firstOption);
    const committed = screen.getByRole('list', { name: 'People to add' });
    expect(within(committed).queryByText('Sam Lee')).not.toBeInTheDocument();

    // Clicking Legal Sam Lee adds them
    fireEvent.click(secondOption);
    expect(within(committed).getByText('Sam Lee')).toBeInTheDocument();

    // Simulate directory failure -> Retry button is outside listbox
    fireEvent.click(
      screen.getByRole('button', { name: 'Simulate directory failure' })
    );
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/Directory unavailable/i).length
    ).toBeGreaterThanOrEqual(1);
    const retryBtn = screen.getByRole('button', { name: 'Retry' });
    expect(retryBtn.closest('[role="listbox"]')).toBeNull();

    // Clicking Retry recovers directory
    fireEvent.click(retryBtn);
    expect(
      screen.getByRole('listbox', { name: 'Directory suggestions' })
    ).toBeInTheDocument();
  });

  it('handles partial invite failure, recovers without resending successes, and isolates permission edits', () => {
    renderWithTheme(<ShareAccessStudy />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    // Draft starts with Jo Lin; add Sam Bell
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Sam Bell' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Arm partial invite failure
    fireEvent.click(
      screen.getByRole('button', { name: 'Simulate partial invite failure' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Send invite' }));

    // Jo Lin moved to Current access; Sam Bell stayed in draft with failure reason
    const accessList = screen.getByRole('list', { name: 'Current access' });
    expect(within(accessList).getByText('Jo Lin')).toBeInTheDocument();
    expect(within(accessList).queryByText('Sam Bell')).not.toBeInTheDocument();

    const pendingList = screen.getByRole('list', { name: 'People to add' });
    expect(within(pendingList).queryByText('Jo Lin')).not.toBeInTheDocument();
    expect(within(pendingList).getByText('Sam Bell')).toBeInTheDocument();
    expect(
      within(pendingList).getByText(/Could not deliver invite to sam\.bell/i)
    ).toBeInTheDocument();

    // Existing permission change has its own confirmation flow and does not send pending invites
    fireEvent.click(
      screen.getByRole('button', { name: 'Change permission for Sam Lee' })
    );
    const editSelect = screen.getByLabelText('New permission for Sam Lee');
    fireEvent.change(editSelect, { target: { value: 'Can view' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm change' }));

    // Sam Bell is still pending, untouched by permission change
    expect(
      within(screen.getByRole('list', { name: 'People to add' })).getByText(
        'Sam Bell'
      )
    ).toBeInTheDocument();

    // Retry Send invite -> Sam Bell succeeds, Jo Lin is not duplicated
    fireEvent.click(screen.getByRole('button', { name: 'Send invite' }));
    expect(within(accessList).getAllByText('Jo Lin')).toHaveLength(1);
    expect(within(accessList).getByText('Sam Bell')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send invite' })).toBeDisabled();
  });

  it('resets directory suggestions when clearing the draft while a delayed search is pending', async () => {
    const resolvers = new Map<string, (people: PersonRef[]) => void>();
    const directoryLookup = (q: string) =>
      new Promise<PersonRef[]>(resolve => {
        resolvers.set(q, resolve);
      });

    renderWithTheme(<ShareAccessStudy directoryLookup={directoryLookup} />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'sam' } });

    // Clear draft while "sam" response is still in flight
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
    expect(input).toHaveValue('');

    // Resolve empty-query lookup first, then let stale "sam" arrive late
    await act(async () => {
      resolvers.get('')?.(filterDirectory(''));
      resolvers.get('sam')?.(filterDirectory('sam'));
      await Promise.resolve();
    });

    fireEvent.focus(input);
    const listbox = screen.getByRole('listbox', {
      name: 'Directory suggestions'
    });
    expect(within(listbox).getByText('Marta Nowak')).toBeInTheDocument();
    expect(within(listbox).getByText('Sam Bell')).toBeInTheDocument();
  });

  it('moves focus to permission select, recovers focus on Remove access, and disambiguates duplicate Sam Lee names', async () => {
    renderWithTheme(<ShareAccessStudy />);

    const input = screen.getByRole('combobox', { name: 'Find a person' });
    // Invite the second Sam Lee (Legal) along with initial Jo Lin
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'sam.lee.legal' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Send invite' }));

    // Both Sam Lee accounts now have distinct edit control names
    const changeDesignBtn = screen.getByRole('button', {
      name: 'Change permission for Sam Lee (Design, sam.lee@example.org)'
    });
    const changeLegalBtn = screen.getByRole('button', {
      name: 'Change permission for Sam Lee (Legal, sam.lee.legal@example.org)'
    });
    expect(changeDesignBtn).toBeInTheDocument();
    expect(changeLegalBtn).toBeInTheDocument();

    // Opening permission editor moves focus to the new permission selector
    act(() => changeDesignBtn.focus());
    fireEvent.click(changeDesignBtn);
    await act(async () => {
      await flushRaf();
    });
    const editSelect = screen.getByLabelText(
      'New permission for Sam Lee (Design, sam.lee@example.org)'
    );
    expect(document.activeElement).toBe(editSelect);

    // Removing Sam Lee (Design) moves focus to neighboring Change button (Jo Lin)
    fireEvent.click(screen.getByRole('button', { name: 'Remove access' }));
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Change permission for Jo Lin' })
    );

    // Remove remaining editable entries -> focus falls back to Find a person
    fireEvent.click(
      screen.getByRole('button', { name: 'Change permission for Jo Lin' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove access' }));
    await act(async () => {
      await flushRaf();
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Change permission for Sam Lee' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove access' }));
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).toBe(input);
  });

  it('yields focus trap and stacking layer to Command Palette (Ctrl+K) and Theme token inspector drawer while preserving Share draft', async () => {
    render(<App />);

    // Switch to Examples view
    fireEvent.click(screen.getByRole('button', { name: 'Examples' }));

    // Enable 320px narrow mode and open Share access as modal
    fireEvent.click(
      await screen.findByRole('button', { name: 'Narrow (320px)' })
    );
    const openModalBtn = screen.getByRole('button', {
      name: 'Open as modal dialog'
    });
    openModalBtn.focus();
    fireEvent.click(openModalBtn);
    await act(async () => {
      await flushRaf();
    });

    const shareDialog = screen.getByRole('dialog', { name: 'Share access' });
    const shareBackdrop = shareDialog.closest('.pg-share-backdrop');
    expect(shareBackdrop).not.toBeNull();
    expect(
      within(shareDialog).getByRole('button', { name: 'Close share access' })
    ).toBeInTheDocument();
    expect(
      within(shareDialog).getByRole('button', { name: 'Send invite' })
    ).toBeInTheDocument();

    // Add a draft recipient to confirm draft preservation across overlays
    const shareInput = within(shareDialog).getByRole('combobox', {
      name: 'Find a person'
    });
    fireEvent.focus(shareInput);
    fireEvent.change(shareInput, { target: { value: 'sam.bell' } });
    fireEvent.keyDown(shareInput, { key: 'ArrowDown' });
    fireEvent.keyDown(shareInput, { key: 'Enter' });
    expect(
      within(
        within(shareDialog).getByRole('list', { name: 'People to add' })
      ).getByText('Sam Bell')
    ).toBeInTheDocument();

    const send = within(shareDialog).getByRole('button', {
      name: 'Send invite'
    });
    send.focus();
    expect(send).toHaveFocus();

    // Open Command Palette via Ctrl+K on top of Share access modal
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await act(async () => {
      await flushRaf();
    });

    const cmdkDialog = screen.getByRole('dialog', { name: /Run \/ Command/i });
    const cmdkBackdrop = cmdkDialog.closest('.pg-backdrop');
    expect(cmdkBackdrop).not.toBeNull();
    expect(
      getOverlayZIndex(
        cmdkBackdrop as Element,
        ".pg-backdrop[data-kind='cmdk']"
      )
    ).toBeGreaterThan(
      getOverlayZIndex(shareBackdrop as Element, '.pg-share-backdrop')
    );
    expect(cmdkDialog.contains(document.activeElement)).toBe(true);

    // Tab stays trapped inside the topmost dialog (Command Palette), not Share access
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(cmdkDialog.contains(document.activeElement)).toBe(true);
    expect(shareDialog.contains(document.activeElement)).toBe(false);

    // Run "Open Theme token inspector" from Command Palette
    const cmdkInput = within(cmdkDialog).getByRole('combobox', {
      name: 'Filter commands'
    });
    fireEvent.change(cmdkInput, { target: { value: 'Theme token inspector' } });
    fireEvent.keyDown(cmdkInput, { key: 'Enter' });
    await act(async () => {
      await flushRaf();
    });

    // Inspector drawer is now visible ABOVE the Share modal and owns focus
    const inspectorDialog = screen.getByRole('dialog', {
      name: /Theme token inspector/i
    });
    const drawerBackdrop = inspectorDialog.closest('.pg-drawer-backdrop');
    expect(drawerBackdrop).not.toBeNull();
    expect(
      getOverlayZIndex(drawerBackdrop as Element, '.pg-drawer-backdrop')
    ).toBeGreaterThan(
      getOverlayZIndex(shareBackdrop as Element, '.pg-share-backdrop')
    );
    expect(inspectorDialog.contains(document.activeElement)).toBe(true);

    // Tab stays inside the Inspector drawer while Share modal is underneath
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(inspectorDialog.contains(document.activeElement)).toBe(true);
    expect(shareDialog.contains(document.activeElement)).toBe(false);

    fireEvent.keyDown(document, { key: 'Escape', isComposing: true });
    expect(inspectorDialog).toBeInTheDocument();

    // Close Inspector drawer -> Share modal stays open with draft preserved and regains focus
    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => {
      await flushRaf();
    });

    expect(
      screen.queryByRole('dialog', { name: /Theme token inspector/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: 'Share access' })
    ).toBeInTheDocument();
    expect(
      within(
        within(shareDialog).getByRole('list', { name: 'People to add' })
      ).getByText('Sam Bell')
    ).toBeInTheDocument();
    expect(send).toHaveFocus();
  });

  it('overlays suggestions without shifting layout on blur and restores focus + Escape after Send invite disables', async () => {
    expect(
      getDeclaredRuleProperty('.kit95-token-field__listbox', 'position')
    ).toBe('absolute');
    expect(
      getDeclaredRuleProperty('.kit95-token-field__feedback', 'position')
    ).toBe('absolute');

    renderWithTheme(<ShareAccessStudy />);

    const openModalBtn = screen.getByRole('button', {
      name: 'Open as modal dialog'
    });
    openModalBtn.focus();
    fireEvent.click(openModalBtn);
    await act(async () => {
      await flushRaf();
    });

    const dialog = screen.getByRole('dialog', { name: 'Share access' });
    const input = within(dialog).getByRole('combobox', {
      name: 'Find a person'
    });

    // Search "sam" so suggestions popup is open, then click Send invite once
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'sam' } });
    expect(
      within(dialog).getByRole('listbox', { name: 'Directory suggestions' })
    ).toBeInTheDocument();

    const sendBtn = within(dialog).getByRole('button', { name: 'Send invite' });
    fireEvent.mouseDown(sendBtn);
    fireEvent.blur(input, { relatedTarget: sendBtn });
    act(() => sendBtn.focus());
    fireEvent.mouseUp(sendBtn);
    fireEvent.click(sendBtn);
    await act(async () => {
      await flushRaf();
    });

    // Send invite is now disabled, focus moved inside the modal (not document.body)
    expect(sendBtn).toBeDisabled();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);

    // Pressing Escape immediately closes Share access without needing Tab
    fireEvent.keyDown(document.activeElement ?? document, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Share access' })
    ).not.toBeInTheDocument();
  });

  it('handles PresenceGroup initials, broken avatars, disconnect, empty refresh, and shrink focus safety', () => {
    const onRefresh = vi.fn(() => ({
      connection: 'connected' as const,
      count: 0,
      lastUpdated: '14:26'
    }));

    const { rerender } = renderWithTheme(
      <PresenceGroup
        people={INITIAL_PRESENCE_PEOPLE}
        connection='connected'
        lastUpdated='14:22'
        maxVisible={2}
        hasRefreshed
        onRefresh={onRefresh}
      />
    );

    // Broken avatar on Jo Lin falls back to initials JL (decorative aria-hidden)
    const img = document.querySelector<HTMLImageElement>(
      '.kit95-presence-group img'
    );
    expect(img).not.toBeNull();
    if (img) {
      fireEvent.error(img);
    }
    expect(document.querySelector('.kit95-presence-group img')).toBeNull();

    // Expand disclosure ("3 more" -> "Show fewer")
    const disclosureBtn = screen.getByRole('button', { name: '3 more' });
    expect(disclosureBtn).toHaveAttribute('aria-expanded', 'false');
    disclosureBtn.focus();
    fireEvent.click(disclosureBtn);
    expect(screen.getByRole('button', { name: 'Show fewer' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );

    // Identical initials (Ada Perez + Alan Park -> both AP) remain distinct by full name
    expect(screen.getByText('Ada Perez')).toBeInTheDocument();
    expect(screen.getByText('Alan Park')).toBeInTheDocument();

    // Roster shrinks from 5 -> 1 while disclosure button is focused: focus moves to labelled roster
    const showFewerBtn = screen.getByRole('button', { name: 'Show fewer' });
    const firstPerson = INITIAL_PRESENCE_PEOPLE[0];
    expect(firstPerson).toBeDefined();
    if (!firstPerson) return;
    showFewerBtn.focus();
    rerender(
      <PlaygroundTheme theme={original}>
        <PresenceGroup
          people={[firstPerson]}
          connection='connected'
          lastUpdated='14:22'
          maxVisible={2}
          hasRefreshed
          onRefresh={onRefresh}
        />
      </PlaygroundTheme>
    );
    expect(
      screen.queryByRole('button', { name: 'Show fewer' })
    ).not.toBeInTheDocument();
    const rosterRegion = screen.getByRole('region', { name: 'Working here' });
    expect(document.activeElement).toBe(rosterRegion);

    // Reconnecting shows Status unknown with last-confirmed time, never Offline or Read only
    rerender(
      <PlaygroundTheme theme={original}>
        <PresenceGroup
          people={INITIAL_PRESENCE_PEOPLE}
          connection='reconnecting'
          lastUpdated='14:22'
          maxVisible={2}
          hasRefreshed
          onRefresh={onRefresh}
        />
      </PlaygroundTheme>
    );
    expect(screen.getByText(/Status unknown/i)).toBeInTheDocument();
    expect(screen.getByText(/Last confirmed 14:22/i)).toBeInTheDocument();
    expect(screen.queryByText(/Offline/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Read only/i)).not.toBeInTheDocument();

    // Empty roster only claims "Only you are here" after a confirmed refresh
    rerender(
      <PlaygroundTheme theme={original}>
        <PresenceGroup
          people={[]}
          connection='connected'
          lastUpdated='14:25'
          maxVisible={2}
          hasRefreshed={false}
          onRefresh={onRefresh}
        />
      </PlaygroundTheme>
    );
    expect(screen.queryByText('Only you are here')).not.toBeInTheDocument();

    rerender(
      <PlaygroundTheme theme={original}>
        <PresenceGroup
          people={[]}
          connection='connected'
          lastUpdated='14:26'
          maxVisible={2}
          hasRefreshed
          onRefresh={onRefresh}
        />
      </PlaygroundTheme>
    );
    expect(screen.getByText('Only you are here')).toBeInTheDocument();

    // User-requested refresh announces a single total
    fireEvent.click(screen.getByRole('button', { name: 'Refresh presence' }));
    expect(
      screen.getByText('Presence refreshed. Only you are here.')
    ).toBeInTheDocument();
  });

  it('meets contrast targets on fixture themes and all 59 built-in themes', () => {
    for (const fixtureKey of [
      'original',
      'tokyoDark',
      'highContrast'
    ] as const) {
      const theme = getThemeByKey(fixtureKey);
      const selected = getReadableSelectedColors(theme);
      const field = getReadableSidebarColors(theme);
      expect(getContrastRatio(selected.fg, selected.bg)).toBeGreaterThanOrEqual(
        4.5
      );
      expect(getContrastRatio(field.fg, field.bg)).toBeGreaterThanOrEqual(4.5);
    }

    for (const entry of THEME_ENTRIES) {
      const selected = getReadableSelectedColors(entry.theme);
      const field = getReadableSidebarColors(entry.theme);
      expect(getContrastRatio(selected.fg, selected.bg)).toBeGreaterThanOrEqual(
        4.5
      );
      expect(getContrastRatio(field.fg, field.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('uses the public directory and presence controls', () => {
    expect(kit95.TokenField).toBeDefined();
    expect(kit95.PresenceGroup).toBe(PresenceGroup);
  });

  it('keeps DIRECTORY_PEOPLE IDs unique', () => {
    const ids = new Set(DIRECTORY_PEOPLE.map(p => p.id));
    expect(ids.size).toBe(DIRECTORY_PEOPLE.length);
  });
});
