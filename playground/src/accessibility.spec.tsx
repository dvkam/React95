import { act, fireEvent, render, screen } from '@testing-library/react';

import { App } from './App';

describe('Playground accessibility', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.removeItem('kit95.playground.accessibility');
  });

  it('keeps quiet updates visible and gives new alerts longer to read', () => {
    vi.useFakeTimers();
    localStorage.setItem(
      'kit95.playground.accessibility',
      JSON.stringify({
        quietStatus: true,
        longAlerts: true
      })
    );
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Trigger tray alert' }));
    expect(container.querySelector('.pg-status-grow')).toHaveTextContent(
      'Tray alert sent'
    );
    expect(
      container.querySelector('.pg-status-grow [role=status]')
    ).toBeEmptyDOMElement();
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(
      screen.getByRole('button', { name: 'Dismiss alert' })
    ).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(25000);
    });
    expect(screen.queryByRole('button', { name: 'Dismiss alert' })).toBeNull();
  });

  it('keeps the defaults for malformed data and works without storage', () => {
    localStorage.setItem('kit95.playground.accessibility', '{');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError');
    });
    render(<App />);
    const motion = screen.getByLabelText('Reduce motion in the playground');
    expect(motion).not.toBeChecked();
    fireEvent.click(motion);
    expect(document.documentElement).toHaveAttribute(
      'data-kit95-reduced-motion'
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Reset playground state' })
    );
    expect(motion).toBeChecked();
  });
});
