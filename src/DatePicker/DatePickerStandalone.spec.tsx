import { fireEvent, render, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import themes from '../common/themes';
import { DatePicker__UNSTABLE as RootDatePicker } from '../index';
import { DatePicker } from './DatePickerStandalone';

describe('DatePicker', () => {
  it('renders the standalone calendar without styled-components and keeps the root theme', () => {
    const sheet = new ServerStyleSheet();
    try {
      const html = renderToString(
        sheet.collectStyles(<DatePicker date='1995-08-24' />)
      );
      expect(html).toContain('Thursday, August 24, 1995');
      expect(sheet.getStyleTags()).toBe('');
      const WidePicker = styled(RootDatePicker)`
        width: 290px;
      `;
      renderToString(
        sheet.collectStyles(
          <ThemeProvider theme={themes.tokyoDark}>
            <WidePicker date='1995-08-24' />
          </ThemeProvider>
        )
      );
      const css = sheet.getStyleTags();
      expect(css).toContain(
        `--kit95-material-dark:${themes.tokyoDark.materialDark}`
      );
      expect(css).toContain('width:234px;');
      expect(css).toContain('width:290px;');
      expect(css).not.toContain('@import');
    } finally {
      sheet.seal();
    }
  });

  it('returns the visible day when the next month is shorter', () => {
    const accept = vi.fn();
    const { getByRole } = render(
      <DatePicker date='2024-01-31' onAccept={accept} />
    );
    fireEvent.mouseDown(getByRole('button', { name: 'Month' }));
    fireEvent.click(getByRole('option', { name: 'February' }));
    expect(getByRole('gridcell', { selected: true })).toHaveTextContent('29');
    fireEvent.click(getByRole('button', { name: 'OK' }));
    expect(accept).toHaveBeenLastCalledWith('2024-02-29');
    fireEvent.click(getByRole('button', { name: 'Increment' }));
    expect(getByRole('gridcell', { selected: true })).toHaveTextContent('28');
    fireEvent.click(getByRole('button', { name: 'OK' }));
    expect(accept).toHaveBeenLastCalledWith('2025-02-28');
  });

  it('accepts a typed year and keeps the current year after an invalid edit', () => {
    const accept = vi.fn();
    const { getByRole } = render(
      <DatePicker date='2024-02-29' onAccept={accept} />
    );
    const year = getByRole('spinbutton', { name: 'Year' });
    fireEvent.change(year, { target: { value: '1900' } });
    expect(year).toHaveValue(1900);
    for (const value of ['', '-1', '1900.3', '10000']) {
      fireEvent.change(year, { target: { value } });
      expect(year).toHaveValue(1900);
    }
    fireEvent.click(getByRole('button', { name: 'OK' }));
    expect(accept).toHaveBeenCalledWith('1900-02-28');
  });

  it('moves focus across months with one tabbable day', () => {
    const { getByRole } = render(<DatePicker date='2024-02-29' />);
    const leap = getByRole('button', { name: 'Thursday, February 29, 2024' });
    leap.focus();
    fireEvent.keyDown(leap, { key: 'ArrowRight' });
    const next = getByRole('button', { name: 'Friday, March 1, 2024' });
    expect(next).toHaveFocus();
    const days = within(getByRole('grid')).getAllByRole('button');
    expect(days.filter(day => day.tabIndex === 0)).toEqual([next]);
    fireEvent.keyDown(next, { key: 'PageUp', shiftKey: true });
    expect(
      getByRole('button', { name: 'Wednesday, March 1, 2023' })
    ).toHaveFocus();
    expect(getByRole('button', { name: 'OK' })).toBeDisabled();
    expect(getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('moves to the next day on ArrowLeft in a right-to-left calendar', () => {
    const { getByRole } = render(<DatePicker date='2024-02-29' />);
    const day = getByRole('button', { name: 'Thursday, February 29, 2024' });
    day.style.direction = 'rtl';
    day.focus();
    fireEvent.keyDown(day, { key: 'ArrowLeft' });
    expect(
      getByRole('button', { name: 'Friday, March 1, 2024' })
    ).toHaveFocus();
  });

  it('forwards the window ref, selects dates and cancels without submitting a parent form', () => {
    const onCancel = vi.fn();
    const onAccept = vi.fn();
    const onSubmit = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { getByRole } = render(
      <form onSubmit={onSubmit}>
        <DatePicker
          className='custom'
          date='1995-08-24'
          onCancel={onCancel}
          onAccept={onAccept}
          ref={ref}
          shadow={false}
        />
      </form>
    );
    expect(ref.current).toHaveClass(
      'kit95-date-picker',
      'kit95-window',
      'custom'
    );
    expect(ref.current).toHaveAttribute('data-shadow', 'false');
    fireEvent.click(getByRole('button', { name: 'Friday, August 25, 1995' }));
    fireEvent.click(getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onAccept).not.toHaveBeenCalled();
    fireEvent.click(getByRole('button', { name: 'OK' }));
    expect(onAccept).toHaveBeenCalledWith('1995-08-25');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
