import focusCss from './focus.css?inline';

const storageKey = 'kit95.playground.accessibility';
export const defaults = {
  startAtExample: true,
  reduceMotion: false,
  strongFocus: false,
  quietStatus: false,
  longAlerts: false
};

export type Preferences = typeof defaults;

export function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(
      localStorage.getItem(storageKey) ?? 'null'
    ) as Partial<Preferences> | null;
    return {
      startAtExample: saved?.startAtExample !== false,
      reduceMotion: saved?.reduceMotion === true,
      strongFocus: saved?.strongFocus === true,
      quietStatus: saved?.quietStatus === true,
      longAlerts: saved?.longAlerts === true
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(next: Preferences) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // The settings still work when the browser blocks storage.
  }
}

export function watchPreferences(change: (settings: Preferences) => void) {
  function receive(event: StorageEvent) {
    if (event.key === storageKey || event.key === null)
      change(readPreferences());
  }
  window.addEventListener('storage', receive);
  return () => window.removeEventListener('storage', receive);
}

export function applyDisplay(
  root: HTMLElement,
  strongFocus: boolean,
  reduceMotion: boolean,
  kit = 'kit95'
) {
  root.toggleAttribute('data-' + kit + '-reduced-motion', reduceMotion);
  const doc = root.ownerDocument;
  const outline = doc.getElementById('pg-focus');
  if (strongFocus && !outline) {
    const style = doc.createElement('style');
    style.id = 'pg-focus';
    style.textContent = focusCss.replaceAll('.kit95-', '.' + kit + '-');
    doc.head.append(style);
  } else if (!strongFocus) outline?.remove();
}
