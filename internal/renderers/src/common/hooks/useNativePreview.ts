import { useSyncExternalStore } from 'react';

// Keep the server snapshot during hydration. Native controls are already
// editable before React takes over their previews, values and step buttons.
const subscribe = () => () => {};
const client = () => false;
const server = () => true;
export function useNativePreview() {
  return useSyncExternalStore(subscribe, client, server);
}
