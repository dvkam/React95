import { useNativePreview } from '../common/hooks/useNativePreview';
import { months, monthSelect, syncMonth } from './calendar';
import { createDatePicker, type MonthProps } from './DatePickerBase';
import { parts } from './parts';

function NativeMonth({ value, onChange, onDraft }: MonthProps) {
  const hydrating = useNativePreview();
  return (
    <div
      className='kit95-select'
      data-native=''
      data-variant='default'
      style={{ width: monthSelect.width }}
    >
      <div className='kit95-select__trigger'>
        <select
          ref={node => {
            if (!node) return;
            if (hydrating) onDraft(Number(node.value));
            else syncMonth(node, value);
          }}
          aria-label='Month'
          className='kit95-select__native'
          value={value}
          onChange={event => onChange(Number(event.currentTarget.value))}
        >
          {months.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div
          className='kit95-button kit95-select__button'
          aria-hidden='true'
          data-size='md'
          data-variant='raised'
        >
          <span className='kit95-select__icon' />
        </div>
      </div>
    </div>
  );
}

export const DatePickerWithNativeMonth = /* @__PURE__ */ createDatePicker({
  ...parts,
  Month: NativeMonth
});
