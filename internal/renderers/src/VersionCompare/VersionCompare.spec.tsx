import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { injectStyle } from '../../test/injectStyle';
import { mountVersionCompare, type VersionCompareOptions } from './dom';
import { VersionCompare } from './VersionCompare';

import comparisonCss from './VersionCompare.css?inline';

function stepMessage() {
  const message = screen.getByText('', { selector: 'bdi[aria-live="polite"]' });
  expect(message).not.toHaveAttribute('role');
  expect(message).not.toHaveAttribute('aria-atomic');
  return message;
}

function setup() {
  return {
    before: {
      label: 'Local',
      src: 'local.png',
      alt: 'Old poster',
      width: 640,
      height: 480
    },
    after: {
      label: 'Shared',
      src: 'shared.png',
      alt: 'New poster',
      width: 800,
      height: 600
    },
    description: 'New price',
    reveal: 60,
    onRevealChange: vi.fn(),
    onRetryPreview: vi.fn()
  } satisfies VersionCompareOptions;
}

function mount(mode: string, initial: VersionCompareOptions) {
  if (mode === 'dom') {
    const { container } = render(<span>Host</span>);
    return mountVersionCompare(container, initial);
  }
  const { rerender, unmount } = render(<VersionCompare {...initial} />);
  return {
    update: (options: VersionCompareOptions) =>
      rerender(<VersionCompare {...options} />),
    destroy: unmount
  };
}

it('loads the horizontal track without the tick or mark styles', () => {
  expect(comparisonCss).not.toContain('.kit95-slider-tick');
  expect(comparisonCss).not.toContain('.kit95-slider-mark');
  onTestFinished(injectStyle(comparisonCss));
  const { container } = render(<VersionCompare {...setup()} />);
  expect(container.querySelector('.kit95-slider-thumb')).toHaveStyle({
    width: '11px',
    height: '21px'
  });
});

it('preserves the controlled range when a host form resets', () => {
  const { container } = render(<form />);
  const form = container.querySelector('form');
  if (!form) throw new Error('Missing host form');
  const control = mountVersionCompare(form, setup());
  control.update({ ...setup(), reveal: 80 });
  form.reset();
  expect(screen.getByRole('slider')).toHaveValue('80');
  control.destroy();
});

function action(name: string) {
  return screen.getByRole('button', { name });
}

describe.each(['react', 'dom'])('VersionCompare %s', mode => {
  it('keeps a styled root ref and isolates labels in fitted previews', () => {
    const data = setup();
    const ref = { current: null as HTMLDivElement | null };
    const preview = mount(mode, {
      ...data,
      ref,
      className: 'edits',
      style: { minWidth: 210 },
      before: { ...data.before, label: 'نسخة', height: 800 }
    });
    const root = ref.current;
    expect(root).toHaveClass('kit95-version-compare', 'edits');
    expect(root).toHaveStyle({ minWidth: '210px' });
    expect(root?.querySelector('figcaption strong bdi')).toHaveTextContent(
      'نسخة'
    );
    preview.update({ ...data, ref });
    expect(ref.current).toBe(root);
    expect(root?.style.minWidth).toBe('');
    preview.destroy();
    expect(ref.current).toBeNull();
  });

  it('keeps focus and the latest callback across updates and limits steps at both endpoints', () => {
    const options = setup();
    const compare = mount(mode, options);
    const range = screen.getByRole('slider');
    range.focus();
    const latest = setup();
    compare.update({ ...latest, reveal: 98, dir: 'rtl' });
    expect(range).toHaveFocus();
    expect(range).toHaveAttribute('aria-valuetext', '98% local, 2% shared');
    expect(screen.getByAltText('Old poster')).toHaveStyle({
      clipPath: 'inset(0 0 0 2%)'
    });
    fireEvent.input(range, { target: { value: '72' } });
    fireEvent.click(action('Increase local reveal by 5%'));
    compare.update({ ...latest, reveal: 2 });
    fireEvent.click(action('Decrease local reveal by 5%'));
    fireEvent.click(action('Equal split'));
    expect(latest.onRevealChange.mock.calls).toEqual([[72], [100], [0], [50]]);
    expect(options.onRevealChange).not.toHaveBeenCalled();
    compare.destroy();
  });

  it('announces accepted steps and keeps the visible percentage separate', () => {
    const options = setup();
    const compare = mount(mode, options);
    const readout = screen.getByText('60% local');
    const status = stepMessage();
    const plus = action('Increase local reveal by 5%');
    const minus = action('Decrease local reveal by 5%');
    expect(status).toBeEmptyDOMElement();
    plus.focus();
    expect(readout).not.toHaveAttribute('aria-live');

    const observer = new MutationObserver(() => {});
    observer.observe(status, {
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true
    });
    fireEvent.click(plus);
    expect(options.onRevealChange).toHaveBeenCalledWith(65);
    compare.update({ ...options });
    expect(observer.takeRecords()).toHaveLength(0);
    compare.update({ ...options, reveal: 64 });
    expect(readout).toHaveTextContent('64% local');
    expect(status).toHaveTextContent('64% local');
    observer.disconnect();

    fireEvent.click(plus);
    compare.update({ ...options, reveal: 69 });
    expect(status).toHaveTextContent('69% local');
    minus.focus();
    fireEvent.click(minus);
    compare.update({ ...options, reveal: 64 });
    expect(status).toHaveTextContent('64% local');
    const range = screen.getByRole('slider');
    range.focus();
    fireEvent.input(range, { target: { value: '63' } });
    compare.update({ ...options, reveal: 63 });
    expect(status).toBeEmptyDOMElement();
    expect(range).toHaveAttribute('aria-valuetext', '63% local, 37% shared');
    plus.focus();
    fireEvent.click(plus);
    fireEvent.input(range, { target: { value: '70' } });
    compare.update({ ...options, reveal: 70 });
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(plus);
    action('Describe changes').focus();
    compare.update({ ...options, reveal: 75 });
    expect(status).toBeEmptyDOMElement();
    compare.destroy();
  });

  it('replaces only the readout text as the focused slider moves', () => {
    const options = setup();
    const compare = mount(mode, options);
    const range = screen.getByRole('slider');
    const readout = screen.getByText('60% local');
    const first = readout.firstChild;
    range.focus();
    compare.update({ ...options });
    expect(readout.firstChild).toBe(first);
    compare.update({ ...options, reveal: 61 });
    expect(readout.firstChild).not.toBe(first);
    expect(readout).toHaveTextContent('61% local');
    expect(range).toHaveFocus();
    expect(range).toHaveAttribute('aria-valuetext', '61% local, 39% shared');
    expect(stepMessage()).toBeEmptyDOMElement();
    compare.update({ ...options, after: { ...options.after, height: 123 } });
    expect(readout).not.toBeVisible();
    compare.update({ ...options, reveal: 70 });
    expect(screen.getByText('70% local')).toBeVisible();
    compare.destroy();
  });

  it('clears prior steps for presets and fitted previews', () => {
    const options = setup();
    const compare = mount(mode, options);
    const status = stepMessage();
    const plus = action('Increase local reveal by 5%');
    plus.focus();
    fireEvent.click(plus);
    fireEvent.click(action('Equal split'));
    compare.update({ ...options, reveal: 50 });
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(plus);
    compare.update({ ...options, reveal: 55 });
    expect(status).toHaveTextContent('55% local');
    fireEvent.error(screen.getByAltText('Old poster'));
    expect(status).toBeEmptyDOMElement();
    compare.destroy();
  });

  it('retries one broken revision and resets the description for new sources', () => {
    const options = setup();
    const compare = mount(mode, options);
    const describe = action('Describe changes');
    fireEvent.click(describe);
    const prior = screen.getByAltText('Old poster');
    screen.getByRole('slider').focus();
    fireEvent.error(prior);
    expect(describe).toHaveFocus();
    expect(screen.getByAltText('New poster')).toBeInTheDocument();
    const retry = action('Retry preview');
    retry.focus();
    fireEvent.click(retry);
    expect(describe).toHaveFocus();
    expect(options.onRetryPreview).toHaveBeenCalledExactlyOnceWith('before');
    expect(screen.getByAltText('Old poster')).not.toBe(prior);
    compare.update({
      ...options,
      description: 'Different file',
      after: { ...options.after, src: 'other.png', height: 601 }
    });
    fireEvent.error(prior);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.getByText('800 × 601 px')).toBeInTheDocument();
    expect(describe).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(describe);
    expect(screen.getByText('Different file')).toBeVisible();
    compare.destroy();
  });

  it('tracks one pointer and cancels capture on a disabled preview', () => {
    const options = setup();
    const compare = mount(mode, { ...options, dir: 'rtl' });
    const stage = document.querySelector('.kit95-version-compare__stage');
    if (!stage) throw new Error('Missing stage');
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(10, 0, 100, 75)
    );
    const plus = action('Increase local reveal by 5%');
    const readout = screen.getByText('60% local');
    const status = stepMessage();
    plus.focus();
    fireEvent.click(plus);
    options.onRevealChange.mockClear();
    fireEvent.pointerDown(stage, { pointerId: 1, button: 0, clientX: 20 });
    expect(options.onRevealChange).toHaveBeenCalledExactlyOnceWith(90);
    expect(plus).toHaveFocus();
    expect(status).toBeEmptyDOMElement();
    const latest = setup();
    compare.update({ ...latest, dir: 'rtl', reveal: 90 });
    expect(readout).toHaveTextContent('90% local');
    expect(status).toBeEmptyDOMElement();
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 90 });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 70 });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 70 });
    fireEvent.pointerCancel(stage, { pointerId: 1 });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 80 });
    expect(latest.onRevealChange).toHaveBeenCalledExactlyOnceWith(40);
    compare.update({ ...latest, disablePreviewDrag: true });
    fireEvent.pointerDown(stage, { pointerId: 3, button: 0, clientX: 15 });
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(plus);
    compare.update({ ...latest, disablePreviewDrag: true, reveal: 65 });
    expect(status).toHaveTextContent('65% local');
    fireEvent.click(action('Shared'));
    compare.destroy();
    fireEvent.pointerDown(stage, { pointerId: 4, button: 0, clientX: 15 });
    expect(latest.onRevealChange.mock.calls).toEqual([[40], [65], [0]]);
  });
});

it('renders a clamped, labelled native range on the server', () => {
  const html = renderToString(<VersionCompare {...setup()} reveal={104} />);
  expect(html).toContain('type="range"');
  expect(html).toContain('100% local, 0% shared');
});

it('hydrates an empty live region beside a focused step button', () => {
  const options = setup();
  const view = <VersionCompare {...options} />;
  const container = document.createElement('div');
  document.body.append(container);
  container.innerHTML = renderToString(view);
  const readout = screen.getByText('60% local');
  expect(readout).not.toHaveAttribute('aria-live');
  const plus = action('Increase local reveal by 5%');
  plus.focus();
  const status = stepMessage();
  const { rerender } = render(view, { container, hydrate: true });
  expect(plus).toHaveFocus();
  expect(status).toBeEmptyDOMElement();
  fireEvent.click(plus);
  rerender(<VersionCompare {...options} reveal={65} />);
  expect(readout).toHaveTextContent('65% local');
  expect(status).toHaveTextContent('65% local');
});

it('stops updating previews if moving focus unmounts the comparison', () => {
  const { container } = render(null);
  const data = setup();
  const view = mountVersionCompare(container, data);
  const root = container.firstElementChild;
  screen.getByRole('slider').focus();
  container.addEventListener('focusin', () => view.destroy(), { once: true });
  view.update({ ...data, after: { ...data.after, width: 900 } });
  expect(root).not.toBeInTheDocument();
  expect(root?.querySelector('img')).toBeNull();
});
