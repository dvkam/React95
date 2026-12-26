import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import {
  Button,
  MenuList,
  MenuListItem,
  ScrollView,
  Separator,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader
} from 'react95';
import styled from 'styled-components';

const Wrapper = styled.div`
  padding: 5rem;
  background: ${({ theme }) => theme.material};
  #default-buttons button {
    margin-bottom: 1rem;
    margin-right: 1rem;
  }

  #cutout {
    background: ${({ theme }) => theme.canvas};
    padding: 1rem;
    width: 100%;
    max-width: 300px;
    box-sizing: border-box;
  }
`;

export default {
  title: 'Controls/Button',
  component: Button,
  parameters: {
    controls: {
      expanded: true
    }
  },
  argTypes: {
    children: {
      control: 'text',
      description: 'Button label or content',
      table: {
        type: { summary: 'ReactNode' }
      }
    },
    variant: {
      control: 'inline-radio',
      options: ['default', 'raised', 'flat', 'thin'],
      description: "Visual button style (deprecated 'menu' maps to 'thin')",
      table: {
        type: { summary: "'default' | 'raised' | 'flat' | 'thin'" },
        defaultValue: { summary: "'default'" }
      }
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      description: 'Button height (28px, 36px, or 44px)',
      table: {
        type: { summary: "'sm' | 'md' | 'lg'" },
        defaultValue: { summary: "'md'" }
      }
    },
    primary: {
      control: 'boolean',
      description: 'Highlight as the primary action',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    },
    active: {
      control: 'boolean',
      description: 'Render in the pressed state',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    },
    disabled: {
      control: 'boolean',
      description: 'Disable interaction and show disabled styling',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    },
    fullWidth: {
      control: 'boolean',
      description: 'Stretch the button to fill its container width',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    },
    square: {
      control: 'boolean',
      description: 'Render with equal width and height for icon buttons',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    },
    type: {
      control: 'inline-radio',
      options: ['button', 'submit', 'reset'],
      description: 'HTML button type attribute',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: "'button'" }
      }
    },
    onClick: {
      control: false,
      table: {
        category: 'Events'
      }
    },
    onTouchStart: {
      control: false,
      table: {
        category: 'Events'
      }
    },
    as: {
      control: false,
      description:
        'Polymorphic prop to render a different HTML element or React component',
      table: {
        category: 'Advanced',
        type: { summary: 'string | ComponentType' },
        defaultValue: { summary: "'button'" }
      }
    },
    forwardedAs: {
      table: { disable: true }
    },
    theme: {
      table: { disable: true }
    }
  },
  decorators: [story => <Wrapper>{story()}</Wrapper>]
} as Meta<typeof Button>;

type Story = StoryObj<typeof Button>;

export const Default: Story = {
  args: {
    children: 'Default',
    variant: 'default',
    size: 'md',
    primary: false,
    active: false,
    disabled: false,
    fullWidth: false,
    square: false,
    type: 'button'
  }
};

export function States() {
  return (
    <div id='default-buttons'>
      <Button>Default</Button>
      <br />
      <Button primary>Primary</Button>
      <br />
      <Button disabled>Disabled</Button>
      <br />
      <Button active>Active</Button>
      <br />
      <Button square>
        <span role='img' aria-label='recycle'>
          ♻︎
        </span>
      </Button>
      <br />
      <Button fullWidth>Full width</Button>
      <br />
      <Button size='sm'>Size small</Button>
      <Button size='lg'>Size large</Button>
    </div>
  );
}

States.story = {
  name: 'states'
};

States.parameters = {
  controls: {
    disable: true
  }
};

export function Raised() {
  return (
    <div id='default-buttons'>
      <Button variant='raised'>Default</Button>
      <br />
      <Button variant='raised' primary>
        Primary
      </Button>
      <br />
      <Button variant='raised' disabled>
        Disabled
      </Button>
      <br />
      <Button variant='raised' active>
        Active
      </Button>
      <br />
      <Button variant='raised' square>
        <span role='img' aria-label='recycle'>
          ♻︎
        </span>
      </Button>
      <br />
      <Button variant='raised' fullWidth>
        Full width
      </Button>
      <br />
      <Button variant='raised' size='sm'>
        Size small
      </Button>
      <Button variant='raised' size='lg'>
        Size large
      </Button>
    </div>
  );
}

Raised.story = {
  name: 'raised'
};

Raised.parameters = {
  controls: {
    disable: true
  }
};

export function Flat() {
  return (
    <Window style={{ maxWidth: '100%' }}>
      <WindowContent>
        <ScrollView id='cutout'>
          <p style={{ lineHeight: 1.3 }}>
            When you want to use Buttons on a light background (like scrollable
            content), just use the flat variant:
          </p>
          <div
            style={{
              marginTop: '1.5rem'
            }}
          >
            <Toolbar style={{ flexWrap: 'wrap', rowGap: '0.5rem' }}>
              <Button variant='flat' primary style={{ marginRight: '0.5rem' }}>
                Primary
              </Button>
              <Button variant='flat' style={{ marginRight: '0.5rem' }}>
                Regular
              </Button>
              <Button variant='flat' disabled>
                Disabled
              </Button>
            </Toolbar>
          </div>
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Flat.story = {
  name: 'flat'
};

Flat.parameters = {
  controls: {
    disable: true
  }
};

const imageSrc =
  'https://image.freepik.com/foto-gratuito/la-frutta-fresca-del-kiwi-tagliata-a-meta-con-la-decorazione-completa-del-pezzo-e-bella-sulla-tavola-di-legno_47436-1.jpg';
export function Thin() {
  const [open, setOpen] = useState(false);

  return (
    <Window style={{ maxWidth: '250px' }}>
      <WindowHeader>
        <span role='img' aria-label='Kiwi'>
          🥝
        </span>
        Kiwi.app
      </WindowHeader>
      <Toolbar noPadding>
        <Button variant='thin' disabled>
          Upload
        </Button>
        <Button variant='thin' disabled>
          Save
        </Button>
        <div
          style={{
            position: 'relative',
            display: 'inline-block',
            alignSelf: 'left'
          }}
        >
          <Button
            variant='thin'
            onClick={() => setOpen(!open)}
            size='sm'
            active={open}
          >
            Share
          </Button>
          {open && (
            <MenuList
              style={{
                position: 'absolute',
                right: '0',
                top: '100%',
                zIndex: '9999'
              }}
              onClick={() => setOpen(false)}
            >
              <MenuListItem size='sm'>Copy link</MenuListItem>
              <Separator />
              <MenuListItem size='sm'>Facebook</MenuListItem>
              <MenuListItem size='sm'>Twitter</MenuListItem>
              <MenuListItem size='sm'>Instagram</MenuListItem>
              <Separator />
              <MenuListItem size='sm' disabled>
                MySpace
              </MenuListItem>
            </MenuList>
          )}
        </div>
      </Toolbar>
      <WindowContent style={{ padding: '0.25rem' }}>
        <ScrollView>
          <img
            style={{ width: '100%', height: '1uto', display: 'block' }}
            src={imageSrc}
            alt='kiwi'
          />
        </ScrollView>
      </WindowContent>
    </Window>
  );
}

Thin.story = {
  name: 'thin'
};

Thin.parameters = {
  controls: {
    disable: true
  }
};
