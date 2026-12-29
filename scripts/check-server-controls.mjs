import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { STANDALONE_CONTROLS } from './standalone-controls.ts';

// Reuse the React render checks. The DOM adapters take their content in
// options. Select submits a hidden, read-only text field for native reset.
const overrides = {
  'menu-list': {
    items: [{ id: 'help', as: 'a', href: '#help', label: 'Help' }]
  },
  'number-input': { ariaLabel: 'Copies' },
  select: { options: [{ value: '3', label: 'March' }] },
  table: {
    columns: [{ key: 'name', label: 'Name' }],
    rows: [{ name: 'Report' }]
  },
  tabs: {
    ariaLabel: 'Tools',
    items: [{ value: 'tools', label: 'Tools', panel: 'Settings' }]
  },
  tooltip: { trigger: 'Save' }
};

export const serverSamples = STANDALONE_CONTROLS.map(
  ({ slug, smokeCheck, extraEntries }) => {
    const entry = extraEntries.find(e => e.exportPath === './' + slug + '/dom');
    const name =
      slug === 'number-input' ? 'mountNumberInput' : entry.namedExports[0];
    const { props, children } = smokeCheck;
    const options = {
      ...props,
      ...(children !== undefined && { children }),
      ...overrides[slug]
    };
    return { slug, name, options };
  }
);

// The consumer supplies all kit imports. jsdom is a test dependency.
export async function checkServerControls(load, kit = 'kit95') {
  const { renderControl } = await load('server');
  const { hydrateControl } = await load('hydrate');
  const server = new JSDOM();
  const client = new JSDOM();
  try {
    const host = client.window.document.createElement('div');
    client.window.document.body.append(host);
    for (const [index, { slug, name, options }] of serverSamples.entries()) {
      const { [name]: mount } = await load(slug + '/dom');
      const expectedHtml =
        slug === 'tree-view'
          ? [
              'kit95-tree-view',
              '<details',
              '<summary',
              'aria-current="true"',
              'Letter.txt'
            ]
          : STANDALONE_CONTROLS[index].smokeCheck.expectedHtml;
      const html = renderControl(server.window.document, mount, options);
      host.innerHTML = html;
      const root = host.firstElementChild;
      assert.equal(host.childElementCount, 1, slug);
      for (const expected of expectedHtml) {
        const marker = expected === 'type="hidden"' ? 'hidden=""' : expected;
        assert.ok(
          html
            .replaceAll(': ', ':')
            .includes(marker.replaceAll('kit95-', kit + '-')),
          slug + ' needs ' + marker
        );
      }
      const control = hydrateControl(host, mount, options);
      assert.equal(host.childElementCount, 1, slug);
      control.update(options);
      assert.equal(host.childElementCount, 1, slug);
      control.destroy();
      assert.equal(host.firstElementChild, root, slug);
      assert.equal(host.childElementCount, 1, slug);
    }
    console.log(
      'Checked server rendering and client attachment for ' +
        STANDALONE_CONTROLS.length +
        ' DOM adapters.'
    );
  } finally {
    client.window.close();
    server.window.close();
  }
}
