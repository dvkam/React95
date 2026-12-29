import { render, within } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';

import styleReset from '../../../../packages/kit95/src/common/styleReset';
import themes from '../../../../packages/kit95/src/common/themes';
import {
  themesToCss,
  themeToCss
} from '../../../../packages/kit95/src/common/themes/css';
import { injectStyle } from '../../test/injectStyle';
import { mountScrollView } from './dom';
import {
  SCROLL_VIEW_CLASS_NAME,
  SCROLL_VIEW_CONTENT_CLASS_NAME,
  ScrollView
} from './ScrollView';

import scrollViewCss from './ScrollView.css?raw';

describe('<ScrollView />', () => {
  beforeAll(() => injectStyle(scrollViewCss));

  it('should render scrollview', () => {
    const { container } = render(<ScrollView />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toBeInTheDocument();
    expect(scrollView).toHaveClass(SCROLL_VIEW_CLASS_NAME);
    expect(scrollView?.firstElementChild).toHaveClass(
      SCROLL_VIEW_CONTENT_CLASS_NAME
    );
  });

  it.each(['React', 'DOM'])(
    'names the scrolling area and keeps its position across %s updates',
    renderer => {
      const ui = render(null);
      const control =
        renderer === 'DOM' ? mountScrollView(ui.container) : undefined;
      onTestFinished(() => control?.destroy());
      function update(scrollLabel?: string) {
        const props = {
          role: 'group',
          'aria-label': 'Files',
          tabIndex: -1,
          children: 'Drafts',
          scrollLabel
        };
        if (control) control.update(props);
        else ui.rerender(<ScrollView {...props} />);
      }

      update();
      const outer = ui.getByRole('group', { name: 'Files' });
      const content = ui.getByText('Drafts');
      expect(content).not.toHaveAttribute('tabindex');
      update(' Notes ');
      expect(ui.getByRole('region', { name: 'Notes' })).toBe(content);
      expect(content.tabIndex).toBe(0);
      expect(outer).toHaveAttribute('tabindex', '-1');
      expect(outer).not.toHaveAttribute('scrolllabel');
      content.focus();
      content.scrollTop = 42;
      update('Review');
      expect(ui.getByRole('region', { name: 'Review' })).toBe(content);
      expect(content).toHaveFocus();
      expect(content.scrollTop).toBe(42);
      for (const empty of ['  ', undefined]) {
        update('Notes');
        update(empty);
        expect(content).not.toHaveAttribute('role');
        expect(content).not.toHaveAttribute('aria-label');
        expect(content).not.toHaveAttribute('tabindex');
      }
    }
  );

  it('renders a named keyboard target on the server', () => {
    const host = document.createElement('div');
    const label = 'Drafts & "notes"';
    host.innerHTML = renderToString(
      <ScrollView scrollLabel={label}>Read me</ScrollView>
    );
    const content = within(host).getByRole('region', { name: label });
    expect(content).toHaveClass(SCROLL_VIEW_CONTENT_CLASS_NAME);
    expect(content).toHaveAttribute('tabindex', '0');
    expect(content).toHaveTextContent('Read me');
  });

  it('should render custom styles', () => {
    const { container } = render(
      <ScrollView style={{ backgroundColor: 'papayawhip' }} />
    );
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveAttribute(
      'style',
      'background-color: papayawhip;'
    );
  });

  it('should render children', async () => {
    const { findByText } = render(
      <ScrollView>
        <span>Cool ScrollView</span>
      </ScrollView>
    );
    const content = await findByText(/cool scrollview/i);

    expect(content).toBeInTheDocument();
    expect(content.parentElement).toHaveClass(SCROLL_VIEW_CONTENT_CLASS_NAME);
  });

  it('should render custom props', () => {
    const customProps = { title: 'scrollview' };
    const { container } = render(<ScrollView {...customProps} />);
    const scrollView = container.firstElementChild;

    expect(scrollView).toHaveAttribute('title', 'scrollview');
  });

  it('merges className without duplicating kit95-scrollview', () => {
    const { container: merged } = render(
      <ScrollView className='custom-pane'>Merged</ScrollView>
    );
    expect(merged.firstElementChild).toHaveClass(
      SCROLL_VIEW_CLASS_NAME,
      'custom-pane'
    );

    const { container: deduped } = render(
      <ScrollView className={`${SCROLL_VIEW_CLASS_NAME} custom-pane`}>
        Deduped
      </ScrollView>
    );
    expect((deduped.firstElementChild as HTMLElement).className).toBe(
      `${SCROLL_VIEW_CLASS_NAME} custom-pane`
    );
  });

  it('controls shadow with data-shadow without leaking shadow prop', () => {
    const { container, rerender } = render(<ScrollView>Default</ScrollView>);
    const scrollView = container.firstElementChild as HTMLElement;

    expect(scrollView).not.toHaveAttribute('data-shadow');
    expect(scrollView).not.toHaveAttribute('shadow');

    rerender(<ScrollView shadow={false}>Flat shadow</ScrollView>);

    expect(scrollView).toHaveAttribute('data-shadow', 'false');
    expect(scrollView).not.toHaveAttribute('shadow');
  });

  it('forwards ref and supports polymorphic as prop', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ScrollView as='section' ref={ref} shadow={false}>
        Section view
      </ScrollView>
    );
    const el = container.firstElementChild as HTMLElement;

    expect(el.tagName).toBe('SECTION');
    expect(el).toHaveClass(SCROLL_VIEW_CLASS_NAME);
    expect(el).toHaveAttribute('data-shadow', 'false');
    expect(ref.current).toBe(el);
  });

  it('beats styleReset element rules for plain HTML scrollviews', () => {
    const removeReset = injectStyle(styleReset);
    const removeTheme = injectStyle(themeToCss(themes.original));
    try {
      const { container } = render(
        <div className={SCROLL_VIEW_CLASS_NAME}>
          <div className={SCROLL_VIEW_CONTENT_CLASS_NAME}>Plain HTML</div>
        </div>
      );
      const outer = container.firstElementChild as HTMLElement;
      const inner = outer.firstElementChild as HTMLElement;

      expect(getComputedStyle(outer).padding).toBe('2px');
      expect(getComputedStyle(outer).borderTopWidth).toBe('2px');
      expect(getComputedStyle(outer).borderTopStyle).toBe('solid');
      expect(getComputedStyle(inner).padding).toBe('4px');
      expect(getComputedStyle(inner).overflow).toBe('auto');
      expect(scrollViewCss).toContain('var(--kit95-border-dark, #848584)');
      expect(scrollViewCss).toContain('var(--kit95-border-darkest, #0a0a0a)');
      expect(scrollViewCss).toContain('var(--kit95-material-text, #0a0a0a)');
    } finally {
      removeTheme();
      removeReset();
    }
  });

  it('applies theme tokens via static themes CSS for plain HTML', () => {
    const removeAllThemes = injectStyle(themesToCss(themes));
    try {
      const { container } = render(
        <div data-kit95-theme='tokyoDark'>
          <div className={SCROLL_VIEW_CLASS_NAME}>
            <div className={SCROLL_VIEW_CONTENT_CLASS_NAME}>Tokyo Dark</div>
          </div>
        </div>
      );
      const wrapper = container.firstElementChild as HTMLElement;
      expect(
        getComputedStyle(wrapper).getPropertyValue('--kit95-border-dark').trim()
      ).toBe(themes.tokyoDark.borderDark);
      expect(
        getComputedStyle(wrapper).getPropertyValue('--kit95-material').trim()
      ).toBe(themes.tokyoDark.material);
    } finally {
      removeAllThemes();
    }
  });

  it('renders the chosen element and shadow setting on the server', () => {
    const html = renderToString(
      <ScrollView as='section' shadow={false}>
        Docs
      </ScrollView>
    );
    expect(html).toContain('<section');
    expect(html).toContain('data-shadow="false"');
    expect(html).toContain(SCROLL_VIEW_CONTENT_CLASS_NAME);
    expect(html).not.toContain('<style');
  });
});
