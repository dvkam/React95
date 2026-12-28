// Bsased on https://github.com/mui-org/material-ui

import { fireEvent, screen } from '@testing-library/react';

import { renderWithTheme } from '../../test/utils';
import type { SelectOption } from './Select.types';
import { SelectNative } from './SelectStandalone';

const options: SelectOption<string>[] = [
  { label: 'ten', value: '10' },
  { label: 'twenty', value: '20' },
  { label: 'thirty', value: '30' }
];

describe('<SelectNative />', () => {
  describe('prop: native', () => {
    it('renders a <select />', () => {
      const { container } = renderWithTheme(<SelectNative options={options} />);
      expect(container.querySelector('select')).toBeInTheDocument();
    });

    it('renders uses values for labels', () => {
      const optionsWithoutLabels = options.map(({ value }) => ({ value }));
      renderWithTheme(
        <SelectNative options={optionsWithoutLabels} data-testid='select' />
      );
      expect(screen.getByTestId('select')).toHaveTextContent('10');
    });

    it('calls onChange if not disabled or readOnly', () => {
      const handleChange = vi.fn();
      renderWithTheme(
        <>
          <SelectNative
            options={options}
            data-testid='selectEnabled'
            onChange={handleChange}
          />
          <SelectNative
            options={options}
            data-testid='selectDisabled'
            disabled
            onChange={handleChange}
          />
          <SelectNative
            options={options}
            data-testid='selectReadOnly'
            onChange={handleChange}
            readOnly
          />
        </>
      );
      fireEvent.change(screen.getByTestId('selectEnabled'));
      fireEvent.change(screen.getByTestId('selectDisabled'));
      fireEvent.change(screen.getByTestId('selectReadOnly'));
      expect(handleChange).toHaveBeenCalledTimes(1);
      expect(handleChange).toHaveBeenCalledWith(options[0], {
        fromEvent: expect.objectContaining({ type: 'change' }) as unknown
      });
    });

    it('can be labelled with a <label />', () => {
      renderWithTheme(
        <>
          <label htmlFor='select'>A select</label>
          <SelectNative id='select' options={options} />
        </>
      );
      expect(screen.getByLabelText('A select')).toHaveProperty(
        'tagName',
        'SELECT'
      );
    });
  });
});

it('keeps an unmatched controlled value on the first enabled option when an entire group is disabled', () => {
  const choices = [
    { label: 'Unavailable', disabled: true, options: [{ value: 'sold' }] },
    ...options
  ];
  renderWithTheme(
    <SelectNative name='paper' options={choices} value='missing' />
  );
  const field = screen.getByRole<HTMLSelectElement>('combobox');
  expect(field.value).toBe('10');
  fireEvent.change(field, { target: { value: '20' } });
  expect(field.value).toBe('10');
});
