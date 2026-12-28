import { useSyncExternalStore } from 'react';

// Native swatches and thumbs remain live while scripts load. Keep the
// server snapshot through hydration, then hand the preview to the adapter.
const subscribe = () => () => {};
const client = () => false;
const server = () => true;
export function useNativePreview() {
  return useSyncExternalStore(subscribe, client, server);
}
