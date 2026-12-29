import type { Meta } from '@storybook/react-vite';
import {
  AppBar,
  Button,
  MenuList,
  MenuListItem,
  Separator,
  TextInput,
  Toolbar
} from 'kit95';

import { useStoryMenu } from '../../../../.storybook/useStoryMenu';
import logoIMG from '../../../../packages/kit95/src/assets/images/logo.png';

export default {
  title: 'Environment/AppBar',
  component: AppBar,
  parameters: { exampleSurface: 'desktop' }
} as Meta<typeof AppBar>;

export function Default() {
  const { open, triggerProps, menuProps } = useStoryMenu();

  return (
    <AppBar>
      <Toolbar style={{ justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <Button {...triggerProps} style={{ fontWeight: 'bold' }}>
            <img
              src={logoIMG}
              alt=''
              style={{ height: '20px', marginRight: 4 }}
            />
            Start
          </Button>
          {open && (
            <MenuList
              aria-label='Start'
              style={{
                position: 'absolute',
                width: 'max-content',
                maxWidth: 'none',
                left: '0',
                top: '100%'
              }}
              {...menuProps}
            >
              <MenuListItem>
                <span role='img' aria-label='👨‍💻'>
                  👨‍💻
                </span>
                Profile
              </MenuListItem>
              <MenuListItem>
                <span role='img' aria-label='📁'>
                  📁
                </span>
                My account
              </MenuListItem>
              <Separator />
              <MenuListItem disabled>
                <span role='img' aria-label='🔙'>
                  🔙
                </span>
                Logout
              </MenuListItem>
            </MenuList>
          )}
        </div>

        <TextInput aria-label='Search' placeholder='Search...' width={150} />
      </Toolbar>
    </AppBar>
  );
}

Default.story = {
  name: 'default'
};
