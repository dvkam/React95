import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

// Both kits must respect an active host and the browser's native radio group.
export async function checkOwnership(loadA, loadB) {
  for (const [first, second] of [
    [loadA, loadB],
    [loadB, loadA]
  ]) {
    const { mountRadio } = await first('radio/dom');
    const { renderControl } = await first('server');
    const { hydrateControl } = await first('hydrate');
    const other = await second('radio/dom');
    const { hydrateControl: attach } = await second('hydrate');
    const { window } = new JSDOM('<form><div></div><div></div></form>');
    try {
      const form = window.document.forms[0];
      const [left, right] = form.children;
      const selected = { name: 'day', value: 'Monday', checked: true };
      const rejected = { name: 'day', value: 'Tuesday', checked: false };
      left.innerHTML = renderControl(window.document, mountRadio, selected);
      const root = left.firstElementChild;
      const a = hydrateControl(left, mountRadio, selected);
      const b = other.mountRadio(right, rejected);
      right.querySelector('input').click();
      assert.equal(new window.FormData(form).get('day'), selected.value);
      assert.throws(
        () => attach(left, other.mountRadio, rejected),
        /dedicated host/
      );
      assert.equal(left.firstElementChild, root);
      b.destroy();
      a.destroy();
      // The second kit can use the host once the first releases it.
      attach(left, other.mountRadio, rejected).destroy();
      assert.equal(left.firstElementChild, root);
    } finally {
      window.close();
    }
  }
}
