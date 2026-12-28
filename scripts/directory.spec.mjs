// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createLookup, fetchPeople } from '../examples/directory/lookup.ts';
import { people } from '../examples/directory/people.mjs';

describe('directory suggestions', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const flush = () => vi.advanceTimersByTimeAsync(100);

  it('sends the last term and reuses a complete result for a longer name', async () => {
    const request = vi.fn(people);
    const receive = vi.fn();
    const lookup = createLookup(receive, request);
    lookup.search('s');
    lookup.search('sa');
    lookup.search(' Sam ');
    expect(receive).toHaveBeenLastCalledWith({ busy: true, suggestions: [] });
    expect(request).not.toHaveBeenCalled();
    await flush();
    expect(request).toHaveBeenCalledExactlyOnceWith(
      'sam',
      expect.any(AbortSignal)
    );
    lookup.search('SAM lee');
    await flush();
    expect(request).toHaveBeenCalledOnce();
    expect(receive).toHaveBeenLastCalledWith({
      busy: false,
      suggestions: people('sam lee').people
    });
  });

  it('asks the server when a match may be beyond the first page', async () => {
    const request = vi.fn(people);
    const receive = vi.fn();
    const lookup = createLookup(receive, request);
    expect(people('s').complete).toBe(false);
    lookup.search('s');
    await flush();
    lookup.search('sofia');
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
    expect(receive).toHaveBeenLastCalledWith({
      busy: false,
      suggestions: [expect.objectContaining({ name: 'Sofia Webb' })]
    });
  });

  it('ignores a late response even when the transport ignores cancellation', async () => {
    const first = Promise.withResolvers();
    const second = Promise.withResolvers();
    const request = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const receive = vi.fn();
    const lookup = createLookup(receive, request);
    lookup.search('Sam');
    await flush();
    lookup.search('Ada');
    expect(request.mock.calls[0][1].aborted).toBe(true);
    await flush();
    second.resolve(people('ada'));
    await flush();
    first.resolve(people('sam'));
    await flush();
    expect(receive).toHaveBeenLastCalledWith({
      busy: false,
      suggestions: people('ada').people
    });
    lookup.search('Sam');
    expect(receive).toHaveBeenLastCalledWith({ busy: true, suggestions: [] });
    lookup.destroy();
  });

  it('discards pending and in-flight work on clear or unmount', async () => {
    const pending = Promise.withResolvers();
    const request = vi.fn(() => pending.promise);
    const receive = vi.fn();
    const lookup = createLookup(receive, request);
    lookup.search('jo');
    lookup.search(' ');
    await flush();
    expect(receive).toHaveBeenLastCalledWith({ busy: false, suggestions: [] });
    expect(request).not.toHaveBeenCalled();
    lookup.search('jo');
    await flush();
    lookup.destroy();
    receive.mockClear();
    pending.reject(new Error('offline'));
    lookup.search('sam');
    await flush();
    expect(request).toHaveBeenCalledOnce();
    expect(receive).not.toHaveBeenCalled();
  });

  it('expires cached pages and bounds the number retained per field', async () => {
    const request = vi.fn(people);
    const lookup = createLookup(vi.fn(), request);
    for (const term of [
      'abc',
      'def',
      'ghi',
      'jkl',
      'mno',
      'pqr',
      'stu',
      'vwx',
      'yz',
      'abc'
    ]) {
      lookup.search(term);
      await flush();
    }
    expect(request).toHaveBeenCalledTimes(10);
    lookup.search('abc');
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(30000);
    lookup.search('abc');
    await flush();
    expect(request).toHaveBeenCalledTimes(11);
  });

  it('encodes the term, reports HTTP errors and allows a retry', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json(people('jo')));
    vi.stubGlobal('fetch', fetch);
    const receive = vi.fn();
    const lookup = createLookup(receive, fetchPeople);
    lookup.search('Jo & Co');
    await flush();
    expect(fetch.mock.calls[0][0]).toBe('/people?q=jo+%26+co');
    expect(receive).toHaveBeenLastCalledWith({
      busy: false,
      error: 'Try again.',
      suggestions: []
    });
    lookup.search('Jo');
    await flush();
    expect(receive).toHaveBeenLastCalledWith({
      busy: false,
      suggestions: people('jo').people
    });
  });
});
