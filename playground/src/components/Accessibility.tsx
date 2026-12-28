import { Button, Checkbox, Window, WindowContent, WindowHeader } from 'kit95';
import { createContext, useEffect, useRef, useState } from 'react';

const storageKey = 'kit95.playground.accessibility';
const defaults = {
  startAtExample: true,
  reduceMotion: false,
  strongFocus: false,
  quietStatus: false,
  longAlerts: false
};

type Preferences = typeof defaults;

function readPreferences(): Preferences {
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

export const PreviewPreferences = createContext({
  startAtExample: true,
  strongFocus: false,
  reduceMotion: false
});

export function useAccessibility() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [settings, setSettings] = useState(readPreferences);
  const [media] = useState(() =>
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
  );
  const [systemMotion, setSystemMotion] = useState(media?.matches ?? false);
  useEffect(() => {
    if (!media) return;
    const update = () => setSystemMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [media]);

  const reduceMotion = systemMotion || settings.reduceMotion;
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute('data-kit95-reduced-motion', reduceMotion);
    return () => root.removeAttribute('data-kit95-reduced-motion');
  }, [reduceMotion]);

  function update(patch: Partial<Preferences>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The settings still work when the browser blocks storage.
    }
  }

  return { settings, systemMotion, reduceMotion, update, dialog };
}

export function Accessibility({
  dialog,
  settings,
  systemMotion,
  update
}: ReturnType<typeof useAccessibility>) {
  return (
    <dialog
      ref={dialog}
      className='pg-access'
      aria-labelledby='pg-access-title'
    >
      <Window>
        <WindowHeader id='pg-access-title'>Accessibility</WindowHeader>
        <WindowContent>
          <fieldset>
            <legend>Display</legend>
            <Checkbox
              checked={settings.strongFocus}
              label='Use a stronger keyboard focus outline'
              onChange={event =>
                update({ strongFocus: event.currentTarget.checked })
              }
            />
            <Checkbox
              checked={settings.reduceMotion}
              label='Reduce motion in the playground'
              onChange={event =>
                update({ reduceMotion: event.currentTarget.checked })
              }
            />
            {systemMotion && (
              <p role='status'>
                Your system reduces motion even when this option is off.
              </p>
            )}
          </fieldset>
          <fieldset>
            <legend>Screen readers</legend>
            <Checkbox
              checked={settings.startAtExample}
              label='Start new tabs at the live example'
              onChange={event =>
                update({ startAtExample: event.currentTarget.checked })
              }
              aria-describedby='pg-example-hint'
            />
            <p id='pg-example-hint'>
              Orca starts at the heading. Turn this off to let it read the whole
              page on load.
            </p>

            <Checkbox
              checked={settings.quietStatus}
              label='Mute routine status bar announcements'
              onChange={event =>
                update({ quietStatus: event.currentTarget.checked })
              }
            />
          </fieldset>
          <fieldset>
            <legend>Tray alerts</legend>
            <Checkbox
              checked={settings.longAlerts}
              label='Show new tray alerts for 30 seconds'
              onChange={event =>
                update({ longAlerts: event.currentTarget.checked })
              }
            />
          </fieldset>
          <div className='pg-access-actions'>
            <Button onClick={() => update(defaults)}>Restore defaults</Button>
            <Button primary onClick={() => dialog.current?.close()}>
              Done
            </Button>
          </div>
        </WindowContent>
      </Window>
    </dialog>
  );
}
