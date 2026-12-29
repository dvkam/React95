import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';

import { attachFileDropField, getFileHint, validateFiles } from './core';
import { FileDropField } from './FileDropField';

describe('FileDropField', () => {
  it('clears local rejections and the announcement only after an accepted form reset', () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const report = vi.fn();
    const dismiss = vi.fn();
    const { container } = render(
      <StrictMode>
        <form>
          <FileDropField
            onPick={report}
            onDismissRejection={dismiss}
            validate={() => 'Locked'}
          />
        </form>
      </StrictMode>
    );
    const picker = screen.getByLabelText<HTMLInputElement>(
      /Files to upload.*Browse files/
    );
    const form = container.querySelector('form');
    if (!form) throw new Error('Missing form');
    fireEvent.change(picker, {
      target: { files: [new File(['a'], 'one.pdf')] }
    });
    const button = screen.getByRole('button', { name: 'Dismiss one.pdf' });
    button.focus();
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    form.reset();
    act(() => {
      vi.runAllTimers();
    });
    expect(button).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent(/rejected/i);
    form.reset();
    act(() => {
      vi.runAllTimers();
    });
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
    expect(picker).toHaveFocus();
    expect(report).toHaveBeenCalledOnce();
    expect(dismiss).not.toHaveBeenCalled();
  });

  it('keeps new picks made before a reset timer and leaves controlled rejections alone', () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const rejected = [
      { id: 'b', name: 'two.pdf', size: 1, reason: 'Check the file' }
    ];
    const { container } = render(
      <form>
        <FileDropField
          label='Local'
          onPick={vi.fn()}
          validate={() => 'Locked'}
        />
        <FileDropField label='Remote' onPick={vi.fn()} rejections={rejected} />
      </form>
    );
    const picker =
      screen.getByLabelText<HTMLInputElement>(/Local.*Browse files/);
    const pick = (name: string) =>
      fireEvent.change(picker, { target: { files: [new File(['a'], name)] } });
    pick('one.pdf');
    container.querySelector('form')?.reset();
    pick('three.pdf');
    act(() => {
      vi.runAllTimers();
    });
    expect(screen.queryByText('one.pdf: Locked')).not.toBeInTheDocument();
    expect(screen.getByText('three.pdf: Locked')).toBeInTheDocument();
    expect(screen.getByText('Check the file')).toBeInTheDocument();
  });

  it('matches MIME wildcards and compound extensions and skips invalid files before counting', () => {
    const archive = new File(['ok'], 'drawings.TAR.GZ');
    const photo = new File(['ok'], 'photo', { type: 'image/webp' });
    const files = [new File(['bad'], 'note.txt'), archive, photo, archive];
    const accept = ['.tar.gz', 'image/*'];
    expect(validateFiles(files, { accept, multiple: false }).accepted).toEqual([
      archive
    ]);
    expect(
      validateFiles(files, { accept, existingNames: ['drawings.tar.gz'] })
        .accepted
    ).toEqual([photo]);
    expect(
      validateFiles(files, { accept, allowDuplicates: true }).accepted
    ).toEqual([archive, photo, archive]);
    expect(validateFiles(files, { accept, maxBytes: 1 }).accepted).toEqual([]);
    expect(getFileHint({ accept, maxBytes: 2 })).toBe(
      'TAR.GZ or image/* · Up to 2 B per file'
    );
  });

  it('keeps focus and reads fresh validation after a cancelled drag and a corrected pick', () => {
    const input = createRef<HTMLInputElement>();
    const onPick = vi.fn();
    const file = new File(['ok'], 'report.txt');
    const field = (error: string) => (
      <StrictMode>
        <FileDropField ref={input} onPick={onPick} validate={() => error} />
      </StrictMode>
    );
    const { rerender } = render(field('Locked'));
    const picker = screen.getByLabelText(/Files to upload.*Browse files/);
    expect(input.current).toBe(picker);
    picker.focus();
    fireEvent.dragEnter(picker, {
      dataTransfer: { types: ['Files'], files: [file] }
    });
    expect(screen.getByText('Release to add files')).toBeInTheDocument();
    fireEvent.keyDown(picker, { key: 'Escape' });
    expect(screen.getByText('Drop files here')).toBeInTheDocument();
    fireEvent.change(picker, { target: { files: [] } });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(picker, { target: { files: [file] } });
    expect(screen.getByText('report.txt: Locked')).toBeVisible();
    rerender(field(''));
    fireEvent.change(picker, { target: { files: [file] } });
    expect(onPick).toHaveBeenCalledTimes(2);
    expect(onPick).toHaveBeenLastCalledWith({
      accepted: [file],
      rejected: [],
      summary: 'One file added.'
    });
    expect(screen.getByRole('status')).toHaveTextContent('One file added.');
    expect(picker).toHaveFocus();
  });

  it('respects disabled fieldsets except inside the first legend', () => {
    const fieldset = document.createElement('fieldset');
    const legend = document.createElement('legend');
    const input = document.createElement('input');
    const well = document.createElement('div');
    fieldset.disabled = true;
    input.type = 'file';
    well.append(input);
    fieldset.append(legend, well);
    const files = [new File(['ok'], 'item.pdf')];
    const onPick = vi.fn();
    const stop = attachFileDropField(well, input, { onPick });
    try {
      const dataTransfer = { types: ['Files'], files, dropEffect: 'copy' };
      fireEvent.dragEnter(well, { dataTransfer });
      expect(well).not.toHaveAttribute('data-drag-over');
      expect(dataTransfer.dropEffect).toBe('none');
      fireEvent.drop(well, { dataTransfer });
      fireEvent.change(input, { target: { files } });
      expect(onPick).not.toHaveBeenCalled();
      legend.append(well);
      fireEvent.drop(well, { dataTransfer });
      fireEvent.change(input, { target: { files } });
      expect(onPick).toHaveBeenCalledTimes(2);
    } finally {
      stop();
    }
  });

  it('uses the native input for plain HTML and detaches drag and picker listeners', () => {
    const input = document.createElement('input');
    const well = document.createElement('div');
    input.type = 'file';
    input.accept = '.pdf';
    well.append(input);
    const onPick = vi.fn();
    const stop = attachFileDropField(well, input, { onPick });
    const files = [
      new File(['ok'], 'item.pdf'),
      new File(['txt'], 'image.txt')
    ];
    const drop = () =>
      fireEvent.drop(well, { dataTransfer: { types: ['Files'], files } });
    input.disabled = true;
    expect(drop()).toBe(false);
    expect(onPick).not.toHaveBeenCalled();
    input.disabled = false;
    drop();
    fireEvent.change(input, { target: { files } });
    expect(onPick).toHaveBeenCalledTimes(2);
    expect(onPick).toHaveBeenLastCalledWith(
      expect.objectContaining({ summary: 'One file added. One rejected.' })
    );
    stop();
    expect(drop()).toBe(true);
    fireEvent.change(input, { target: { files } });
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it('has a labelled picker and no injected stylesheet on the standalone server path', () => {
    const html = renderToString(<FileDropField onPick={() => {}} />);
    expect(html).toContain('type="file"');
    expect(html).toContain('aria-describedby');
    expect(html).not.toContain('<style');
  });
});
