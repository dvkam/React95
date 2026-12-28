import { fireEvent, within } from '@testing-library/react';

import { mountTabs, type TabsOptions } from './dom';

const general = {
  value: 'general',
  label: 'General',
  panel: 'General options'
};
const sound = { value: 'sound', label: 'Sound', panel: 'Audio options' };
const display = { value: 'display', label: 'Display', panel: 'Screen options' };
const settings = { ariaLabel: 'Settings', items: [general, sound, display] };

function mount(options: TabsOptions = settings) {
  const host = document.createElement('div');
  document.body.append(host);
  const control = mountTabs(host, options);
  onTestFinished(() => {
    control.destroy();
    host.remove();
  });
  const view = within(host);
  return {
    update: control.update,
    destroy: () => control.destroy(),
    host,
    view,
    tab: (name: string) => view.getByRole('tab', { name }),
    selected: () => view.getByRole('tab', { selected: true }),
    panel: () => view.getByRole('tabpanel')
  };
}

describe('mountTabs', () => {
  it('links each styled panel and tab in independent controls', () => {
    const first = mount({ ...settings, defaultValue: 'sound' });
    const second = mount();
    const list = first.view.getByRole('tablist', { name: 'Settings' });
    expect(list).toHaveClass('kit95-tabs');
    expect(list.firstElementChild).toHaveClass('kit95-tab-row');
    expect(first.selected()).toHaveClass('kit95-tab');
    expect(first.selected()).toHaveAttribute('type', 'button');
    expect(first.selected()).toHaveAttribute('aria-controls', first.panel().id);
    expect(first.panel()).toHaveAccessibleName('Sound');
    expect(first.panel()).toHaveClass('kit95-tab-body');
    expect(first.panel()).toHaveAttribute('tabindex', '0');
    expect(second.panel().id).not.toBe(first.panel().id);
    expect(second.selected()).toHaveTextContent('General');
    expect(first.tab('Sound').tabIndex).toBe(0);
    expect(first.tab('General').tabIndex).toBe(-1);
  });

  it('skips unavailable tabs and follows logical rows when the active row moves', () => {
    const onChange = vi.fn();
    const { tab, selected, view, panel } = mount({
      ariaLabel: 'Settings',
      items: [
        general,
        { value: 'files', label: 'Files', panel: '', disabled: true },
        { value: 'tools', label: 'Tools', panel: '', ariaDisabled: true },
        { value: 'help', label: 'Help', panel: '', hidden: true },
        sound,
        display
      ],
      rows: 2,
      onChange
    });
    const list = view.getByRole('tablist');
    expect(list).toHaveAttribute('data-multi-row', 'true');
    expect(tab('Files')).toBeDisabled();
    expect(view.queryByRole('tab', { name: 'Help' })).toBeNull();
    expect(fireEvent.mouseDown(tab('Tools'))).toBe(false);
    tab('Tools').click();
    expect(onChange).not.toHaveBeenCalled();
    const first = selected();
    first.focus();
    expect(fireEvent.keyDown(first, { key: 'End', isComposing: true })).toBe(
      true
    );
    expect(fireEvent.keyDown(first, { key: 'ArrowDown', keyCode: 229 })).toBe(
      true
    );
    expect(first).toHaveFocus();
    expect(fireEvent.keyDown(first, { key: 'End', ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(first, { key: 'ArrowRight' })).toBe(false);
    expect(selected()).toBe(tab('Sound'));
    expect(selected()).toHaveFocus();
    expect(list.lastElementChild).toContainElement(selected());
    expect(panel()).toHaveTextContent('Audio options');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(
      'sound',
      expect.any(MouseEvent)
    );
    fireEvent.keyDown(selected(), { key: 'End' });
    expect(tab('Display')).toHaveFocus();
    fireEvent.keyDown(selected(), { key: 'ArrowUp' });
    expect(first).toHaveFocus();
    expect(list.lastElementChild).toContainElement(first);
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(tab('Sound')).toHaveFocus();
    fireEvent.keyDown(selected(), { key: 'Home' });
    expect(first).toHaveFocus();
  });

  it('accepts controlled selections, updates direction and replaces callbacks', () => {
    const old = vi.fn();
    const change = vi.fn();
    const { update, selected, tab, view } = mount({
      ...settings,
      value: 'display',
      onChange: old
    });
    tab('Sound').click();
    expect(old).toHaveBeenCalledExactlyOnceWith(
      'sound',
      expect.any(MouseEvent)
    );
    expect(selected()).toBe(tab('Display'));
    update({ ...settings, value: 'sound', onChange: change, dir: 'rtl' });
    expect(selected()).toBe(tab('Sound'));
    expect(change).not.toHaveBeenCalled();
    selected().focus();
    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
    expect(tab('Sound')).toHaveFocus();
    expect(selected()).toBe(tab('Sound'));
    expect(change).toHaveBeenCalledExactlyOnceWith(
      'general',
      expect.any(MouseEvent)
    );
    expect(old).toHaveBeenCalledTimes(1);
    update({
      ...settings,
      orientation: 'vertical',
      value: 'general',
      onChange: change
    });
    expect(tab('General')).toHaveFocus();
    expect(view.getByRole('tablist')).toHaveAttribute(
      'aria-orientation',
      'vertical'
    );
    fireEvent.keyDown(selected(), { key: 'ArrowDown' });
    expect(change).toHaveBeenLastCalledWith('sound', expect.any(MouseEvent));
    update(settings);
    expect(view.getByRole('tablist')).not.toHaveAttribute('aria-orientation');
  });

  it('keeps keyed inputs, drafts and focus on update, then replaces content safely', () => {
    const input = document.createElement('input');
    const editable = { ...sound, panel: input, id: 'tab', panelId: 'body' };
    const { update, selected, tab, panel } = mount({
      ...settings,
      items: [general, editable],
      defaultValue: 'sound'
    });
    const button = selected();
    expect(panel().id).toBe('body');
    expect(panel()).toHaveAttribute('aria-labelledby', 'tab');
    expect(panel()).not.toHaveAttribute('tabindex');
    input.value = 'draft';
    input.focus();
    update({
      ...settings,
      items: [{ ...editable, label: 'Volume' }, general],
      rows: 2
    });
    expect(input).toHaveFocus();
    expect(selected()).toBe(button);
    expect(panel()).toHaveAccessibleName('Volume');
    tab('General').click();
    expect(tab('General')).toHaveFocus();
    button.click();
    expect(input).toHaveValue('draft');
    input.focus();
    update({
      ...settings,
      items: [{ ...sound, panel: '<b>New</b>' }],
      idPrefix: 'demo'
    });
    expect(button).toHaveFocus();
    expect(panel().id).toBe('demo-panel-0');
    expect(panel()).toHaveTextContent('<b>New</b>');
    expect(panel().childElementCount).toBe(0);
  });

  it('updates mixed labels and panels without losing text selections or drafts', () => {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createTextNode('Track ');
    const edit = document.createElement('input');
    const save = document.createElement('button');
    save.textContent = 'Save';
    const item = {
      ...sound,
      label: [icon, label, 1],
      panel: [edit, ' of ', 2, save],
      style: { paddingLeft: 12 },
      panelStyle: { maxWidth: 420 }
    };
    const { selected, panel, tab, update } = mount({
      ...settings,
      items: [general, item]
    });
    fireEvent.click(icon);
    expect(selected()).toHaveAccessibleName('Track 1');
    expect(selected().style.paddingLeft).toBe('12px');
    expect(panel()).not.toHaveAttribute('tabindex');
    expect(panel().style.maxWidth).toBe('420px');
    expect(panel()).toHaveTextContent('of 2Save');
    edit.value = 'draft';
    edit.focus();
    edit.setSelectionRange(1, 3);
    update({
      ...settings,
      items: [
        { ...sound, label: [icon, label, 2], panel: ['<b>', edit, save] },
        general
      ]
    });
    expect(selected()).toBe(tab('Track 2'));
    expect(selected().style.paddingLeft).toBe('');
    expect(panel().style.maxWidth).toBe('');
    expect(panel()).toHaveAttribute('tabindex', '0');
    expect(panel()).toHaveTextContent('<b>Save');
    expect(panel().childElementCount).toBe(2);
    expect(edit).toHaveFocus();
    expect(edit.selectionStart).toBe(1);
    expect(edit.selectionEnd).toBe(3);
    tab('General').click();
    tab('Track 2').click();
    expect(edit).toHaveValue('draft');
    expect(panel().lastChild).toBe(save);
    update({ ...settings, items: [{ ...sound, label: 0, panel: 0 }] });
    expect(selected()).toHaveAccessibleName('0');
    expect(panel()).toHaveTextContent('0');
    expect(panel().childElementCount).toBe(0);
  });

  it('names icon tabs and lets a wrapped field receive Tab directly', () => {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const wrapper = document.createElement('label');
    wrapper.append('Notes', document.createElement('textarea'));
    const help = document.createElement('p');
    help.id = 'hint';
    help.textContent = 'Write a note';
    const item = {
      ...general,
      ariaLabel: 'Notes',
      ariaDescribedBy: help.id,
      panelAriaDescribedBy: help.id,
      label: icon,
      panel: [wrapper, help],
      panelTabIndex: -1 as const
    };
    const { selected, panel, update } = mount({ ...settings, items: [item] });
    expect(selected()).toHaveAccessibleName('Notes');
    expect(panel()).toHaveAccessibleName('Notes');
    expect(selected()).toHaveAccessibleDescription('Write a note');
    expect(panel()).toHaveAccessibleDescription('Write a note');
    expect(panel()).toHaveAttribute('tabindex', '-1');
    update(settings);
    expect(selected()).not.toHaveAttribute('aria-label');
    expect(selected()).not.toHaveAttribute('aria-describedby');
    expect(panel()).not.toHaveAttribute('aria-describedby');
    expect(panel()).toHaveAttribute('tabindex', '0');
  });

  it('only skips the panel when its first child can receive Tab', () => {
    const input = document.createElement('input');
    const { update, panel } = mount();
    function sync() {
      update({ ...settings, items: [{ ...general, panel: [input, 'Draft'] }] });
    }
    for (const attr of ['hidden', 'inert', 'disabled']) {
      input.setAttribute(attr, '');
      sync();
      expect(panel()).toHaveAttribute('tabindex', '0');
      input.removeAttribute(attr);
    }
    input.type = 'hidden';
    sync();
    expect(panel()).toHaveAttribute('tabindex', '0');
    input.type = 'text';
    sync();
    expect(panel()).not.toHaveAttribute('tabindex');
    update({
      ...settings,
      items: [{ ...general, panel: input, panelTabIndex: 0 }]
    });
    expect(panel()).toHaveAttribute('tabindex', '0');
  });

  it('moves refs between tabs and releases a replaced link before binding its button', () => {
    const tabRef = vi.fn();
    const panelRef = { current: null };
    const item = { ...general, panelRef, ref: tabRef };
    const { selected, panel, update, destroy } = mount({
      ...settings,
      items: [{ ...item, href: '#general' }, sound]
    });
    const first = panel();
    expect(panelRef.current).toBe(first);
    expect(tabRef).toHaveBeenCalledExactlyOnceWith(selected());
    update({ ...settings, items: [sound, item] });
    expect(tabRef.mock.calls).toEqual([
      [expect.any(HTMLAnchorElement)],
      [null],
      [selected()]
    ]);
    expect(panelRef.current).toBe(first);
    update({ ...settings, items: [item, sound] });
    expect(tabRef).toHaveBeenCalledTimes(3);
    update({
      ...settings,
      items: [{ ...sound, ref: tabRef, panelRef }, general],
      value: 'sound'
    });
    expect(panelRef.current).toBe(panel());
    expect(panelRef.current).not.toBe(first);
    expect(tabRef).toHaveBeenLastCalledWith(selected());
    update({ ...settings, items: [general] });
    expect(panelRef.current).toBeNull();
    expect(tabRef).toHaveBeenLastCalledWith(null);
    update({ ...settings, items: [item] });
    destroy();
    expect(panelRef.current).toBeNull();
    expect(tabRef).toHaveBeenLastCalledWith(null);
  });

  it('stops binding stale refs when a ref updates or destroys the mount', () => {
    const { update, destroy, selected } = mount();
    const stale = vi.fn();
    update({
      ...settings,
      items: [
        {
          ...sound,
          ref: node => {
            if (node) update(settings);
          },
          panelRef: stale
        }
      ]
    });
    expect(stale).not.toHaveBeenCalled();
    expect(selected()).toHaveTextContent('Sound');
    update({
      ...settings,
      items: [
        {
          ...general,
          ref: node => {
            if (!node) destroy();
          }
        }
      ]
    });
    update({ ...settings, items: [{ ...sound, panelRef: stale }] });
    expect(stale).not.toHaveBeenCalled();
  });

  it('keeps static element panels reachable and recovers focus when a control replaces the panel text', () => {
    const body = document.createElement('p');
    const { update, panel, selected } = mount({
      ...settings,
      items: [{ ...general, panel: body }]
    });
    expect(panel()).toHaveAttribute('tabindex', '0');
    panel().focus();
    const input = document.createElement('input');
    update({ ...settings, items: [{ ...general, panel: input }] });
    expect(panel()).not.toHaveAttribute('tabindex');
    expect(selected()).toHaveFocus();
    input.disabled = true;
    update({ ...settings, items: [{ ...general, panel: input }] });
    expect(panel()).toHaveAttribute('tabindex', '0');
  });

  it('moves focus after removal or disabling without stealing focus from outside', () => {
    const { selected, update, host, view } = mount(settings);
    selected().focus();
    update({ ...settings, items: [sound, display] });
    expect(selected()).toHaveFocus();
    expect(selected()).toHaveTextContent('Sound');
    update({ ...settings, items: [{ ...sound, disabled: true }, display] });
    expect(selected()).toHaveFocus();
    expect(selected()).toHaveTextContent('Display');
    update({ ...settings, items: [] });
    expect(view.getByRole('tablist')).toHaveFocus();
    expect(view.queryByRole('tabpanel')).toBeNull();
    const outside = document.createElement('input');
    host.append(outside);
    outside.focus();
    update(settings);
    expect(outside).toHaveFocus();
    expect(selected()).toHaveTextContent('General');
  });

  it('rejects duplicate values before changing the current selection or content', () => {
    const { update, selected, panel, tab } = mount();
    const before = selected();
    expect(() => update({ ...settings, items: [sound, sound] })).toThrow(
      /unique/
    );
    expect(selected()).toBe(before);
    expect(panel()).toHaveTextContent('General options');
    tab('Display').click();
    expect(selected()).toBe(tab('Display'));
  });

  it('keeps the panel draft and focus when a linked label becomes a button', () => {
    const input = document.createElement('input');
    const label = document.createElement('span');
    label.textContent = 'Sound';
    const item = {
      ...sound,
      panel: input,
      label,
      title: 'Volume',
      className: 'speaker',
      panelClassName: 'levels'
    };
    const ref = { current: null };
    const { selected, panel, update, destroy, view } = mount({
      ...settings,
      ref,
      className: 'tools',
      style: { width: 240 },
      items: [general, { ...item, href: '#sound' }]
    });
    const list = view.getByRole('tablist');
    expect(ref.current).toBe(list);
    expect(list).toHaveClass('tools', 'kit95-tabs');
    expect(list.style.width).toBe('240px');
    label.click();
    expect(selected()).toHaveAttribute('href', '#sound');
    expect(selected()).toHaveClass('speaker', 'kit95-tab');
    expect(selected()).toHaveAttribute('title', 'Volume');
    expect(panel()).toHaveClass('levels', 'kit95-tab-body');
    input.focus();
    input.value = '007';
    update({ ...settings, items: [general, item] });
    expect(ref.current).toBeNull();
    expect(list.style.width).toBe('');
    expect(selected().tagName).toBe('BUTTON');
    expect(selected()).toContainElement(label);
    expect(input).toHaveFocus();
    expect(input.value).toBe('007');
    const callback = vi.fn();
    update({ ...settings, ref: callback });
    expect(callback).toHaveBeenCalledWith(list);
    destroy();
    expect(callback).toHaveBeenLastCalledWith(null);
  });

  it('ignores a click on a nested label while a fieldset disables the tab', () => {
    const label = document.createElement('span');
    const onClick = vi.fn();
    const onChange = vi.fn();
    const { host, selected } = mount({
      ...settings,
      onChange,
      items: [general, { ...sound, label: [label, 'Sound'], onClick }]
    });
    const fieldset = document.body.appendChild(
      document.createElement('fieldset')
    );
    onTestFinished(() => fieldset.remove());
    fieldset.append(host);
    fieldset.disabled = true;
    label.click();
    expect(selected()).toHaveTextContent('General');
    expect(onClick).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    fieldset.disabled = false;
    label.click();
    expect(selected()).toHaveTextContent('Sound');
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('lets callers cancel navigation and skips disabled links', () => {
    const onClick = vi.fn((_value: string, event: MouseEvent) =>
      event.preventDefault()
    );
    const onChange = vi.fn();
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
    const items = [
      general,
      { ...sound, href: '#sound', onClick },
      { ...display, href: '#display', disabled: true, onClick }
    ];
    const { tab, selected, update } = mount({
      ...settings,
      items,
      onChange,
      onKeyDown
    });
    fireEvent.keyDown(selected(), { key: 'End' });
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
    expect(tab('Display')).not.toHaveAttribute('href');
    expect(tab('Display')).toHaveAttribute('aria-disabled', 'true');
    tab('Display').click();
    expect(onClick).not.toHaveBeenCalled();
    tab('Sound').click();
    expect(onClick).toHaveBeenCalledWith('sound', expect.any(MouseEvent));
    expect(onChange).not.toHaveBeenCalled();
    expect(selected()).toHaveTextContent('General');
    update({
      ...settings,
      items: [general, { ...sound, href: '#sound' }],
      onChange
    });
    fireEvent.keyDown(tab('Sound'), { key: ' ' });
    expect(selected()).toHaveTextContent('Sound');
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('stops selection if an item handler destroys the mount', () => {
    const onChange = vi.fn();
    const { tab, destroy, update } = mount();
    update({
      ...settings,
      items: [general, { ...sound, onClick: destroy }],
      onChange
    });
    tab('Sound').click();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disconnects listeners and removes only owned nodes across remounts', () => {
    const onChange = vi.fn();
    const { host, update, destroy, tab } = mount({ ...settings, onChange });
    const sibling = document.createElement('p');
    host.append(sibling);
    const button = tab('Sound');
    destroy();
    button.click();
    fireEvent.keyDown(button, { key: 'Home' });
    update(settings);
    expect(onChange).not.toHaveBeenCalled();
    expect(host.children).toHaveLength(1);
    expect(host.firstChild).toBe(sibling);
    const remount = mountTabs(host, { ...settings, onChange });
    tab('Sound').click();
    expect(onChange).toHaveBeenCalledTimes(1);
    remount.destroy();
  });
});
