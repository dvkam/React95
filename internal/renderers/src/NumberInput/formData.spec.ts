import { reconcileNumberInputEntry } from './formData';

function quantityForm() {
  const form = document.createElement('form');
  form.innerHTML = `
    <select name="qty">
      <option disabled selected>Choose</option>
    </select>
    <select name="qty" multiple>
      <option selected>1</option>
      <optgroup disabled><option selected>2</option></optgroup>
    </select>
    <input type="number" value="2" name="qty">
    <input name="sku" value="ABC">
    <input type="number" value="3" name="qty">
  `;
  const input = form.querySelector('input');
  if (!input) throw new Error('Missing quantity input');
  // jsdom includes disabled options. Supply the entries a browser collects.
  const data = new FormData();
  data.append('qty', '1');
  data.append('qty', '2');
  data.append('sku', 'ABC');
  data.append('qty', '3');
  input.value = '5';
  return { data, input };
}

describe('FormData after a NumberInput reset', () => {
  it('ignores disabled options and keeps the complete entry order', () => {
    const { data, input } = quantityForm();
    const file = new File(['a'], 'a.txt');
    data.append('attachment', file);
    reconcileNumberInputEntry(data, input, '2');
    expect(Array.from(data)).toEqual([
      ['qty', '1'],
      ['qty', '5'],
      ['sku', 'ABC'],
      ['qty', '3'],
      ['attachment', file]
    ]);
  });

  it('leaves extra entries from a submitter or listener alone', () => {
    const { data, input } = quantityForm();
    data.append('qty', '2');
    const before = Array.from(data);
    reconcileNumberInputEntry(data, input, '2');
    expect(Array.from(data)).toEqual(before);
  });

  it('keeps earlier edits even when the entry count matches', () => {
    const { data, input } = quantityForm();
    data.delete('qty');
    for (const value of ['1', '8', '3']) data.append('qty', value);
    const before = Array.from(data);
    reconcileNumberInputEntry(data, input, '2');
    expect(Array.from(data)).toEqual(before);
  });
});
