import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import AdaptersView from './views/AdaptersView';

describe('framework examples', () => {
  it('switches with the keyboard and only shows the active integration', async () => {
    render(<AdaptersView themeKey='original' />);
    const html = screen.getByRole('tab', { name: 'HTML' });
    html.focus();
    expect(screen.getAllByRole('tab')).toHaveLength(6);
    await screen.findByDisplayValue(/mountFilterBar/);
    fireEvent.keyDown(html, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'React' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName('React');
    await screen.findByDisplayValue(/createRoot/);
    expect(screen.queryByDisplayValue(/mountFilterBar/)).toBeNull();
  });
  it('keeps focus on the file list and copies the displayed source', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    try {
      render(<AdaptersView themeKey='original' />);
      const select = screen.getByRole('combobox', { name: 'Example file' });
      select.focus();
      fireEvent.change(select, { target: { value: 'shared/people.ts' } });
      const field = await screen.findByDisplayValue(/sam.lee@example.org/);
      expect(select).toHaveFocus();
      fireEvent.click(screen.getByRole('button', { name: 'Copy file' }));
      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent(
          'Copied shared/people.ts'
        )
      );
      expect(writeText).toHaveBeenCalledExactlyOnceWith(
        (field as HTMLTextAreaElement).value
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
