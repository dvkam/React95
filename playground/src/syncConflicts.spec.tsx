import { act, fireEvent, render, screen, within } from '@testing-library/react';
import * as react95 from 'react95';
import { ThemeProvider } from 'styled-components';

import highContrast from '../../src/common/themes/highContrast';
import original from '../../src/common/themes/original';
import tokyoDark from '../../src/common/themes/tokyoDark';
import {
  applyFilters,
  type ConflictFile,
  POSTER_LOCAL_SVG,
  POSTER_SHARED_V7_SVG
} from './components/syncConflictsModel';
import {
  SyncConflictsStudy,
  type SyncConflictsQueryResolver
} from './components/SyncConflictsStudy';
import { VersionCompare } from './components/VersionCompare';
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
      await Promise.resolve();
    });
    expect(screen.getByText('1 of 4 files')).toBeInTheDocument();
    expect(document.activeElement).toBe(nextChip);

    // Now resolve the earlier stale request (req 1) AFTER the newest one — must be ignored!
    const stale = pendingResolvers[0];
    expect(stale).toBeDefined();
    await act(async () => {
      stale?.resolve(stale.result);
      await Promise.resolve();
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

  it('Sync conflicts: resets restrictive filters (Type = Document) on stale commit and focuses the stale heading in wide and narrow mode', async () => {
    renderStudy();

    // Draft a choice on poster.png (Image)
    fireEvent.click(screen.getByRole('radio', { name: /Keep my copy/i }));

    // Filter to Type = Document so poster.png is excluded and budget.xlsx is shown
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'type' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'document' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('1 of 4 files')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'budget.xlsx' })
    ).toBeInTheDocument();

    // Simulate stale revision on poster.png and apply from Review
    fireEvent.click(screen.getByRole('button', { name: 'Simulate failure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));

    // Cancel returns focus to Review choices…
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await act(async () => {
      await flushRaf();
    });
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Review choices…' })
    );

    // Apply reveals poster.png and focuses its heading
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 1 decision' }));
    await act(async () => {
      await flushRaf();
    });

    const posterHeading = screen.getByRole('heading', { name: 'poster.png' });
    expect(posterHeading).toBeInTheDocument();
    expect(document.activeElement).toBe(posterHeading);
    expect(
      screen.getByText('Shared copy changed since you opened it')
    ).toBeInTheDocument();

    // Clean Apply restores focus to the visible status banner
    fireEvent.click(screen.getByRole('radio', { name: /Keep shared copy/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 1 decision' }));
    await act(async () => {
      await flushRaf();
    });
    const statusBanner = screen
      .getByText('Applied 1 decision.', {
        selector: '.pg-sc-banner bdi'
      })
      .closest('.pg-sc-banner');
    expect(document.activeElement).toBe(statusBanner);
  });

  it('Sync conflicts narrow mode: stale commit for filtered-out file reveals detail and focuses heading', async () => {
    renderStudy({ initialNarrow: true });

    // Open poster.png and draft a choice
    fireEvent.click(screen.getByRole('button', { name: /poster\.png/i }));
    await act(async () => {
      await flushRaf();
    });
    fireEvent.click(screen.getByRole('radio', { name: /Keep my copy/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Back to conflicts' }));
    await act(async () => {
      await flushRaf();
    });

    // Filter to Type = Document so poster.png is hidden
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'type' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'document' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    fireEvent.click(screen.getByRole('button', { name: 'Simulate failure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 1 decision' }));
    await act(async () => {
      await flushRaf();
    });

    const heading = screen.getByRole('heading', { name: 'poster.png' });
    expect(heading).toBeVisible();
    expect(document.activeElement).toBe(heading);
  });

  it('FilterBar: handles latest query rejection, ignores stale rejection, and recovers from synchronous throws', async () => {
    const pending: Array<{
      reqId: number;
      resolve: (files: ConflictFile[]) => void;
      reject: (err: Error) => void;
      result: ConflictFile[];
    }> = [];
    let shouldThrowSync = false;

    const queryResolver: SyncConflictsQueryResolver = (
      files,
      filters,
      reqId
    ) => {
      if (shouldThrowSync) {
        throw new Error('sync filter error');
      }
      const result = applyFilters(files, filters);
      return new Promise<ConflictFile[]>((resolve, reject) => {
        pending.push({ reqId, resolve, reject, result });
      });
    };

    renderStudy({ queryResolver });

    // 1. Trigger request 1 and reject it as latest -> clears Updating…, announces error, offers Retry filter
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.getByText(/Updating…/)).toBeInTheDocument();

    const req1 = pending[0];
    expect(req1).toBeDefined();
    await act(async () => {
      req1?.reject(new Error('network down'));
      await Promise.resolve();
    });

    expect(screen.queryByText(/Updating…/)).not.toBeInTheDocument();
    expect(
      screen.getByText('Could not update filters. Showing previous results.', {
        selector: 'bdi'
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Retry filter' })
    ).toBeInTheDocument();

    // 2. Trigger request 2 (retry) and request 3 (add filter); resolve req 3 first, then reject stale req 2
    fireEvent.click(screen.getByRole('button', { name: 'Retry filter' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'type' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'image' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    const req2 = pending[1];
    const req3 = pending[2];
    expect(req2).toBeDefined();
    expect(req3).toBeDefined();

    await act(async () => {
      req3?.resolve(req3.result);
      await Promise.resolve();
    });
    expect(screen.queryByText(/Updating…/)).not.toBeInTheDocument();
    expect(screen.getByText('2 of 4 files')).toBeInTheDocument();

    // Rejecting superseded req 2 must NOT show an error or overwrite req 3 results
    await act(async () => {
      req2?.reject(new Error('stale failure'));
      await Promise.resolve();
    });
    expect(
      screen.queryByRole('button', { name: 'Retry filter' })
    ).not.toBeInTheDocument();
    expect(screen.getByText('2 of 4 files')).toBeInTheDocument();

    // 3. Synchronous throw from queryResolver clears busy state and shows recoverable error
    shouldThrowSync = true;
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByText(/Updating…/)).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Retry filter' })
    ).toBeInTheDocument();
  });

  it('Sync conflicts async refresh: seeds post-commit revisions immediately on delayed/rejected refresh and keeps resolved rows non-editable', async () => {
    const pending: Array<{
      reqId: number;
      resolve: (files: ConflictFile[]) => void;
      reject: (err: Error) => void;
      result: ConflictFile[];
    }> = [];

    const queryResolver: SyncConflictsQueryResolver = (
      files,
      filters,
      reqId
    ) => {
      const result = applyFilters(files, filters);
      return new Promise<ConflictFile[]>((resolve, reject) => {
        pending.push({ reqId, resolve, reject, result });
      });
    };

    renderStudy({ queryResolver });

    // Draft a choice on poster.png (v7)
    fireEvent.click(screen.getByRole('radio', { name: /Keep my copy/i }));

    // Add restrictive filter Type = Document and let that query resolve
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'type' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'document' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    const filterReq = pending.shift();
    expect(filterReq).toBeDefined();
    await act(async () => {
      filterReq?.resolve(filterReq.result);
      await Promise.resolve();
    });
    expect(
      screen.getByRole('heading', { name: 'budget.xlsx' })
    ).toBeInTheDocument();

    // Draft budget.xlsx too so we also verify resolved rows cannot be edited again
    fireEvent.click(
      screen.getByRole('radio', { name: /Keep both as budget \(2\)\.xlsx/i })
    );

    // Simulate stale revision on poster.png and apply both decisions
    fireEvent.click(screen.getByRole('button', { name: 'Simulate failure' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 2 decisions' }));

    // BEFORE the async post-commit refresh settles:
    // poster.png v8 is immediately visible and focused (not budget.xlsx, not v7)
    const posterHeading = screen.getByRole('heading', { name: 'poster.png' });
    expect(posterHeading).toBeInTheDocument();
    expect(document.activeElement).toBe(posterHeading);
    expect(
      screen.getByText('Shared copy changed since you opened it')
    ).toBeInTheDocument();
    expect(screen.getAllByText(/14:29 CET/).length).toBeGreaterThanOrEqual(2);
    // No stale v7 choice is checked against v8
    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).not.toBeChecked();
    }

    // Reject the post-commit refresh: poster.png v8 must stay visible (not revert to budget.xlsx)
    const postStaleCommitReq = pending.shift();
    expect(postStaleCommitReq).toBeDefined();
    await act(async () => {
      postStaleCommitReq?.reject(new Error('refresh failed'));
      await Promise.resolve();
    });
    expect(
      screen.getByRole('heading', { name: 'poster.png' })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/14:29 CET/).length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByRole('button', { name: 'Retry filter' })
    ).toBeInTheDocument();

    // Clear filters so resolved budget.xlsx is listed; resolve the filter query
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    const clearReq = pending.shift();
    expect(clearReq).toBeDefined();
    await act(async () => {
      clearReq?.resolve(clearReq.result);
      await Promise.resolve();
    });

    // Select resolved budget.xlsx: it must NOT have editable radios
    const listNav = screen.getByRole('navigation', {
      name: 'Conflicting files'
    });
    fireEvent.click(
      within(listNav).getByRole('button', { name: /budget\.xlsx/i })
    );
    expect(
      screen.getByRole('heading', { name: 'budget.xlsx' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(
      screen.getByText(/save my copy as budget \(2\)\.xlsx/i)
    ).toBeVisible();

    // Now resolve poster.png cleanly with a delayed & rejected refresh:
    // poster.png must immediately become non-editable even while refresh is pending and after rejection
    fireEvent.click(
      within(listNav).getByRole('button', { name: /poster\.png/i })
    );
    fireEvent.click(screen.getByRole('radio', { name: /Keep shared copy/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Review choices…' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply 1 decision' }));

    // Immediately after Apply (refresh still pending): poster.png is resolved and non-editable
    expect(
      screen.getByRole('heading', { name: 'poster.png' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();

    const postCleanCommitReq = pending.shift();
    expect(postCleanCommitReq).toBeDefined();
    await act(async () => {
      postCleanCommitReq?.reject(new Error('post-clean refresh failed'));
      await Promise.resolve();
    });
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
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

  it('Sync conflicts RTL: isolates English counts, timestamps, percentages, and punctuation without un-mirroring layout', () => {
    const { container } = renderStudy();

    fireEvent.click(screen.getByRole('button', { name: 'RTL' }));

    const shell = container.querySelector('.pg-sc-window-shell');
    const vc = container.querySelector('.pg-vc');
    expect(shell).toHaveAttribute('dir', 'rtl');
    expect(vc).toHaveAttribute('dir', 'rtl');

    fireEvent.click(screen.getByRole('button', { name: 'Describe changes' }));

    const isolatedTexts = [
      screen.getByText('2 of 4 files'),
      screen.getByText('0 of 2 decisions saved'),
      screen.getByText('50% my copy'),
      screen.getByText('14:26 CET · 22 KB'),
      screen.getByText('14:21 CET · 28 KB'),
      screen.getByText('Add filter…'),
      screen.getByText('Review choices…'),
      screen.getByText(
        'Shared copy changes the price from 10 EUR to 12 EUR and removes the date.'
      )
    ];

    for (const el of isolatedTexts) {
      expect(el.tagName).toBe('BDI');
      expect(el).toHaveAttribute('dir', 'ltr');
    }

    // Same-aspect failed preview under RTL isolates dimension/status lines
    fireEvent.click(screen.getByRole('button', { name: 'Fail preview' }));
    const failedLine = screen.getByText(/Failed to load/i);
    expect(failedLine.tagName).toBe('BDI');
    expect(failedLine).toHaveAttribute('dir', 'ltr');
    expect(container.querySelector('.pg-vc')).toHaveAttribute('dir', 'rtl');

    // Mismatched-aspect failed preview under RTL isolates the full sentence
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    fireEvent.click(screen.getByRole('button', { name: /banner-wide\.png/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Fail preview' }));
    const mismatchErr = screen.getByText('Preview unavailable for My copy.');
    expect(mismatchErr.tagName).toBe('BDI');
    expect(mismatchErr).toHaveAttribute('dir', 'ltr');
    expect(container.querySelector('.pg-vc')).toHaveAttribute('dir', 'rtl');

    // Zero-match empty state under RTL isolates both English sentences while keeping layout dir="rtl"
    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'type' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'document' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    fireEvent.click(screen.getByRole('button', { name: 'Add filter…' }));
    fireEvent.change(screen.getByLabelText('Field'), {
      target: { value: 'owner' }
    });
    fireEvent.change(screen.getByLabelText('Value'), {
      target: { value: 'Me' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(shell).toHaveAttribute('dir', 'rtl');
    const emptyHeading = screen.getByText(
      'No files match the current filters.'
    );
    const emptyHint = screen.getByText(
      'Adjust a filter above or clear all filters to see every file.'
    );
    expect(emptyHeading.tagName).toBe('BDI');
    expect(emptyHeading).toHaveAttribute('dir', 'ltr');
    expect(emptyHint.tagName).toBe('BDI');
    expect(emptyHint).toHaveAttribute('dir', 'ltr');
  });
});
