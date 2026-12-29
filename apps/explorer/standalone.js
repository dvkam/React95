import {
  applyDisplay,
  readPreferences,
  watchPreferences
} from '../../playground/src/preferences.ts';

const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
function update(settings) {
  applyDisplay(
    root,
    settings.strongFocus,
    settings.reduceMotion || motion.matches,
    root.dataset.kit
  );
}
motion.onchange = () => update(readPreferences());
watchPreferences(update);
update(readPreferences());
