import { getThemeContrastAudit, THEME_ENTRIES } from './themes';

describe.each(THEME_ENTRIES)('$label palette', ({ key, theme }) => {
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
          row.bgToken === background && row.fgToken !== 'materialTextDisabled'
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
