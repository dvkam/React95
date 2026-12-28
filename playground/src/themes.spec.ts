import {
  getContrastRatio,
  getThemeContrastAudit,
  THEME_ENTRIES
} from './themes';

it('detects a low contrast point between two passing stops', () => {
  const title = '#767676';
  expect(getContrastRatio(title, '#fff')).toBeGreaterThan(4.5);
  expect(getContrastRatio(title, '#000')).toBeGreaterThan(4.5);
  expect(
    getContrastRatio(title, 'linear-gradient(to right, #fff, #000)')
  ).toBeLessThan(1.01);
});

describe.each(THEME_ENTRIES)('$label palette', ({ key, theme }) => {
  it('keeps the title readable when the window loses focus', () => {
    const rows = getThemeContrastAudit(theme).filter(
      row =>
        row.fgToken === 'headerText' || row.fgToken === 'headerNotActiveText'
    );
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.bgValue).toBe(
        theme[row.bgToken] === 'transparent'
          ? theme.material
          : theme[row.bgToken]
      );
      expect(row.ratio).toBeGreaterThanOrEqual(
        key === 'highContrast' ? 7 : 4.5
      );
    }
  });

  it('grades both selection fills at the non-text threshold', () => {
    const rows = getThemeContrastAudit(theme).filter(
      row => row.fgToken === 'hoverBackground'
    );
    expect(rows.map(row => row.bgToken)).toEqual(['material', 'canvas']);
    for (const row of rows) expect(row.grade).toBe('Pass');
  });

  it('keeps the dotted focus ring visible against the selection', () => {
    expect(
      getContrastRatio(theme.focusSecondary, theme.hoverBackground)
    ).toBeGreaterThanOrEqual(3);
  });

  it('keeps selected rows and progress labels readable', () => {
    const rows = getThemeContrastAudit(theme).filter(
      row => row.bgToken === 'hoverBackground' || row.bgToken === 'progress'
    );
    expect(rows.map(row => row.fgToken)).toEqual([
      'materialTextInvert',
      'canvasTextInvert',
      'materialTextInvert'
    ]);
    for (const row of rows)
      expect(row.ratio).toBeGreaterThanOrEqual(
        key === 'highContrast' ? 7 : 4.5
      );
  });

  it.each(['canvas', 'material'] as const)(
    'checks text, links and visited links on %s',
    background => {
      const rows = getThemeContrastAudit(theme).filter(
        row =>
          row.bgToken === background &&
          row.fgToken !== 'materialTextDisabled' &&
          row.fgToken !== 'hoverBackground'
      );
      expect(rows.map(row => row.fgToken)).toEqual([
        background + 'Text',
        'anchor',
        'anchorVisited'
      ]);
      for (const row of rows) {
        const color = theme[row.fgToken];
        const text =
          background === 'canvas' ? theme.canvasText : theme.materialText;
        expect(row.fgValue).toBe(color === 'currentColor' ? text : color);
        expect(row.ratio).toBeGreaterThanOrEqual(
          key === 'highContrast' ? 7 : 4.5
        );
      }
    }
  );
});
