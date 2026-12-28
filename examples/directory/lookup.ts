import type { PersonRef } from 'kit95/token-field/dom';

import { matches } from './matches';
import { reuseResults, waitForPause } from './strategy';

export type Page = { people: PersonRef[]; complete: boolean };

type Result = {
  suggestions: readonly PersonRef[];
  busy: boolean;
  error?: string;
};

export async function fetchPeople(
  term: string,
  signal: AbortSignal
): Promise<Page> {
  const response = await fetch(
    '/people?' + new URLSearchParams({ q: term }).toString(),
    {
      signal
    }
  );
  if (!response.ok) throw new Error('Search failed');
  return response.json();
}

// Scope the cache to a single field and directory. Clear it on account changes.
export function createLookup(
  receive: (result: Result) => void,
  request = fetchPeople
) {
  const pages = new Map<string, { page: Page; expires: number }>();
  let timer: ReturnType<typeof setTimeout>;
  let active: AbortController | undefined;
  let disposed = false;
  let latest = '';
  let revision = 0;

  function cancel() {
    clearTimeout(timer);
    active?.abort();
    active = undefined;
  }

  function publish(term: string, page: Page) {
    // Narrow only a complete result. A later page could contain the best match.
    if (term !== latest && (!page.complete || !latest.startsWith(term)))
      return false;
    cancel();
    receive({
      suggestions:
        term === latest
          ? page.people
          : page.people.filter(person => matches(person, latest)),
      busy: false
    });
    return true;
  }

  function search(query: string) {
    if (disposed) return;
    const version = ++revision;
    const term = query.trim().toLowerCase();
    // Give a pending prefix one more typing pause to answer the new query.
    if (reuseResults && term.startsWith(latest)) clearTimeout(timer);
    else cancel();
    latest = term;
    if (!term) {
      receive({ suggestions: [], busy: false });
      return;
    }
    if (reuseResults) {
      const now = Date.now();
      for (const [key, { page, expires }] of pages) {
        if (now >= expires) pages.delete(key);
        else if (publish(key, page)) return;
      }
    }
    async function load() {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      let page: Page;
      try {
        page = await request(term, controller.signal);
      } catch {
        if (!controller.signal.aborted && term === latest) {
          active = undefined;
          clearTimeout(timer);
          receive({ error: 'Try again.', busy: false, suggestions: [] });
        }
        return;
      }
      if (controller.signal.aborted) return;
      active = undefined;
      if (reuseResults) {
        const oldest = pages.keys().next();
        if (pages.size === 8 && !oldest.done) pages.delete(oldest.value);
        pages.set(term, { page, expires: Date.now() + 30000 });
        publish(term, page);
      } else receive({ suggestions: page.people, busy: false });
    }
    receive({ suggestions: [], busy: true });
    if (version !== revision) return;
    if (waitForPause)
      timer = setTimeout(() => {
        void load();
      }, 100);
    else void load();
  }
  return {
    search,
    destroy() {
      disposed = true;
      revision++;
      latest = '';
      cancel();
      pages.clear();
    }
  };
}
