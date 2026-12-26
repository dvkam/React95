import { styleReset as rootStyleReset } from '../index';
import styleReset from './styleReset';

describe('styleReset', () => {
  it('re-exports the same reset string from the root entry', () => {
    expect(rootStyleReset).toBe(styleReset);
  });

  it('contains the global element reset rules', () => {
    expect(styleReset).toContain('margin: 0;');
    expect(styleReset).toContain('border-collapse: collapse;');
    expect(styleReset).toContain('list-style-type: none;');
    expect(styleReset).toContain('-moz-appearance: textfield;');
    expect(styleReset).toContain('font-family: sans-serif;');
  });
});
