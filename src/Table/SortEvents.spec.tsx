import { render, within } from '@testing-library/react';

import { mountTable } from './dom';
import { Table, TableHead, TableHeadCell, TableRow } from './Table';

function setup(renderer: 'React' | 'DOM') {
  const group = document.body.appendChild(document.createElement('fieldset'));
  onTestFinished(() => group.remove());
  const host = group.appendChild(document.createElement('div'));
  const onSort = vi.fn();
  const onClick = vi.fn();
  const capture = vi.fn<(event: { preventDefault(): void }) => void>();
  if (renderer === 'React') {
    render(
      <Table>
        <TableHead>
          <TableRow>
            <TableHeadCell
              onSort={onSort}
              onClick={onClick}
              onClickCapture={capture}
            >
              Name
            </TableHeadCell>
          </TableRow>
        </TableHead>
      </Table>,
      { container: host }
    );
  } else {
    const table = mountTable(host, {
      columns: [{ key: 'name', label: 'Name', onClick }],
      rows: [],
      onSort
    });
    within(host).getByRole('table').addEventListener('click', capture, true);
    onTestFinished(() => table.destroy());
  }
  const button = within(host).getByRole('button', { name: 'Name' });
  const arrow = button.querySelector('span');
  if (!arrow) throw new Error('Missing sort arrow');
  return { group, host, button, arrow, onSort, onClick, capture };
}

describe.each(['React', 'DOM'] as const)('%s sort buttons', renderer => {
  it('honors canceled clicks and keeps the heading click in bubbling order', () => {
    const { arrow, onSort, onClick, capture } = setup(renderer);
    capture.mockImplementationOnce(event => event.preventDefault());
    arrow.click();
    expect(onSort).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledOnce();
    onClick.mockClear();
    arrow.click();
    expect(onSort).toHaveBeenCalledOnce();
    expect(onSort).toHaveBeenCalledBefore(onClick);
    const click = { type: 'click', target: arrow };
    const sort = { column: 'name', direction: 'asc' };
    expect(onSort).toHaveBeenCalledWith(
      expect.objectContaining(renderer === 'React' ? click : sort)
    );
  });

  it('checks inherited disabling at activation, including the first legend exception', () => {
    const { group, host, button, arrow, onSort, capture } = setup(renderer);
    capture.mockImplementationOnce(() => {
      group.disabled = true;
    });
    button.click();
    expect(onSort).not.toHaveBeenCalled();
    const first = group.appendChild(document.createElement('legend'));
    const second = group.appendChild(document.createElement('legend'));
    second.append(host);
    arrow.click();
    expect(onSort).not.toHaveBeenCalled();
    first.append(host);
    arrow.click();
    expect(onSort).toHaveBeenCalledOnce();
  });
});
