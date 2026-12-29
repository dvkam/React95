import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { AppBar } from '../AppBar/AppBar';
import { mountAppBar } from '../AppBar/dom';
import { Avatar } from '../Avatar/Avatar';
import { mountAvatar } from '../Avatar/dom';
import { Counter } from '../Counter/Counter';
import { mountCounter } from '../Counter/dom';
import { mountFrame } from '../Frame/dom';
import { Frame } from '../Frame/Frame';
import { mountGroupBox } from '../GroupBox/dom';
import { GroupBox } from '../GroupBox/GroupBox.standalone';
import { mountHandle } from '../Handle/dom';
import { Handle } from '../Handle/Handle';
import { mountHourglass } from '../Hourglass/dom';
import { Hourglass } from '../Hourglass/Hourglass';
import { mountMonitor } from '../Monitor/dom';
import { Monitor } from '../Monitor/Monitor';
import { mountProgressBar } from '../ProgressBar/dom';
import { ProgressBar } from '../ProgressBar/ProgressBar';
import { mountScrollView } from '../ScrollView/dom';
import { ScrollView } from '../ScrollView/ScrollView';
import { mountSeparator } from '../Separator/dom';
import { Separator } from '../Separator/Separator';
import { mountToolbar } from '../Toolbar/dom';
import { Toolbar } from '../Toolbar/Toolbar';
import {
  mountWindow,
  mountWindowContent,
  mountWindowHeader
} from '../Window/dom';
import { Window, WindowContent, WindowHeader } from '../Window/Window';

function compare(
  view: ReactElement,
  mount: (host: HTMLElement) => { destroy: () => void }
) {
  const host = document.createElement('div');
  const control = mount(host);
  const { container, unmount } = render(view);
  expect(host.firstElementChild?.isEqualNode(container.firstElementChild)).toBe(
    true
  );
  control.destroy();
  expect(host).toBeEmptyDOMElement();
  unmount();
}

describe('native layout markup', () => {
  it('matches React containers and their default elements', () => {
    expect.assertions(12);
    compare(<AppBar position='sticky'>Tools</AppBar>, host =>
      mountAppBar(host, { position: 'sticky', children: 'Tools' })
    );
    compare(
      <Frame variant='field' shadow>
        Ready
      </Frame>,
      host =>
        mountFrame(host, { variant: 'field', shadow: true, children: 'Ready' })
    );
    compare(<Toolbar noPadding>Settings</Toolbar>, host =>
      mountToolbar(host, { noPadding: true, children: 'Settings' })
    );
    compare(
      <GroupBox label={0} variant='flat' aria-disabled='true'>
        Body
      </GroupBox>,
      host =>
        mountGroupBox(host, {
          label: 0,
          variant: 'flat',
          'aria-disabled': true,
          children: 'Body'
        })
    );
    compare(
      <Monitor backgroundStyles={{ backgroundColor: 'red' }}>Ready</Monitor>,
      host =>
        mountMonitor(host, {
          backgroundStyles: { backgroundColor: 'red' },
          children: 'Ready'
        })
    );
    compare(<ScrollView shadow={false}>Notes</ScrollView>, host =>
      mountScrollView(host, { shadow: false, children: 'Notes' })
    );
  });

  it('matches the CSS variables and internal elements for indicators', () => {
    expect.assertions(12);
    compare(
      <Avatar size={40} square>
        MK
      </Avatar>,
      host => mountAvatar(host, { size: 40, square: true, children: 'MK' })
    );
    compare(<Handle size={25} />, host => mountHandle(host, { size: 25 }));
    compare(<Hourglass size='2rem' />, host =>
      mountHourglass(host, { size: '2rem' })
    );
    compare(<Separator orientation='vertical' size='2rem' />, host =>
      mountSeparator(host, { orientation: 'vertical', size: '2rem' })
    );
    compare(<Counter size='sm' value={-8} />, host =>
      mountCounter(host, { size: 'sm', value: -8 })
    );
    compare(
      <ProgressBar value={45} variant='tile' aria-label='Copying' />,
      host =>
        mountProgressBar(host, {
          value: 45,
          variant: 'tile',
          ariaLabel: 'Copying'
        })
    );
  });

  it('matches window markup with and without separate parts', () => {
    expect.assertions(8);
    compare(
      <Window resizable shadow={false}>
        Body
      </Window>,
      host =>
        mountWindow(host, { resizable: true, shadow: false, children: 'Body' })
    );
    compare(<WindowHeader active={false}>Files</WindowHeader>, host =>
      mountWindowHeader(host, { active: false, children: 'Files' })
    );
    compare(<WindowContent>Body</WindowContent>, host =>
      mountWindowContent(host, { children: 'Body' })
    );
    compare(
      <Window>
        <WindowHeader>Files</WindowHeader>
        <WindowContent>Body</WindowContent>
      </Window>,
      host => mountWindow(host, { header: 'Files', children: 'Body' })
    );
  });
});

describe('native layout updates', () => {
  const form = document.createElement('form');
  afterEach(() => {
    form.remove();
    form.replaceChildren();
  });
  it('attaches refs after insertion and clears each replaced ref once', () => {
    const seen: (HTMLElement | null)[] = [];
    function ref(node: HTMLElement | null) {
      expect(node?.parentNode ?? form).toBe(form);
      seen.push(node);
    }
    const root = { current: null as HTMLElement | null };
    const frame = mountFrame(form, { ref });
    const first = form.firstElementChild;
    frame.update({ ref, shadow: true });
    expect(seen).toEqual([first]);
    frame.update({ ref, as: 'section' });
    expect(seen).toEqual([first, null, form.firstElementChild]);
    frame.update({ ref: root, as: 'section' });
    expect(seen).toEqual([first, null, form.firstElementChild, null]);
    expect(root.current).toBe(form.firstElementChild);
    frame.destroy();
    frame.destroy();
    frame.update({ ref });
    expect(root.current).toBeNull();
    expect(seen).toHaveLength(4);
  });

  it('stops binding when a ref callback destroys the control', () => {
    const seen: (HTMLElement | null)[] = [];
    const next = { current: null as HTMLElement | null };
    const frame = mountFrame(form, {
      ref(node) {
        seen.push(node);
        if (!node) frame.destroy();
      }
    });
    const first = form.firstElementChild;
    frame.update({ ref: next });
    expect(seen).toEqual([first, null]);
    expect(next.current).toBeNull();

    const panel = mountWindow(form);
    const resizeRef = { current: null as HTMLSpanElement | null };
    panel.update({
      resizable: true,
      resizeRef,
      ref(node) {
        if (node) panel.destroy();
      }
    });
    expect(resizeRef.current).toBeNull();
    expect(form).toBeEmptyDOMElement();
  });

  it('uses the last resize handle when the window ref updates the window', () => {
    const panel = mountWindow(form);
    const resizeRef = { current: null as HTMLSpanElement | null };
    panel.update({
      resizable: true,
      resizeRef,
      ref(node) {
        if (node) panel.update({ resizable: false });
      }
    });
    expect(form.querySelector('span')).toBeNull();
    expect(resizeRef.current).toBeNull();
    panel.destroy();
  });

  it('keeps focus and selection when a window gains or drops its header', () => {
    document.body.append(form);
    const input = document.createElement('input');
    input.value = 'Draft';
    const panel = mountWindow(form, { children: input });
    input.focus();
    input.setSelectionRange(1, 4);
    panel.update({ children: input, header: 'Save' });
    expect(input).toHaveFocus();
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 4]);
    panel.update({ children: input });
    expect(input).toHaveFocus();
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 4]);
    panel.destroy();
  });

  it('keeps a focused child when an earlier sibling disappears', () => {
    document.body.append(form);
    const input = document.createElement('input');
    const frame = mountFrame(form, { children: ['Name', input] });
    input.focus();
    frame.update({ children: input });
    expect(input).toHaveFocus();
    frame.destroy();
  });

  it('preserves a supplied text node when inserting text before it', () => {
    const child = document.createTextNode('old');
    const frame = mountFrame(form, { children: child });
    frame.update({ children: ['new', child] });
    expect(form).toHaveTextContent('newold');
    expect(form.firstElementChild?.lastChild).toBe(child);
    frame.destroy();
  });

  it('keeps rendered text when the caller uses its node as a child', () => {
    const frame = mountFrame(form, { children: 'old' });
    const text = form.firstElementChild?.firstChild;
    if (!text) throw new Error('Missing text');
    frame.update({ children: ['new', text] });
    expect(form).toHaveTextContent('newold');
    expect(form.firstElementChild.lastChild).toBe(text);
    frame.destroy();
  });

  it('accepts numeric CSS lengths and leaves unitless values alone', () => {
    const frame = mountFrame(form, {
      style: {
        margin: '12px',
        marginTop: 5,
        width: 120,
        paddingTop: 4,
        opacity: 0.5,
        lineHeight: 2,
        '--count': 5
      }
    });
    const style = form.querySelector('div')?.style;
    expect(style?.marginTop).toBe('5px');
    expect(style?.marginRight).toBe('12px');
    expect(style?.width).toBe('120px');
    expect(style?.paddingTop).toBe('4px');
    expect(style?.opacity).toBe('0.5');
    expect(style?.lineHeight).toBe('2');
    expect(style?.getPropertyValue('--count')).toBe('5');
    frame.update({});
    expect(form.firstElementChild).not.toHaveAttribute('style');
    frame.destroy();
  });

  it('exposes the connected resize handle and drops stale callbacks', () => {
    document.body.append(form);
    const seen: (HTMLSpanElement | null)[] = [];
    function resizeRef(handle: HTMLSpanElement | null) {
      expect(handle?.isConnected ?? true).toBe(true);
      seen.push(handle);
    }
    const panel = mountWindow(form, { resizable: true, resizeRef });
    const handle = form.querySelector('span');
    expect(seen).toEqual([handle]);
    panel.update({ resizable: true, resizeRef, header: 'Save' });
    panel.update({ resizeRef });
    expect(seen).toEqual([handle, null]);
    const next = { current: null as HTMLSpanElement | null };
    panel.update({ resizable: true, resizeRef: next });
    expect(next.current).toBe(form.querySelector('span'));
    panel.destroy();
    expect(next.current).toBeNull();
    panel.update({ resizable: true, resizeRef });
    expect(seen).toHaveLength(2);
  });

  it('preserves a focused child across legend changes and honors disabled fieldsets', () => {
    document.body.append(form);
    const child = document.createElement('input');
    child.name = 'message';
    child.value = 'Draft';
    const group = mountGroupBox(form, { children: child });
    child.focus();
    group.update({ label: 'Settings', children: child });
    expect(child).toHaveFocus();
    group.update({ children: child, 'aria-disabled': true });
    expect(child).toHaveFocus();
    expect(new FormData(form).get('message')).toBe('Draft');
    group.update({ children: child, disabled: true });
    expect(new FormData(form).has('message')).toBe(false);
    group.update({ children: child, disabled: true, as: 'section' });
    expect(form.firstElementChild).not.toHaveAttribute('disabled');
    expect(new FormData(form).get('message')).toBe('Draft');
    group.destroy();
  });

  it('updates and clears the progress text, width and accessible value together', () => {
    const control = mountProgressBar(form, { value: 115 });
    const bar = form.firstElementChild;
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveTextContent('100%');
    control.update({ value: -20, hideValue: true });
    expect(bar).toHaveTextContent('');
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    control.update({ value: NaN });
    expect(bar).not.toHaveAttribute('aria-valuenow');
    expect(
      form
        .querySelector<HTMLElement>('.kit95-progress-bar')
        ?.style.getPropertyValue('--kit95-progress-value')
    ).toBe('0%');
    control.destroy();
  });

  it('replaces an image with initials and removes old attributes and size', () => {
    const avatar = mountAvatar(form, {
      src: 'cat.png',
      alt: 'Cat',
      size: 42,
      square: true
    });
    expect(form.querySelector('img')).toHaveAccessibleName('Cat');
    avatar.update({ children: ['D', 'K'] });
    expect(form).toHaveTextContent('DK');
    expect(form.querySelector('img')).toBeNull();
    expect(form.firstElementChild).not.toHaveAttribute('style');
    expect(form.firstElementChild).not.toHaveAttribute('data-square');
    avatar.destroy();
  });

  it('shrinks the digit count and keeps seven segments on numeric digits only', () => {
    const counter = mountCounter(form, { value: 1234 });
    counter.update({ value: -1, minLength: 3 });
    expect(form).toHaveTextContent('-01');
    expect(form.querySelectorAll('i')).toHaveLength(14);
    counter.destroy();
  });
});
