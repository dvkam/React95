// @vitest-environment node
import {
  createTransferQueue,
  getAvailableActions,
  getBatchSummary,
  getPercent,
  type TransferItem
} from '../src/TransferQueue/core';

const seed: TransferItem = {
  id: 'row',
  attemptId: 1,
  phase: 'queued',
  name: 'proof.pdf',
  size: 80
};

describe('createTransferQueue', () => {
  it('only accepts monotone progress for the live attempt and waits for confirmation', () => {
    const queue = createTransferQueue([seed]);
    const notify = vi.fn();
    const unsubscribe = queue.subscribe(notify);
    const attempt = queue.start(seed.id, { unknownTotal: true });
    expect(attempt?.report({ type: 'progress', sent: 10 })).toBe(true);
    expect(attempt && getPercent(attempt.item)).toBeNull();
    expect(attempt?.report({ type: 'progress', sent: 40, total: 80 })).toBe(
      true
    );
    expect(queue.getSnapshot().map(getPercent)).toEqual([50]);
    for (const sent of [0, 39, 81, Infinity, NaN])
      expect(attempt?.report({ type: 'progress', sent })).toBe(false);
    expect(notify).toHaveBeenCalledTimes(3);
    unsubscribe();
    expect(attempt?.report({ type: 'processing' })).toBe(true);
    expect(queue.getSnapshot().map(getPercent)).toEqual([100]);
    expect(getBatchSummary(queue.getSnapshot()).uploaded).toBe(0);
    expect(attempt?.report({ type: 'progress', sent: 80 })).toBe(false);
    expect(
      attempt?.report({ type: 'failed', error: 'Verification failed' })
    ).toBe(true);
    expect(attempt?.report({ type: 'complete' })).toBe(false);
    expect(queue.getSnapshot()[0]).toMatchObject({
      phase: 'failed',
      sent: 80,
      error: 'Verification failed'
    });
    expect(notify).toHaveBeenCalledTimes(3);
  });

  it('invalidates an attempt before abort handlers can report success', () => {
    const queue = createTransferQueue([seed]);
    const first = queue.start(seed.id);
    const aborted = vi.fn(() => first?.report({ type: 'complete' }));
    first?.signal.addEventListener('abort', aborted);
    expect(queue.cancel(seed.id)).toBe(true);
    expect(aborted).toHaveReturnedWith(false);
    expect(queue.cancel(seed.id)).toBe(false);
    expect(queue.getSnapshot()[0]?.error).toBe('Upload cancelled.');
    const retry = queue.start(seed.id);
    expect(retry?.item.attemptId).toBe(2);
    expect(queue.start(seed.id)).toBeNull();
    expect(first?.report({ type: 'failed', error: 'late' })).toBe(false);
    expect(
      retry?.report({ type: 'complete', destinationLabel: 'Shared' })
    ).toBe(true);
    expect(queue.start(seed.id)).toBeNull();
    expect(queue.getSnapshot().map(item => getAvailableActions(item))).toEqual([
      ['open']
    ]);
  });

  it('aborts removed and reset rows, even when both identifiers are reused', () => {
    const queue = createTransferQueue([seed]);
    const first = queue.start(seed.id);
    queue.reset([seed]);
    expect(first?.signal.aborted).toBe(true);
    const second = queue.start(seed.id);
    expect(second?.item.attemptId).toBe(first?.item.attemptId);
    expect(first?.report({ type: 'complete' })).toBe(false);
    expect(second?.report({ type: 'processing' })).toBe(true);
    queue.remove(seed.id);
    expect(second?.signal.aborted).toBe(true);
    expect(second?.report({ type: 'complete' })).toBe(false);
    expect(queue.getSnapshot()).toEqual([]);
  });

  it('preserves insertion order and never cross-wires duplicate names', () => {
    const queue = createTransferQueue([{ ...seed, id: 'transfer-1' }]);
    const added = queue.enqueue([
      { name: seed.name, size: 0 },
      { name: seed.name, size: 5 }
    ]);
    expect(added.map(item => item.id)).toEqual(['transfer-2', 'transfer-3']);
    queue.start('transfer-3')?.report({ type: 'complete' });
    queue.start('transfer-2');
    expect(() => queue.reset([seed, seed])).toThrow('unique id');
    expect(queue.getSnapshot().map(item => item.phase)).toEqual([
      'queued',
      'sending-unknown',
      'complete'
    ]);
  });
});
