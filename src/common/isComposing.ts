export type CompositionKey = {
  isComposing?: boolean;
  keyCode?: number;
  nativeEvent?: { isComposing?: boolean };
};

// React exposes composition on the native event. Some browsers report only
// keyCode 229 on the first or last key of a composition.
export function isComposing(event: CompositionKey) {
  return (
    event.keyCode === 229 ||
    (event.nativeEvent?.isComposing ?? event.isComposing)
  );
}
