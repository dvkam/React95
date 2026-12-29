import type { Meta } from '@storybook/react-vite';
import { MenuList, MenuListItem, Separator } from 'kit95';
import { useState } from 'react';

export default {
  title: 'Controls/MenuList',
  component: MenuList,
  subcomponents: { MenuListItem }
} as Meta<typeof MenuList>;

export function Default() {
  const [sort, setSort] = useState('Name');
  const [descending, setDescending] = useState(false);
  return (
    <div
      style={{ display: 'grid', gap: 12, justifyItems: 'start', padding: 12 }}
    >
      <MenuList shadow aria-label='Sort files by'>
        {['Name', 'Size', 'Date modified'].map(field => (
          <MenuListItem
            key={field}
            size='md'
            role='menuitemradio'
            aria-checked={sort === field}
            aria-label={field}
            onClick={() => setSort(field)}
          >
            {field}
            <span aria-hidden style={{ width: 28 }}>
              {sort === field && '✓'}
            </span>
          </MenuListItem>
        ))}
        <Separator />
        <MenuListItem size='md' disabled>
          Custom order
        </MenuListItem>
      </MenuList>
      <MenuList inline aria-label='Direction'>
        <MenuListItem
          role='menuitemradio'
          aria-checked={!descending}
          primary={!descending}
          onClick={() => setDescending(false)}
        >
          Ascending
        </MenuListItem>
        <MenuListItem
          role='menuitemradio'
          aria-checked={descending}
          primary={descending}
          onClick={() => setDescending(true)}
        >
          Descending
        </MenuListItem>
      </MenuList>
      <output>
        {sort}, {descending ? 'descending' : 'ascending'}
      </output>
    </div>
  );
}
