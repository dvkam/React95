import { fireEvent, within } from '@testing-library/react';

import { enhanceTabs } from './enhance';
import { renderTabLinks, renderTabs } from './server';

const general = {
  panelId: 'general',
  label: ['Tray ', 1],
  panel: 'Print both sides.'
};
const paper = { panelId: '紙-100%', label: 'Paper', panel: 'A4' };
const settings = { ariaLabel: 'Print settings', items: [general, paper] };

function mount(html = renderTabs(settings), hash = '') {
  const before = window.location.href;
  const host = document.body.appendChild(document.createElement('main'));
  host.innerHTML = html;
  const root = host.firstElementChild as HTMLElement;
  window.history.replaceState(null, '', '#' + hash);
  const view = within(root);
  let control: ReturnType<typeof enhanceTabs> | undefined;
  onTestFinished(() => {
    control?.destroy();
    host.remove();
    window.history.replaceState(null, '', before);
  });
  return {
    root,
    view,
    start: (initialPanelId?: string) => {
      control = enhanceTabs(root, { initialPanelId });
      return control;
    },
    selected: () => view.getByRole('tab', { selected: true }),
    panel: () => view.getByRole('tabpanel'),
    navigate: (hash: string) => {
      window.history.replaceState(null, '', '#' + hash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };
}

describe('server tabs', () => {
  it('renders searchable named sections with native links and no tab roles', () => {
    const { view } = mount();
    expect(
      view.getByRole('navigation', { name: 'Print settings' })
    ).toHaveClass('kit95-tabs');
    expect(view.getByRole('link', { name: 'Tray 1' })).toHaveAttribute(
      'href',
      '#general'
    );
    expect(view.getByRole('link', { name: 'Paper' })).toHaveAttribute(
      'href',
      '#' + encodeURIComponent(paper.panelId)
    );
    expect(view.getByRole('region', { name: 'Tray 1' })).toHaveTextContent(
      general.panel
    );
    expect(view.getByRole('region', { name: 'Paper' })).toHaveTextContent(
      paper.panel
    );
    expect(view.queryByRole('tablist')).toBeNull();
  });

  it('escapes labels, IDs and text in sections', () => {
    const unsafe = '<img src=x onerror=alert(1)>';
    const id = 'a&"<\'b';
    const { root, view, start, panel } = mount(
      renderTabs({
        ariaLabel: unsafe,
        items: [
          {
            panelId: id,
            id: 'custom-tab',
            label: unsafe,
            className: 'one" hidden="',
            title: unsafe,
            panel: [unsafe, 0],
            panelClassName: 'notes'
          }
        ]
      })
    );
    expect(root.querySelector('img')).toBeNull();
    expect(view.getByRole('link', { name: unsafe })).toHaveAttribute(
      'title',
      unsafe
    );
    start();
    expect(panel()).toHaveAttribute('aria-labelledby', 'custom-tab');
    expect(panel()).toHaveClass('notes', 'kit95-tab-body');
    expect(panel().id).toBe(id);
    expect(panel().textContent).toBe(unsafe + '0');
  });

  it('rejects duplicate IDs across links and panels and invalid fragment targets', () => {
    for (const panelId of ['', 'a b', 'a\tb', 'general', 'general-tab']) {
      expect(() =>
        renderTabs({ ...settings, items: [general, { ...paper, panelId }] })
      ).toThrow(/ID/);
    }
    expect(() => renderTabLinks({ ...settings, items: [] })).toThrow(/section/);
  });

  it('adopts the initial fragment, follows history and restores native markup once', () => {
    const { root, view, start, selected, panel, navigate } = mount(
      undefined,
      encodeURIComponent(paper.panelId)
    );
    const original = root.innerHTML;
    const link = view.getByRole('link', { name: 'Paper' });
    const section = view.getByRole('region', { name: 'Paper' });
    const control = start();
    expect(selected()).toBe(link);
    expect(panel()).toBe(section);
    expect(panel()).toHaveAttribute('tabindex', '0');
    expect(selected()).toHaveAttribute('aria-controls', panel().id);
    expect(() => enhanceTabs(root)).toThrow(/without a controller/);
    selected().focus();
    fireEvent.keyDown(selected(), { key: 'Home' });
    expect(selected()).toHaveTextContent('Tray 1');
    expect(window.location.hash).toBe('#general');
    expect(selected()).toHaveFocus();
    navigate(encodeURIComponent(paper.panelId));
    expect(selected()).toBe(link);
    expect(link).toHaveFocus();
    navigate('%ZZ');
    expect(selected()).toBe(link);
    navigate('');
    expect(selected()).toHaveTextContent('Tray 1');
    control.destroy();
    control.destroy();
    navigate('general');
    expect(root.innerHTML).toBe(original);
    const again = start();
    control.destroy();
    expect(selected()).toHaveTextContent('Tray 1');
    again.destroy();
    expect(view.getAllByRole('region')).toHaveLength(2);
  });

  it('keeps the selected section after a reorder without touching history', () => {
    const { view, start, panel, selected } = mount();
    const paperLink = view.getByRole('link', { name: 'Paper' });
    const control = start();
    const id = panel().id;
    const before = window.location.href;
    const length = window.history.length;
    control.destroy();
    paperLink.parentElement?.prepend(paperLink);
    start(id);
    expect(panel()).toHaveAttribute('id', general.panelId);
    expect(window.location.href).toBe(before);
    expect(window.history.length).toBe(length);
    fireEvent.keyDown(selected(), { key: 'Home' });
    expect(selected()).toBe(paperLink);
  });

  it('uses the requested panel once and falls back to the fragment for missing IDs', () => {
    const { start, panel, navigate } = mount(undefined, general.panelId);
    const control = start(paper.panelId);
    expect(panel()).toHaveAttribute('id', paper.panelId);
    expect(window.location.hash).toBe('#general');
    navigate(general.panelId);
    expect(panel()).toHaveAttribute('id', general.panelId);
    control.destroy();
    navigate(encodeURIComponent(paper.panelId));
    start('general-tab');
    expect(panel()).toHaveAttribute('id', paper.panelId);
  });

  it('honors canceled clicks, keyboard modifiers and right-to-left navigation', () => {
    const third = { panelId: 'quality', label: 'Quality', panel: 'Draft' };
    const { view, start, selected } = mount(
      renderTabs({ ...settings, items: [general, paper, third] })
    );
    const list = view.getByRole('navigation');
    list.style.direction = 'rtl';
    const link = view.getByRole('link', { name: 'Paper' });
    link.addEventListener('click', event => event.preventDefault(), {
      once: true
    });
    start();
    selected().focus();
    fireEvent.click(link);
    expect(selected()).toHaveTextContent('Tray 1');
    expect(fireEvent.keyDown(selected(), { key: 'End', ctrlKey: true })).toBe(
      true
    );
    expect(
      fireEvent.keyDown(selected(), { key: 'ArrowRight', isComposing: true })
    ).toBe(true);
    expect(fireEvent.keyDown(link, { key: ' ', keyCode: 229 })).toBe(true);
    expect(selected()).toHaveTextContent('Tray 1');
    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
    expect(selected()).toHaveTextContent('Quality');
    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
    expect(selected()).toBe(link);
    expect(fireEvent.keyDown(link, { key: ' ' })).toBe(false);
  });

  it('keeps form drafts through adoption, history changes and teardown', () => {
    const { root, view, start, selected, navigate } = mount(
      '<form>' +
        renderTabLinks(settings) +
        '<section class="kit95-tab-body" id="general"><input name="copies" value="2" required></section>' +
        '<section class="kit95-tab-body" id="紙-100%" tabindex="-1"><input name="size" id="size" required></section></form>',
      'general'
    );
    const [copies, size] = view.getAllByRole<HTMLInputElement>('textbox');
    if (!copies || !size) throw new Error('Missing test fields.');
    size.value = 'draft';
    size.focus();
    const control = start(general.panelId);
    expect(selected()).toHaveTextContent('Paper');
    expect(size).toHaveFocus();
    fireEvent.click(selected());
    expect(window.location.hash).toBe('#' + encodeURIComponent(paper.panelId));
    const length = window.history.length;
    fireEvent.click(selected());
    expect(window.history.length).toBe(length);
    navigate('general');
    expect(selected()).toHaveFocus();
    expect(new FormData(root as HTMLFormElement).get('size')).toBe('draft');
    navigate('size');
    expect(selected()).toHaveTextContent('Paper');
    copies.value = '';
    size.value = '';
    expect((root as HTMLFormElement).checkValidity()).toBe(false);
    expect(selected()).toHaveTextContent('Tray 1');
    control.destroy();
    fireEvent.invalid(size);
    expect(copies).toBeVisible();
    expect(size).toBeVisible();
  });

  it('follows router and page-cache navigation to nested fields without adding history', () => {
    const { root, start } = mount();
    const paperPanel = root.querySelectorAll('section')[1];
    if (!paperPanel) throw new Error('Missing Paper panel.');
    const nested = paperPanel.appendChild(document.createElement('div'));
    nested.innerHTML =
      renderTabLinks({
        ariaLabel: 'Stock',
        items: [
          { label: 'Sheets', panelId: 'sheets' },
          { label: 'Roll', panelId: 'roll' }
        ]
      }) +
      '<section id="sheets">A4</section><section id="roll"><input id="length" value="15"></section>';
    const field = nested.querySelector('input');
    const outer = start();
    const inner = enhanceTabs(nested);
    onTestFinished(() => inner.destroy());
    expect(field).not.toBeVisible();
    const state = { route: 'print' };
    window.history.replaceState(state, '', '#length');
    const length = window.history.length;
    outer.sync();
    inner.sync();
    expect(field).toBeVisible();
    field?.focus();
    window.history.replaceState(state, '', '#general');
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true })
    );
    expect(field).not.toBeVisible();
    expect(document.activeElement).toHaveTextContent('Tray 1');
    expect(window.history.length).toBe(length);
    expect(window.history.state).toEqual(state);
    inner.destroy();
    outer.destroy();
    outer.sync();
    inner.sync();
    expect(field).toBeVisible();
    expect(root.querySelector('[aria-selected]')).toBeNull();
  });

  it('leaves invalid or disconnected native links alone', () => {
    const { root, view, start } = mount();
    const link = view.getByRole('link', { name: 'Paper' });
    link.setAttribute('href', '/elsewhere');
    const before = root.innerHTML;
    expect(start).toThrow(/section/);
    expect(root.innerHTML).toBe(before);
    link.setAttribute('href', '#general');
    expect(start).toThrow(/section/);
    link.setAttribute('href', '#' + encodeURIComponent(paper.panelId));
    root.remove();
    expect(start).toThrow(/section/);
  });
});
