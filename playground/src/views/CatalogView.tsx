import {
  Button,
  GroupBox,
  Table,
  TableBody,
  TableDataCell,
  TableHead,
  TableHeadCell,
  TableRow
} from 'kit95';
import { useMemo, useState } from 'react';

import type { CatalogItem, ExampleId, WorkbenchComponentId } from '../types';

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    name: 'FilterBar',
    group: 'Inputs',
    keyProps: 'filters, resultCount, onRemove, onClear',
    keyboardModel: 'Enter applies a filter, Escape discards the draft',
    example: 'sync'
  },
  {
    name: 'VersionCompare',
    group: 'Data',
    keyProps: 'before, after, description, reveal',
    keyboardModel:
      'Arrow keys adjust the split, Home and End show each version',
    example: 'sync'
  },
  {
    name: 'TokenField',
    group: 'Inputs',
    keyProps: 'value, query, suggestions, onChange',
    keyboardModel: 'Arrow keys highlight people, Enter adds, Escape closes',
    example: 'share'
  },
  {
    name: 'PresenceGroup',
    group: 'Feedback',
    keyProps: 'people, connection, onRefresh',
    keyboardModel: 'Enter or Space toggles the full roster',
    example: 'share'
  },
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
    keyboardModel: 'Enter or Space to sort or open'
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
  onOpenExample,
  onOpenWorkbench,
  onInspectComponent,
  onOpenCmdk
}: {
  onOpenExample: (id: ExampleId) => void;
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

  const sortHeader = (key: SortKey, label: string) => {
    const active = sortKey === key;
    return (
      <TableHeadCell
        scope='col'
        sort={active ? (sortAsc ? 'asc' : 'desc') : null}
      >
        <button type='button' onClick={() => toggleSort(key)}>
          {label}
          {active && <span aria-hidden='true'>{sortAsc ? ' ^' : ' v'}</span>}
        </button>
      </TableHeadCell>
    );
  };

  return (
    <>
      <div className='pg-page-head'>
        <div>
          <h1>Component catalog</h1>
          <p>
            Sort by component, group or keyboard. Select a row to open the
            workbench, example or inspector.
          </p>
        </div>
        <Button primary onClick={onOpenCmdk}>
          Filter with Ctrl+K
        </Button>
      </div>

      <GroupBox label={`Exported components (${CATALOG_ITEMS.length})`}>
        <div className='pg-table-wrap pg-catalog'>
          <Table aria-label='Component catalog'>
            <TableHead>
              <TableRow>
                {sortHeader('name', 'Component')}
                {sortHeader('group', 'Group')}
                <TableHeadCell scope='col'>Key props</TableHeadCell>
                {sortHeader('keyboardModel', 'Keyboard')}
              </TableRow>
            </TableHead>
            <TableBody>
              {sorted.map(item => (
                <TableRow
                  key={item.name}
                  onClick={event => {
                    if (item.example) {
                      onOpenExample(item.example);
                    } else if (item.workbenchId) {
                      onOpenWorkbench(item.workbenchId);
                    } else {
                      // Clicking any cell should give the drawer a return target.
                      event.currentTarget
                        .querySelector('button')
                        ?.focus({ preventScroll: true });
                      onInspectComponent(item.name);
                    }
                  }}
                >
                  <TableDataCell>
                    <button
                      type='button'
                      aria-label={
                        item.example
                          ? `Open ${item.name} example`
                          : item.workbenchId
                            ? `Open ${item.name} in workbench`
                            : `Inspect ${item.name}`
                      }
                    >
                      {item.name}
                    </button>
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
