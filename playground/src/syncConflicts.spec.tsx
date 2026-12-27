import { act, fireEvent, render, screen, within } from '@testing-library/react';
import * as react95 from 'react95';
import { ThemeProvider } from 'styled-components';
import highContrast from '../../src/common/themes/highContrast';
import original from '../../src/common/themes/original';
import tokyoDark from '../../src/common/themes/tokyoDark';
import {
  SyncConflictsStudy,
  type SyncConflictsQueryResolver
} from './components/SyncConflictsStudy';
import { VersionCompare } from './components/VersionCompare';
import {
  applyFilters,
  type ConflictFile,
  POSTER_LOCAL_SVG,
  POSTER_SHARED_V7_SVG
} from './components/syncConflictsModel';
import { PlaygroundGlobalStyles } from './styles';
import { getContrastRatio, getReadableSelectedColors } from './themes';

function flushRaf() {
  return new Promise<void>(resolve => {
    window.requestAnimationFrame(() => resolve());
  });
}

function renderStudy(
  props: Partial<React.ComponentProps<typeof SyncConflictsStudy>> = {},
  theme = original
) {
  return render(
    <ThemeProvider theme={theme}>
      <PlaygroundGlobalStyles />
      <SyncConflictsStudy theme={theme} {...props} />
    </ThemeProvider>
  );
}

describe('Sync conflicts study (FilterBar and VersionCompare)', () => {
  it('enforces the proposal public API gate (example only, no root exports)', () => {
    expect('FilterBar' in react95).toBe(false);
    expect('VersionCompare' in react95).toBe(false);
  });

  it('keeps selected row colors above 4.5:1 across original, tokyoDark, and highContrast', () => {
    for (const fixture of [original, tokyoDark, highContrast]) {
      const pair = getReadableSelectedColors(fixture);
      expect(getContrastRatio(pair.fg, pair.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('FilterBar: supports Escape to cancel draft, Apply to add, Clear all, and zero-match state', () => {
    renderStudy();

    // Default filter is State · Needs a decision (2 of 4 files)
    const initialChip = screen.getByRole('button', {
      name: 'State, Needs a decision, remove filter'
    });
    expect(initialChip).toBeInTheDocument();
    expect(screen.getByText('2 of 4 files')).toBeInTheDocument();

    // Open Add filter disclosure and press Escape -> closes and restores focus to Add filter
    const addBtn = screen.getByRole('button', { name: 'Add filter…' });
    fireEvent.click(addBtn);
    const fieldSelect = screen.getByLabelText('Field');
    expect(document.activeElement).toBe(fieldSelect);

    fireEvent.keyDown(fieldSelect, { key: 'Escape' });
    expect(screen.queryByLabelText('Field')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(addBtn);

    // Add Owner = Sam Lee while State = Needs a decision -> 0 matches
    fireEvent.click(addBtn);
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'owner' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'Sam Lee' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getByText('0 of 4 files')).toBeInTheDocument();
    expect(
      screen.getByText('No files match the current filters.')
    ).toBeInTheDocument();
    // Filters remain editable
    expect(
      screen.getByRole('button', { name: 'Owner, Sam Lee, remove filter' })
    ).toBeInTheDocument();

    // Clear all returns focus to Add filter… and shows unfiltered count
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(document.activeElement).toBe(addBtn);
    expect(screen.getByText('4 files')).toBeInTheDocument();
  });

  it('FilterBar: removing a filter while Add filter form is open does not steal focus back to Field', () => {
    renderStudy();

    const addBtn = screen.getByRole('button', { name: 'Add filter…' });
    fireEvent.click(addBtn);
    expect(document.activeElement).toBe(screen.getByLabelText('Field'));

    // Removing the active filter while the popover is open must move focus to Add filter…, not Field
    fireEvent.click(
      screen.getByRole('button', {
        name: 'State, Needs a decision, remove filter'
      })
    );
    expect(document.activeElement).toBe(addBtn);
  });

  it('FilterBar: removing a middle filter while two async requests are pending preserves focus and ignores stale response', async () => {
    const pendingResolvers: Array<{
      reqId: number;
      resolve: (files: ConflictFile[]) => void;
      result: ConflictFile[];
    }> = [];

    const queryResolver: SyncConflictsQueryResolver = (
      files,
      filters,
      reqId
    ) => {
      const result = applyFilters(files, filters);
      return new Promise<ConflictFile[]>(resolve => {
        pendingResolvers.push({ reqId, resolve, result });
      });
    };

    renderStudy({ queryResolver });

    const addBtn = screen.getByRole('button', { name: 'Add filter…' });

    // Add filter 2 (Owner = Me)
    fireEvent.click(addBtn);
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'owner' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'Me' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    // Add filter 3 (Type = Image) — now we have 3 chips and 2 pending requests!
    fireEvent.click(addBtn);
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'type' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'image' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(screen.getByText(/Updating…/)).toBeInTheDocument();

    // Remove the middle filter (Owner · Me) while requests 1 and 2 are still pending
    const middleChip = screen.getByRole('button', {
      name: 'Owner, Me, remove filter'
    });
    middleChip.focus();
    fireEvent.click(middleChip);

    // Focus must move immediately to the next criterion at the same position (Type · Image)
    const nextChip = screen.getByRole('button', {
      name: 'Type, Image, remove filter'
    });
    expect(document.activeElement).toBe(nextChip);

    // Resolve the newest request (req 3: State=needs_decision & Type=image -> 1 file: poster.png) FIRST
    const latest = pendingResolvers[pendingResolvers.length - 1];
    expect(latest).toBeDefined();
    await act(async () => {
      latest?.resolve(latest.result);
    });
    expect(screen.getByText('1 of 4 files')).toBeInTheDocument();
    expect(document.activeElement).toBe(nextChip);

    // Now resolve the earlier stale request (req 1) AFTER the newest one — must be ignored!
    const stale = pendingResolvers[0];
    expect(stale).toBeDefined();
    await act(async () => {
      stale?.resolve(stale.result);
    });
    expect(screen.getByText('1 of 4 files')).toBeInTheDocument();
    expect(document.activeElement).toBe(nextChip);
  });

  it('VersionCompare: supports tap endpoints, 5% steps, range valuetext, Describe changes, RTL, and works without preview drag', () => {
    const onRevealChange = vi.fn();
    const { rerender } = render(
      <ThemeProvider theme={original}>
        <PlaygroundGlobalStyles />
        <VersionCompare
          before={{
            label: 'My copy',
            src: POSTER_LOCAL_SVG,
            alt: 'Local poster',
            width: 640,
            height: 480
          }}
          after={{
            label: 'Shared copy',
            src: POSTER_SHARED_V7_SVG,
            alt: 'Shared poster',
            width: 640,
            height: 480
          }}
          description='Shared copy changes the price from 10 EUR to 12 EUR and removes the date.'
          reveal={60}
          onRevealChange={onRevealChange}
          disablePreviewDrag
        />
      </ThemeProvider>
    );

    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute(
      'aria-valuetext',
      '60% my copy, 40% shared copy'
    );

    // Step buttons adjust by 5 percentage points
    fireEvent.click(
      screen.getByRole('button', { name: 'Increase my copy reveal by 5%' })
    );
    expect(onRevealChange).toHaveBeenLastCalledWith(65);

    fireEvent.click(
      screen.getByRole('button', { name: 'Decrease my copy reveal by 5%' })
    );
    expect(onRevealChange).toHaveBeenLastCalledWith(55);

    // Single-tap endpoints
    fireEvent.click(screen.getByRole('button', { name: 'Shared copy' }));
    expect(onRevealChange).toHaveBeenLastCalledWith(0);

    fireEvent.click(screen.getByRole('button', { name: 'My copy' }));
    expect(onRevealChange).toHaveBeenLastCalledWith(100);

    fireEvent.click(screen.getByRole('button', { name: 'Equal split' }));
    expect(onRevealChange).toHaveBeenLastCalledWith(50);

    // Describe changes disclosure
    const descBtn = screen.getByRole('button', { name: 'Describe changes' });
    expect(descBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(descBtn);
    expect(descBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(
        'Shared copy changes the price from 10 EUR to 12 EUR and removes the date.'
      )
    ).toBeInTheDocument();

    // RTL mirrors clip-path origin
    rerender(
      <ThemeProvider theme={original}>
        <PlaygroundGlobalStyles />
        <VersionCompare
          before={{
            label: 'My copy',
            src: POSTER_LOCAL_SVG,
            alt: 'Local poster',
            width: 640,
            height: 480
          }}
          after={{
            label: 'Shared copy',
            src: POSTER_SHARED_V7_SVG,
            alt: 'Shared poster',
            width: 640,
            height: 480
          }}
          description='Shared copy changes the price from 10 EUR to 12 EUR and removes the date.'
          reveal={60}
          onRevealChange={onRevealChange}
          dir='rtl'
        />
      </ThemeProvider>
    );

    const beforeImg = screen.getByAltText('Local poster');
    expect(beforeImg).toHaveStyle({ clipPath: 'inset(0 0 0 40%)' });
  });

  it('VersionCompare: falls back to fitted side-by-side previews for mismatched aspect ratios and handles failed preview without blocking resolution', () => {
    renderStudy();

    // Fail preview on poster.png -> Retry preview appears and resolution radios remain usable
    fireEvent.click(screen.getByRole('button', { name: 'Fail preview' }));
    expect(screen.getByText('Preview unavailable')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Retry preview' })
    ).toBeInTheDocument();

    // Resolution radio is still operable while preview is failed
    const keepLocalRadio = screen.getByRole('radio', { name: /Keep my copy/i });
    fireEvent.click(keepLocalRadio);
    expect(keepLocalRadio).toBeChecked();

    // Retry preview restores the image comparison
    fireEvent.click(screen.getByRole('button', { name: 'Retry preview' }));
    expect(screen.queryByText('Preview unavailable')).not.toBeInTheDocument();

    // Clear filters and open banner-wide.png (640x360 vs 480x480) -> fitted non-stretched fallback
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    fireEvent.click(screen.getByRole('button', { name: /banner-wide\.png/i }));
    expect(screen.getByText(/Aspect ratios differ/i)).toBeInTheDocument();
    expect(screen.getByText('640 × 360 px')).toBeInTheDocument();
    expect(screen.getByText('480 × 480 px')).toBeInTheDocument();
  });

  it('Sync conflicts: resolves two changes, invalidates one stale decision on commit, preserves the success, and safely retries the remainder', () => {
    renderStudy();

    // Starts with no radio selected and Review choices disabled
    expect(screen.getByText('0 of 2 decisions saved')).toBeInTheDocument();
    const reviewBtn = screen.getByRole('button', { name: 'Review choices…' });
    expect(reviewBtn).toBeDisabled();

    // Moving the comparison slider never selects a resolution
    fireEvent.change(screen.getByRole('slider'), { target: { value: '75' } });
    expect(screen.getByText('0 of 2 decisions saved')).toBeInTheDocument();

    // Choose Keep my copy on poster.png
    fireEvent.click(screen.getByRole('radio', { name: /Keep my copy/i }));
    expect(screen.getByText('1 of 2 decisions saved')).toBeInTheDocument();

    // Switch to budget.xlsx (document without visual preview -> shows text metadata)
    fireEvent.click(screen.getByRole('button', { name: /budget\.xlsx/i }));
    expect(screen.getByText('2026-12-27 14:18 CET')).toBeInTheDocument();
    expect(screen.getByText('2026-12-27 14:12 CET')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('radio', { name: /Keep both as budget \(2\)\.xlsx/i })
    );
    expect(screen.getByText('2 of 2 decisions saved')).toBeInTheDocument();

    // Trigger Simulate failure (server advances poster.png shared revision to v8)
    fireEvent.click(screen.getByRole('button', { name: 'Simulate failure' }));

    // Open Review choices… and verify exact replacement/copy names + Cancel preserves drafts
    fireEvent.click(reviewBtn);
    expect(
      screen.getByText(/Replace shared poster\.png with my copy/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/save my copy as budget \(2\)\.xlsx/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('2 of 2 decisions saved')).toBeInTheDocument();

    // Re-open review and commit
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 2 decisions' }));

    // budget.xlsx succeeded and stays resolved; poster.png is invalidated with stale notice and v8
    expect(
      screen.getByText('Shared copy changed since you opened it')
    ).toBeInTheDocument();
    expect(screen.getByText(/v8/i)).toBeInTheDocument();
    expect(screen.getByText('0 of 1 decision saved')).toBeInTheDocument();

    // Pick a fresh decision for poster.png and retry only the unresolved remainder
    fireEvent.click(screen.getByRole('radio', { name: /Keep shared copy/i }));
    expect(screen.getByText('1 of 1 decision saved')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 1 decision' }));

    expect(screen.getByText('All conflicts resolved')).toBeInTheDocument();
  });

  it('Sync conflicts: resets restrictive filters when a filtered-out file fails commit with a stale revision', () => {
    renderStudy();

    // Draft a choice on poster.png (Owner: Me)
    fireEvent.click(screen.getByRole('radio', { name: /Keep my copy/i }));

    // Add filter Owner = Ada Perez so poster.png is filtered out and only budget.xlsx is shown
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'owner' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'Ada Perez' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('1 of 4 files')).toBeInTheDocument();

    // Draft a choice on budget.xlsx, simulate stale revision on poster.png, and apply both
    fireEvent.click(
      screen.getByRole('radio', { name: /Keep both as budget \(2\)\.xlsx/i })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Simulate failure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 2 decisions' }));

    // poster.png must be visible and selected for recovery (not hidden by Owner = Ada Perez)
    expect(
      screen.getByRole('heading', { name: 'poster.png' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Shared copy changed since you opened it')
    ).toBeInTheDocument();
  });

  it('Sync conflicts narrow mode: two-step navigation focuses detail heading, Back returns focus, and resizing preserves drafts', async () => {
    renderStudy({ initialNarrow: true });

    const listNav = screen.getByRole('navigation', {
      name: 'Conflicting files'
    });
    expect(listNav).toBeVisible();

    const posterBtn = within(listNav).getByRole('button', {
      name: /poster\.png/i
    });
    fireEvent.click(posterBtn);
    await act(async () => {
      await flushRaf();
    });

    // List is hidden from focus order, detail heading is focused
    expect(listNav).toHaveAttribute('hidden');
    const heading = screen.getByRole('heading', { name: 'poster.png' });
    expect(document.activeElement).toBe(heading);

    // Draft a choice while in narrow mode
    fireEvent.click(screen.getByRole('radio', { name: /Keep my copy/i }));
    expect(screen.getByText('1 of 2 decisions saved')).toBeInTheDocument();

    // Back to conflicts returns focus to originating filename button
    fireEvent.click(screen.getByRole('button', { name: 'Back to conflicts' }));
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).toBe(posterBtn);

    // Toggling out of narrow mode preserves the saved draft without remounting
    fireEvent.click(screen.getByRole('button', { name: '320px narrow' }));
    expect(screen.getByText('1 of 2 decisions saved')).toBeInTheDocument();
  });
});
