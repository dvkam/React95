import { fireEvent } from '@testing-library/react';

import { renderWithTheme } from '../../test/utils';
import { DatePicker__UNSTABLE as DatePicker } from './DatePicker';

it('keeps a valid year when the year input is cleared', () => {
  const onAccept = vi.fn();
  const view = renderWithTheme(
    <DatePicker date='1995-08-24' onAccept={onAccept} />
  );
  const input = view.getByRole('spinbutton');
  fireEvent.change(input, { target: { value: '' } });
  expect(input).toHaveValue(1995);
  fireEvent.click(view.getByText('OK'));
  expect(onAccept).toHaveBeenLastCalledWith('1995-08-24');

  fireEvent.change(input, { target: { value: '1998' } });
  fireEvent.click(view.getByText('OK'));
  expect(onAccept).toHaveBeenLastCalledWith('1998-08-24');
});
