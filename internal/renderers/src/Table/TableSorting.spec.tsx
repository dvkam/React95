import { fireEvent, render, within } from '@testing-library/react';
import * as root from 'kit95';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import themes from '../../../../packages/kit95/src/common/themes';
import { themesToCss } from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';
import * as standalone from './Table';

import tableCss from './Table.css?raw';

beforeAll(() => injectStyle([themesToCss(themes), tableCss].join('\n')));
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

it('keeps nested theme colors and custom header styles', () => {
  const tree = (
    <root.Table data-kit95-theme='original'>
      <root.TableHead>
        <root.TableRow>
          <root.TableHeadCell style={{ padding: 20 }} onSort={() => {}}>
            Name
          </root.TableHeadCell>
        </root.TableRow>
      </root.TableHead>
      <root.TableBody data-kit95-theme='matrix'>
        <root.TableRow>
          <root.TableDataCell>Readme</root.TableDataCell>
        </root.TableRow>
      </root.TableBody>
    </root.Table>
  );
  const html = renderToString(tree);
  expect(html).not.toContain('<style');
  expect(html).toContain('data-kit95-theme="matrix"');
  const { getByRole } = render(tree);
  expect(getByRole('columnheader')).toHaveStyle({
    padding: '20px',
    backgroundColor: themes.original.material
  });
  expect(getByRole('cell').parentElement).toHaveStyle({
    color: themes.matrix.canvasText
  });
});
