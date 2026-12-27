import { useMemo, useState } from 'react';
import {
  Button,
  GroupBox,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from 'react95';

import type { CatalogItem, WorkbenchComponentId } from '../types';

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    name: 'Button',
    group: 'Inputs',
    keyProps: 'variant, size, primary, active, disabled, square, fullWidth',
    keyboardModel: 'Space and Enter activate',
    workbenchId: 'button'
  },
  {
    name: 'TextInput',
    group: 'Inputs',
    keyProps: 'variant, multiline, fullWidth, disabled, shadow',
    keyboardModel: 'Native input or textarea editing',
    workbenchId: 'textInput'
  },
  {
    name: 'Select',
    group: 'Inputs',
    keyProps: 'options, value, onChange, variant, menuMaxHeight, width',
    keyboardModel: 'Up, Down, Enter, Escape, Home, End',
    workbenchId: 'select'
  },
  {
    name: 'Checkbox',
    group: 'Inputs',
    keyProps: 'checked, indeterminate, variant, disabled, label',
    keyboardModel: 'Space toggles checked state',
    workbenchId: 'choice'
  },
  {
    name: 'Radio',
    group: 'Inputs',
    keyProps: 'checked, value, name, variant, disabled, label',
    keyboardModel: 'Arrow keys move within radio group',
    workbenchId: 'choice'
  },
  {
    name: 'Slider',
    group: 'Inputs',
    keyProps: 'min, max, step, value, marks, orientation, variant',
    keyboardModel: 'Arrow, PageUp, PageDown, Home, End'
  },
  {
    name: 'ProgressBar',
    group: 'Feedback',
    keyProps: 'value, variant (default | tile), hideValue, shadow',
    keyboardModel: 'Read-only status indicator',
    workbenchId: 'progressBar'
  },
  {
    name: 'Tabs',
    group: 'Navigation',
    keyProps: 'value, onChange, rows, Tab, TabBody',
    keyboardModel: 'Tab focus, Space or Enter selects',
    workbenchId: 'tabs'
  },
  {
    name: 'TreeView',
    group: 'Navigation',
    keyProps: 'tree, selected, expanded, onNodeSelect, onNodeToggle',
    keyboardModel: 'Tab focus, Enter or Space selects'
  },
  {
    name: 'MenuList',
    group: 'Navigation',
    keyProps: 'fullWidth, inline, shadow, MenuListItem',
    keyboardModel: 'Menu container with MenuListItem triggers'
  },
  {
    name: 'Window',
    group: 'Layout',
    keyProps: 'resizable, shadow, WindowHeader, WindowContent',
    keyboardModel: 'Container for dialogs and desktop windows'
  },
  {
    name: 'AppBar',
    group: 'Layout',
    keyProps: 'position, fixed, Toolbar',
    keyboardModel: 'Top or bottom application bar'
  },
  {
    name: 'Frame',
    group: 'Layout',
    keyProps: 'variant (window | button | field | status), shadow',
    keyboardModel: 'Beveled surface container'
  },
  {
    name: 'GroupBox',
    group: 'Layout',
    keyProps: 'label, variant (default | flat), disabled',
    keyboardModel: 'Semantic fieldset with legend'
  },
  {
    name: 'Table',
    group: 'Data',
    keyProps: 'TableHead, TableBody, TableRow, TableHeadCell, TableDataCell',
    keyboardModel: 'Sortable header cells and row click'
  },
  {
    name: 'Tooltip',
    group: 'Feedback',
    keyProps: 'text, position, enterDelay, leaveDelay',
    keyboardModel: 'Hover and focus listeners'
  },
  {
    name: 'Counter',
    group: 'Data',
    keyProps: 'value, minLength, size',
    keyboardModel: 'Seven-segment numeric display'
  },
  {
    name: 'Monitor',
    group: 'Layout',
    keyProps: 'backgroundStyles',
    keyboardModel: 'Decorative CRT frame'
  }
];

type SortKey = 'name' | 'group' | 'keyboardModel';

export function CatalogView({
  onOpenWorkbench,
  onInspectComponent,
  onOpenCmdk
}: {
  onOpenWorkbench: (id: WorkbenchComponentId) => void;
  onInspectComponent: (name: string) => void;
  onOpenCmdk: () => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = useMemo(() => {
    return [...CATALOG_ITEMS].sort((a, b) => {
      const cmp = a[sortKey].localeCompare(b[sortKey]);
      return sortAsc ? cmp : -cmp;
    });
  }, [sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(v => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Component catalog</h1>
          <p>
            Exported React95 components rendered in a real sortable Table. Click
            a column header to sort, or click a row to inspect.
          </p>
        </div>
        <Button primary onClick={onOpenCmdk}>
          Filter with Ctrl+K
        </Button>
      </div>

      <GroupBox label={`Exported components (${CATALOG_ITEMS.length})`}>
        <div className='pg-table-wrap'>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeadCell onClick={() => toggleSort('name')}>
                  Component {sortKey === 'name' ? (sortAsc ? '^' : 'v') : ''}
                </TableHeadCell>
                <TableHeadCell onClick={() => toggleSort('group')}>
                  Group {sortKey === 'group' ? (sortAsc ? '^' : 'v') : ''}
                </TableHeadCell>
                <TableHeadCell>Key props</TableHeadCell>
                <TableHeadCell onClick={() => toggleSort('keyboardModel')}>
                  Keyboard{' '}
                  {sortKey === 'keyboardModel' ? (sortAsc ? '^' : 'v') : ''}
                </TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sorted.map(item => (
                <TableRow
                  key={item.name}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    if (item.workbenchId) {
                      onOpenWorkbench(item.workbenchId);
                    } else {
                      onInspectComponent(item.name);
                    }
                  }}
                >
                  <TableDataCell style={{ fontWeight: 700 }}>
                    {item.name}
                  </TableDataCell>
                  <TableDataCell>{item.group}</TableDataCell>
                  <TableDataCell style={{ fontSize: 12 }}>
                    {item.keyProps}
                  </TableDataCell>
                  <TableDataCell style={{ fontSize: 12 }}>
                    {item.keyboardModel}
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
