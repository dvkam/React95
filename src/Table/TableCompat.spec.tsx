import { fireEvent, render, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import styled, { ServerStyleSheet, ThemeProvider } from 'styled-components';

import themes from '../common/themes';
import * as root from '../index';
import * as standalone from './Table';

describe.each([
  ['root', root],
  ['standalone', standalone]
] as const)(
  '%s table',
  (
    _,
    { Table, TableHead, TableBody, TableRow, TableHeadCell, TableDataCell }
  ) => {
    it('forwards refs, scope, column spans, class names and accessible sort state', () => {
      const table = createRef<HTMLTableElement>();
      const heading = createRef<HTMLTableCellElement>();
      const cell = createRef<HTMLTableCellElement>();
      const sort = vi.fn();
      const submit = vi.fn();
      const { getByRole } = render(
        <form onSubmit={submit}>
          <Table ref={table} className='custom' aria-label='Files'>
            <TableHead>
              <TableRow>
                <TableHeadCell
                  ref={heading}
                  onSort={sort}
                  scope='col'
                  sort='desc'
                >
                  Name
                </TableHeadCell>
                <TableHeadCell onSort={sort} disabled>
                  Size
                </TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableDataCell colSpan={2} ref={cell}>
                  No files
                </TableDataCell>
              </TableRow>
            </TableBody>
          </Table>
        </form>
      );
      expect(getByRole('table', { name: 'Files' })).toBe(table.current);
      expect(table.current).toHaveClass('kit95-table', 'custom');
      const name = getByRole('columnheader', { name: 'Name' });
      expect(name).toBe(heading.current);
      expect(name).toHaveAttribute('aria-sort', 'descending');
      expect(name).toHaveAttribute('scope', 'col');
      expect(getByRole('cell')).toBe(cell.current);
      expect(cell.current?.colSpan).toBe(2);
      const size = getByRole('columnheader', { name: 'Size' });
      expect(size).not.toHaveAttribute('aria-sort');
      expect(within(size).getByRole('button')).toBeDisabled();
      fireEvent.click(within(size).getByRole('button'));
      fireEvent.click(getByRole('button', { name: 'Name' }));
      expect(sort).toHaveBeenCalledTimes(1);
      expect(submit).not.toHaveBeenCalled();
    });

    it('leaves custom header controls alone and preserves th click handlers', () => {
      const click = vi.fn();
      const { getByRole, getAllByRole } = render(
        <Table>
          <TableHead>
            <TableRow>
              <TableHeadCell onClick={click}>
                <button type='button'>Name</button>
              </TableHeadCell>
              <TableHeadCell disabled onClick={click}>
                Date
              </TableHeadCell>
            </TableRow>
          </TableHead>
        </Table>
      );
      expect(getAllByRole('button')).toHaveLength(1);
      fireEvent.click(getByRole('button'));
      fireEvent.click(getByRole('columnheader', { name: 'Date' }));
      expect(click).toHaveBeenCalledTimes(1);
    });
  }
);

it('collects table CSS for server rendering and respects nested themes and custom styles', () => {
  const Heading = styled(root.TableHeadCell)`
    padding: 20px;
  `;
  const sheet = new ServerStyleSheet();
  try {
    const tree = (
      <ThemeProvider theme={themes.original}>
        <root.Table>
          <root.TableHead>
            <root.TableRow>
              <Heading onSort={() => {}}>Name</Heading>
            </root.TableRow>
          </root.TableHead>
          <ThemeProvider theme={themes.matrix}>
            <root.TableBody>
              <root.TableRow>
                <root.TableDataCell>Readme</root.TableDataCell>
              </root.TableRow>
            </root.TableBody>
          </ThemeProvider>
        </root.Table>
      </ThemeProvider>
    );
    const html = renderToString(sheet.collectStyles(tree));
    const css = sheet.getStyleTags();
    expect(html).not.toContain('<style');
    expect(css).toContain('border-collapse:collapse');
    expect(css).toContain('display:table-row-group');
    expect(css).toContain('display:table-header-group');
    expect(css).toContain('display:table-row;');
    expect(css).toContain('outline-offset:-6px');
    expect(css).toContain(`--kit95-canvas:${themes.matrix.canvas}`);
    const { getByRole } = render(tree);
    expect(getByRole('columnheader')).toHaveStyle({
      padding: '20px',
      backgroundColor: themes.original.material
    });
    expect(getByRole('cell').parentElement).toHaveStyle({
      color: themes.matrix.canvasText
    });
  } finally {
    sheet.seal();
  }
});
