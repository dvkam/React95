import { fireEvent, render, waitFor, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import { DatePicker, DatePickerWithNativeMonth } from './DatePickerStandalone';
import { mountDatePicker, mountDatePickerWithNativeMonth } from './dom';

describe('DatePicker', () => {
  it('renders the selected day on the server', () => {
    const picker = <DatePicker date='1995-08-24' />;
    const html = renderToString(picker);
    expect(renderToString(picker)).toBe(html);
    expect(html).toContain('Thursday, August 24, 1995');
    expect(html).not.toContain('<style');
  });

  it('returns the visible day when the next month is shorter', () => {
    const accept = vi.fn();
    const { getByRole } = render(
      <DatePicker date='2024-01-31' onAccept={accept} />
    );
    fireEvent.mouseDown(getByRole('combobox', { name: 'Month' }));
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

  it.each(['React', 'DOM'])(
    'blocks date changes and actions outside the first legend of a disabled fieldset in %s',
    async renderer => {
      const fieldset = document.createElement('fieldset');
      const first = document.createElement('legend');
      const second = document.createElement('legend');
      const host = document.createElement('div');
      fieldset.append(first, second, host);
      document.body.append(fieldset);
      const props = {
        date: '1995-08-24',
        onAccept: vi.fn(),
        onCancel: vi.fn()
      };
      const view =
        renderer === 'React'
          ? render(<DatePicker {...props} />, { container: host })
          : mountDatePicker(host, props);
      onTestFinished(() => {
        if ('unmount' in view) view.unmount();
        else view.destroy();
        fieldset.remove();
      });
      const ui = within(host);
      const selected = () => ui.getByRole('gridcell', { selected: true });
      const day = ui.getByText('25');
      const month = ui.getByRole('combobox', { name: 'Month' });
      const ok = ui.getByRole('button', { name: 'OK' });
      const cancel = ui.getByRole('button', { name: 'Cancel' });
      fieldset.disabled = true;
      await waitFor(() =>
        expect(month).toHaveAttribute('aria-disabled', 'true')
      );
      fireEvent.click(day);
      expect(selected()).toHaveTextContent('24');
      expect(fireEvent.keyDown(day, { key: 'ArrowRight' })).toBe(true);
      expect(selected()).toHaveTextContent('24');
      fireEvent.click(ok);
      fireEvent.click(cancel);
      expect(props.onAccept).not.toHaveBeenCalled();
      expect(props.onCancel).not.toHaveBeenCalled();
      second.append(host);
      fireEvent.click(day);
      expect(selected()).toHaveTextContent('24');
      first.append(host);
      fireEvent.click(day);
      expect(selected()).toHaveTextContent('25');
      expect(fireEvent.keyDown(day, { key: 'ArrowRight', keyCode: 229 })).toBe(
        true
      );
      expect(selected()).toHaveTextContent('25');
      fireEvent.keyDown(day, { key: 'ArrowRight' });
      expect(selected()).toHaveTextContent('26');
      fireEvent.click(ok);
      fireEvent.click(cancel);
      expect(props.onAccept).toHaveBeenCalledExactlyOnceWith('1995-08-26');
      expect(props.onCancel).toHaveBeenCalledTimes(1);
      fieldset.append(host);
      fireEvent.click(day);
      expect(selected()).toHaveTextContent('26');
      fieldset.disabled = false;
      await waitFor(() =>
        expect(month).toHaveAttribute('aria-disabled', 'false')
      );
      fireEvent.click(day);
      expect(selected()).toHaveTextContent('25');
    }
  );

  it('leaves composed and canceled keys to the input method and the host', () => {
    const ui = render(<DatePicker date='2024-02-29' />);
    const day = ui.getByRole('button', { name: 'Thursday, February 29, 2024' });
    expect(
      fireEvent.keyDown(day, { key: 'ArrowRight', isComposing: true })
    ).toBe(true);
    const key = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'PageDown'
    });
    key.preventDefault();
    fireEvent(day, key);
    expect(ui.getByRole('gridcell', { selected: true })).toHaveTextContent(
      '29'
    );
    expect(ui.getByRole('grid')).toHaveAccessibleName('February 2024');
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

describe.each(['react', 'dom'])('%s calendar with a native month', mode => {
  it('clamps a leap day, follows the grid and stays in sync on form reset', () => {
    const onAccept = vi.fn();
    const options = { date: '2024-01-31', onAccept };
    const { container } = render(
      <form>
        {mode === 'react' && <DatePickerWithNativeMonth {...options} />}
      </form>
    );
    const form = container.querySelector('form');
    if (!form) throw new Error('Missing form');
    const control =
      mode === 'dom'
        ? mountDatePickerWithNativeMonth(form, options)
        : undefined;
    const ui = within(form);
    const month = ui.getByRole('combobox', { name: 'Month' });
    fireEvent.change(month, { target: { value: '2' } });
    const day = ui.getByRole('button', { name: 'Thursday, February 29, 2024' });
    fireEvent.keyDown(day, { key: 'ArrowRight' });
    expect(month).toHaveValue('3');
    form.reset();
    expect(month).toHaveValue('3');
    fireEvent.click(ui.getByRole('button', { name: 'OK' }));
    expect(onAccept).toHaveBeenCalledWith('2024-03-01');
    control?.destroy();
  });
});
