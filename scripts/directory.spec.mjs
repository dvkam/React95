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

  async function pendingQuery(term) {
    const first = Promise.withResolvers();
    const request = vi.fn(people).mockReturnValueOnce(first.promise);
    const receive = vi.fn();
    const lookup = createLookup(receive, request);
    lookup.search(term);
    await flush();
    return {
      first,
      request,
      receive,
      lookup,
      signal: request.mock.calls[0][1]
    };
  }

  it.each(['sam lee', 'sam xyz', ' SA '])(
    'uses a complete pending prefix to answer "%s" before its next request',
    async query => {
      const { first, request, receive, lookup, signal } =
        await pendingQuery('sa');
      lookup.search(query);
      expect(signal.aborted).toBe(false);
      first.resolve(people('sa'));
      await vi.advanceTimersByTimeAsync(1);
      expect(receive).toHaveBeenLastCalledWith({
        busy: false,
        suggestions: people(query.trim().toLowerCase()).people
      });
      await flush();
      expect(request).toHaveBeenCalledOnce();
    }
  );

  it.each(['incomplete', 'failed'])(
    'keeps the next search scheduled after a pending prefix is %s',
    async outcome => {
      const { first, request, receive, lookup } = await pendingQuery('s');
      lookup.search('sofia');
      if (outcome === 'failed') first.reject(new Error('offline'));
      else first.resolve(people('s'));
      await vi.advanceTimersByTimeAsync(99);
      expect(receive).toHaveBeenCalledTimes(2);
      expect(receive).toHaveBeenLastCalledWith({ busy: true, suggestions: [] });
      await vi.advanceTimersByTimeAsync(1);
      expect(request).toHaveBeenCalledTimes(2);
      expect(receive).toHaveBeenLastCalledWith({
        busy: false,
        suggestions: people('sofia').people
      });
    }
  );

  it.each(['sam', ''])(
    'aborts a narrower search when the user returns to "%s"',
    async query => {
      const { first, request, receive, lookup, signal } =
        await pendingQuery('sam lee');
      lookup.search(query);
      expect(signal.aborted).toBe(true);
      first.resolve(people('sam lee'));
      await flush();
      expect(receive).toHaveBeenLastCalledWith({
        busy: false,
        suggestions: query ? people(query).people : []
      });
      expect(request).toHaveBeenCalledTimes(query ? 2 : 1);
      expect(receive).toHaveBeenCalledTimes(query ? 3 : 2);
    }
  );

  it('aborts the prefix as soon as the longer search starts', async () => {
    const { first, receive, lookup, signal } = await pendingQuery('sa');
    lookup.search('sam');
    expect(signal.aborted).toBe(false);
    await flush();
    expect(signal.aborted).toBe(true);
    first.resolve(people('sa'));
    await flush();
    expect(receive).toHaveBeenLastCalledWith({
      busy: false,
      suggestions: people('sam').people
    });
  });

  it('schedules one request if the busy callback repeats the search', async () => {
    const request = vi.fn(people);
    const receive = vi.fn().mockImplementationOnce(() => lookup.search('Sam'));
    const lookup = createLookup(receive, request);
    lookup.search('sam');
    await flush();
    expect(request).toHaveBeenCalledOnce();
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
