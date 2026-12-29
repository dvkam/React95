import { render } from '@testing-library/react';

import { injectStyle } from '../../test/injectStyle';
import { Avatar } from './Avatar';

import css from './Avatar.css?raw';

beforeAll(() => injectStyle(css));

describe('<Avatar />', () => {
  it('should render component', () => {
    const { container } = render(<Avatar />);

    expect(container).toBeInTheDocument();
  });

  it('should render children', () => {
    const { container } = render(<Avatar>Avatar children</Avatar>);
    const avatarEl = container.firstElementChild;

    expect(avatarEl?.innerHTML).toBe('Avatar children');
  });

  it('should handle border properly', () => {
    const { container, rerender } = render(<Avatar noBorder={false} />);
    const avatarEl = container.firstElementChild;

    expect(avatarEl).toHaveStyle({
      borderTopColor: 'rgb(128, 128, 128)',
      borderTopWidth: '2px'
    });

    rerender(<Avatar noBorder />);

    expect(avatarEl).not.toHaveStyle({ borderTopWidth: '2px' });
  });

  it('should handle square properly', () => {
    const { container, rerender } = render(<Avatar square />);
    const avatarEl = container.firstElementChild;

    expect(avatarEl).toHaveStyle({ borderRadius: '0px' });

    rerender(<Avatar square={false} />);

    expect(avatarEl).toHaveStyle({ borderRadius: '50%' });
  });

  it('should render with source', async () => {
    const catImage = '/avatar-cat.svg';
    const { findByAltText } = render(
      <Avatar src={catImage} alt='cat avatar' />
    );
    const imageEl = (await findByAltText('cat avatar')) as HTMLImageElement;

    expect(imageEl).toHaveAttribute('src', catImage);
    expect(imageEl.parentElement).not.toHaveAttribute('src');
    expect(imageEl).toHaveStyle({ display: 'block', objectFit: 'contain' });
  });

  it('should render source with priority over children', () => {
    const catImage = '/avatar-cat.svg';
    const { queryByText } = render(
      <Avatar src={catImage} alt='cat avatar'>
        Cats are cool
      </Avatar>
    );
    const content = queryByText(/cats are cool/i);

    expect(content).toBeNull();
  });

  describe('prop: size', () => {
    it('should set proper size', () => {
      const { container } = render(<Avatar size='85%' />);
      const avatarEl = container.firstElementChild;

      expect(avatarEl).toHaveStyle({ width: '85%' });
      expect(avatarEl).toHaveStyle({ height: '85%' });
    });

    it('when passed a number, sets size in px', () => {
      const { container } = render(<Avatar size={25} />);
      const avatarEl = container.firstElementChild;

      expect(avatarEl).toHaveStyle({ width: '25px' });
      expect(avatarEl).toHaveStyle({ height: '25px' });
    });
  });

  it('switches between a decorative image and initials without leaking sizing props', () => {
    const { container, rerender } = render(
      <Avatar as='span' square noBorder size={40} src='/avatar-cat.svg' />
    );
    const avatar = container.firstElementChild;
    expect(avatar?.tagName).toBe('SPAN');
    expect(avatar).toHaveClass('kit95-avatar');
    expect(avatar?.firstElementChild).toHaveAttribute('alt', '');
    expect(avatar).not.toHaveAttribute('noBorder');
    expect(avatar).not.toHaveAttribute('size');
    expect(avatar).not.toHaveAttribute('square');
    rerender(<Avatar as='span'>MK</Avatar>);
    expect(avatar).toHaveTextContent('MK');
    expect(avatar).toHaveStyle({
      display: 'flex',
      width: '35px',
      height: '35px'
    });
  });
});
