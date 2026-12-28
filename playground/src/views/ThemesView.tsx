import {
  Button,
  Frame,
  GroupBox,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow,
  TextInput
} from 'kit95';
import { useMemo, useState } from 'react';

import {
  getThemeContrastAudit,
  type Theme,
  THEME_ENTRIES,
  type ThemeCategory,
  type ThemeKey
} from '../themes';

type CategoryFilter = 'all' | ThemeCategory;

export function ThemesView({
  themeKey,
  activeTheme,
  onSelectTheme
}: {
  themeKey: ThemeKey;
  activeTheme: Theme;
  onSelectTheme: (key: ThemeKey) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return THEME_ENTRIES.filter(entry => {
      if (!showAll && !q && category === 'all' && !entry.featured) {
        return false;
      }
      if (category !== 'all' && entry.category !== category) {
        return false;
      }
      if (
        q &&
        !entry.label.toLowerCase().includes(q) &&
        !entry.key.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, category, showAll]);

  const activeEntry = useMemo(
    () => THEME_ENTRIES.find(entry => entry.key === themeKey),
    [themeKey]
  );

  const auditRows = useMemo(
    () => getThemeContrastAudit(activeTheme),
    [activeTheme]
  );

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Theme studio</h1>
          <p>
            Choose from {THEME_ENTRIES.length} built-in Kit95 themes. Contrast
            ratios update as you switch colors.
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          flexWrap: 'wrap'
        }}
      >
        <TextInput
          value={search}
          placeholder='Search themes...'
          aria-label='Search themes'
          style={{ width: 190 }}
          onChange={e => setSearch(e.target.value)}
        />
        <div
          className='pg-segmented'
          role='radiogroup'
          aria-label='Theme category filter'
        >
          {(['all', 'Classic', 'Dark', 'Light', 'High Contrast'] as const).map(
            cat => (
              <Button
                key={cat}
                size='sm'
                role='radio'
                aria-checked={category === cat}
                active={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat === 'all' ? 'Featured (12)' : cat}
              </Button>
            )
          )}
        </div>
        <Button
          size='sm'
          active={showAll}
          aria-pressed={showAll}
          onClick={() => setShowAll(v => !v)}
        >
          {showAll
            ? `Showing all (${THEME_ENTRIES.length})`
            : `Show all ${THEME_ENTRIES.length}`}
        </Button>
      </div>

      <div className='pg-grid-3'>
        {filtered.map(entry => {
          const isSelected = entry.key === themeKey;
          return (
            <Frame
              key={entry.key}
              variant={isSelected ? 'status' : 'window'}
              style={{
                padding: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}
            >
              <div
                style={{
                  height: 22,
                  padding: '0 6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: entry.theme.headerBackground,
                  color: entry.theme.headerText,
                  fontSize: 12,
                  fontWeight: 700
                }}
              >
                <span>{entry.label}</span>
                {isSelected && <span>Active</span>}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', gap: 4 }}>
                  {[
                    entry.theme.desktopBackground,
                    entry.theme.material,
                    entry.theme.canvas,
                    entry.theme.headerBackground,
                    entry.theme.progress
                  ].map((color, idx) => (
                    <span
                      key={idx}
                      aria-hidden='true'
                      style={{
                        width: 16,
                        height: 16,
                        flexShrink: 0,
                        background: color,
                        border: '1px solid #000'
                      }}
                    />
                  ))}
                </div>
                <Button
                  size='sm'
                  active={isSelected}
                  aria-pressed={isSelected}
                  onClick={() => onSelectTheme(entry.key)}
                >
                  {isSelected ? 'Selected' : 'Apply'}
                </Button>
              </div>
            </Frame>
          );
        })}
      </div>

      <GroupBox
        label={`WCAG 2.1 contrast audit for ${activeEntry?.label ?? themeKey}`}
      >
        <p>
          Normal text needs 4.5:1. Selection fills pass at 3:1 against the
          surrounding surface. Links that inherit their color use the
          surrounding text color shown here. The table samples each gradient at
          257 points. A transparent title bar shows the window color underneath.
          Disabled controls have no minimum text contrast.
        </p>
        <div className='pg-table-wrap'>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeadCell>Token pair</TableHeadCell>
                <TableHeadCell>Foreground</TableHeadCell>
                <TableHeadCell>Background</TableHeadCell>
                <TableHeadCell>Ratio</TableHeadCell>
                <TableHeadCell>Result</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {auditRows.map(row => (
                <TableRow key={row.pair}>
                  <TableDataCell>{row.pair}</TableDataCell>
                  <TableDataCell className='pg-tabular'>
                    {row.fgValue}
                  </TableDataCell>
                  <TableDataCell className='pg-tabular'>
                    {row.bgValue}
                  </TableDataCell>
                  <TableDataCell className='pg-tabular'>
                    {row.ratio.toFixed(2)}:1
                  </TableDataCell>
                  <TableDataCell style={{ fontWeight: 700 }}>
                    {row.fgToken === 'materialTextDisabled'
                      ? 'Exempt'
                      : row.grade}
                  </TableDataCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </GroupBox>
    </>
  );
}
