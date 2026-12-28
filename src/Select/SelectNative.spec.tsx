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

it.each(['value', 'defaultValue'] as const)(
  'skips a disabled duplicate when %s is missing',
  prop => {
    const choices = [
      { label: 'Unavailable', disabled: true, options: [{ value: '10' }] },
      ...options
    ];
    renderWithTheme(
      <form>
        <SelectNative
          name='paper'
          options={choices}
          {...{ [prop]: 'missing' }}
        />
      </form>
    );
    const field = screen.getByRole<HTMLSelectElement>('combobox');
    expect(field.selectedIndex).toBe(1);
    fireEvent.change(field, { target: { value: '20' } });
    expect(field.selectedIndex).toBe(prop === 'value' ? 1 : 2);
    field.form?.reset();
    expect(field.selectedIndex).toBe(1);
  }
);

it('retains the selected option when it moves between groups', () => {
  const { rerender } = renderWithTheme(
    <SelectNative options={[{ label: 'Sizes', options }]} />
  );
  const field = screen.getByRole<HTMLSelectElement>('combobox');
  fireEvent.change(field, { target: { value: '20' } });
  rerender(<SelectNative options={[{ label: 'Renamed', options }]} />);
  expect(field.value).toBe('20');
  rerender(<SelectNative options={options} />);
  expect(field.value).toBe('20');
});
