import { observeReset } from '../common/observeReset';
import { noOp } from '../common/utils';

/**
 * Capture an uncontrolled multiline TextInput before calling hydrateRoot.
 * Call the returned function from a layout effect in the same boundary.
 * Abort the signal if the form never hydrates.
 */
export function captureTextInputDraft(
  field: HTMLTextAreaElement | null,
  signal?: AbortSignal
): () => void {
  if (!field || signal?.aborted) return noOp;
  const node = field;
  // The HTML parser normalizes line endings. React can restore CRLF in
  // defaultValue while the browser keeps LF in the editable value.
  const readDefault = () => node.defaultValue.replace(/\r\n?/g, '\n');
  const original = readDefault();
  let active = true;
  let { value, selectionStart, selectionEnd, selectionDirection } = node;
  function save() {
    ({ value, selectionStart, selectionEnd, selectionDirection } = node);
  }
  function edit() {
    reset.flush();
    save();
  }
  function select() {
    if (node.value === value) save();
  }
  const reset = observeReset(node, save);
  node.addEventListener('input', edit);
  node.addEventListener('selectionchange', select);
  signal?.addEventListener('abort', cancel);

  function cancel() {
    active = false;
    reset.destroy();
    node.removeEventListener('input', edit);
    node.removeEventListener('selectionchange', select);
    signal?.removeEventListener('abort', cancel);
  }

  return () => {
    if (!active) return;
    reset.flush();
    cancel();
    if (
      !node.isConnected ||
      readDefault() !== original ||
      node.value !== original
    )
      return;
    if (value !== original) node.value = value;
    if (node.matches(':focus'))
      node.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  };
}
