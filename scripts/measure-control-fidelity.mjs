import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { build } from 'vite';

import { unpackKit } from '../internal/contracts/packed.mjs';

const [examples, references, ...archives] = process.argv.slice(2);
assert.ok(
  archives.length,
  'Pass the packed examples directory, a directory of local reference images and one or more kit archives.'
);
const { chromium } = createRequire(
  resolve(examples, 'examples/html/package.json')
)('playwright-core');

// Each PNG has a native size and a set of [left, top, width, height] crops.
// Tabs include the first row of the panel. The third tab clears the selected tab.
function classic(version, kit, empty, thumb, track) {
  return {
    [kit]: {
      size: [404, 448],
      tabSelected: [9, 29, 52, 21],
      tabInactive: [109, 31, 44, 19],
      radioChecked: [34, 88, 12, 12],
      radioEmpty: [134, 88, 12, 12],
      sliderThumb: [...thumb, 11, 21],
      sliderTrack: [...track, 20, 4],
      buttonPrimary: [158, 415, 75, 23],
      buttonNormal: [239, 415, 75, 23],
      buttonDisabled: [320, 415, 75, 23]
    },
    ['mouse-' + version]: {
      size: [404, 448],
      checkboxEmpty: [...empty, 13, 13]
    },
    ['timedate-' + version]: {
      size: [404, 341],
      checkboxChecked: [21, 278, 13, 13]
    }
  };
}

const samples = {
  kit95: classic('win95', 'kit95', [97, 180], [135, 287], [72, 294]),
  kit2000: classic('win2000pro', 'kit2000', [88, 287], [141, 334], [78, 341]),
  kitxp: {
    kitxp: {
      size: [404, 455],
      tabSelected: [9, 36, 52, 21],
      tabInactive: [109, 38, 83, 19],
      checkboxEmpty: [33, 91, 13, 13],
      sliderThumb: [170, 253, 11, 21],
      sliderTrack: [116, 261, 20, 4],
      buttonPrimary: [159, 423, 73, 21],
      buttonNormal: [240, 423, 73, 21],
      buttonDisabled: [321, 423, 73, 21]
    },
    mouse3: { size: [404, 455], checkboxChecked: [76, 145, 13, 13] },
    mouse4: {
      size: [404, 455],
      radioChecked: [76, 119, 13, 13],
      radioEmpty: [76, 170, 13, 13]
    }
  },
  kitvista: {
    'kitvista-control': {
      size: [452, 453],
      tabSelected: [28, 49, 92, 21],
      tabInactive: [176, 51, 61, 19],
      buttonPrimary: [184, 398, 73, 21],
      buttonNormal: [265, 398, 73, 21],
      buttonDisabled: [346, 398, 73, 21]
    },
    'vis-layout-image45': {
      size: [62, 39],
      checkboxChecked: [3, 3, 13, 13],
      checkboxEmpty: [3, 23, 13, 13]
    },
    'vis-layout-image53': {
      size: [124, 38],
      radioChecked: [2, 2, 12, 12],
      radioEmpty: [2, 21, 12, 12]
    },
    'ctrl-sliders-image6': {
      size: [300, 50],
      sliderThumb: [169, 15, 10, 18],
      sliderTrack: [58, 21, 20, 4]
    }
  }
};

// Bundle the archive's public DOM adapters. Keep the published CSS unchanged.
async function adapters(root, kit) {
  const entry = join(root, 'controls.js');
  const imports = ['Button', 'Checkbox', 'Radio', 'Slider', 'Tabs'].map(
    name => `export { mount${name} } from '${kit}/${name.toLowerCase()}/dom';`
  );
  writeFileSync(entry, imports.join('\n'));
  const [{ output }] = await build({
    root,
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry, name: 'controls', formats: ['iife'], fileName: 'controls' }
    }
  });
  return output.find(file => file.type === 'chunk').code;
}

function mount(kit) {
  const { mountButton, mountCheckbox, mountRadio, mountSlider, mountTabs } =
    window.controls;
  function host(parent, id) {
    const node = document.createElement('div');
    node.id = id;
    parent.append(node);
    return node;
  }
  const panel = document.createElement('section');
  const labels =
    kit === 'kitvista'
      ? ['Computer Name', 'Hardware', 'Advanced']
      : ['Buttons', 'Pointers', kit === 'kitxp' ? 'Pointer Options' : 'Motion'];
  mountTabs(host(document.body, 'tabs'), {
    ariaLabel: 'Properties',
    items: labels.map((label, index) => ({
      value: String(index),
      label,
      panel: index === 0 ? panel : ''
    }))
  });
  for (const checked of [true, false]) {
    const state = checked ? 'Checked' : 'Empty';
    mountCheckbox(host(panel, 'checkbox' + state), { checked, label: state });
    mountRadio(host(panel, 'radio' + state), { checked, label: state });
  }
  mountSlider(host(panel, 'slider'), {
    size: 137,
    defaultValue: 50,
    ariaLabel: 'Speed'
  });
  const commands = host(document.body, 'commands');
  mountButton(host(commands, 'buttonPrimary'), {
    primary: true,
    children: 'OK'
  });
  mountButton(host(commands, 'buttonNormal'), { children: 'Cancel' });
  mountButton(host(commands, 'buttonDisabled'), {
    disabled: true,
    children: 'Apply'
  });
}

async function measure({ kit, capture, sources, viewport }) {
  async function decode(name, src, [width, height]) {
    const img = new Image();
    img.src = src;
    await img.decode();
    if (img.width !== width || img.height !== height)
      throw new Error(`${name} must be ${width} by ${height} pixels`);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(img, 0, 0);
    return context;
  }

  function crop(context, [x, y, width, height]) {
    if (
      x < 0 ||
      y < 0 ||
      width < 2 ||
      height < 2 ||
      x + width > context.canvas.width ||
      y + height > context.canvas.height
    )
      throw new Error('Invalid crop ' + [x, y, width, height].join(', '));
    return context.getImageData(x, y, width, height);
  }

  function bounds(selector, outset = 0) {
    const { left, top, right, bottom } = document
      .querySelector(selector)
      .getBoundingClientRect();
    const x = Math.round(left);
    const y = Math.round(top);
    return [
      x - outset,
      y - outset,
      Math.round(right) - x + 2 * outset,
      Math.round(bottom) - y + 2 * outset
    ];
  }
  for (const selector of [
    '[role=tab]:first-child[aria-selected=true]',
    '[role=tab]:nth-child(3)[aria-selected=false]',
    '#checkboxChecked input:checked',
    '#checkboxEmpty input:not(:checked)',
    '#radioChecked input:checked',
    '#radioEmpty input:not(:checked)',
    '#buttonPrimary button[data-primary]:enabled',
    '#buttonNormal button:not([data-primary]):enabled',
    '#buttonDisabled button:disabled'
  ]) {
    if (!document.querySelector(selector))
      throw new Error('Expected state ' + selector);
  }
  const panelTop = bounds('[role=tabpanel]:not([hidden])')[1];
  function tab(index) {
    const [x, y, width] = bounds(`[role=tab]:nth-child(${index})`);
    return [x, y, width, panelTop + 1 - y];
  }
  const track = bounds('.' + kit + '-slider-groove');
  track[2] = 20;
  const boxes = {
    tabSelected: tab(1),
    tabInactive: tab(3),
    checkboxChecked: bounds('#checkboxChecked .' + kit + '-checkbox__box'),
    checkboxEmpty: bounds('#checkboxEmpty .' + kit + '-checkbox__box'),
    radioChecked: bounds('#radioChecked .' + kit + '-radio__box'),
    radioEmpty: bounds('#radioEmpty .' + kit + '-radio__box'),
    sliderThumb: bounds('.' + kit + '-slider-thumb'),
    sliderTrack: track,
    // Kit2000 paints the black default frame outside the button as a shadow.
    buttonPrimary: bounds('#buttonPrimary button', kit === 'kit2000' ? 1 : 0),
    buttonNormal: bounds('#buttonNormal button'),
    buttonDisabled: bounds('#buttonDisabled button')
  };

  // Match opposite edges even when the kit keeps a larger pointer target.
  function compare(actual, expected, withText) {
    const { width, height } = expected;
    let difference = 0;
    let exact = 0;
    let rimDifference = 0;
    let rimPixels = 0;
    for (let y = 0; y < height; y++) {
      const row = Math.round((y * (actual.height - 1)) / (height - 1));
      for (let x = 0; x < width; x++) {
        const col = Math.round((x * (actual.width - 1)) / (width - 1));
        const start = 4 * (row * actual.width + col);
        const target = 4 * (y * width + x);
        let delta = 0;
        for (let c = 0; c < 3; c++)
          delta += Math.abs(actual.data[start + c] - expected.data[target + c]);
        difference += delta;
        if (!delta) exact++;
        if (x < 3 || y < 3 || x >= width - 3 || y >= height - 3) {
          rimDifference += delta;
          rimPixels++;
        }
      }
    }
    return {
      exact,
      error: difference / (width * height * 3),
      rimError: withText ? rimDifference / (rimPixels * 3) : undefined
    };
  }

  const image = await decode(kit, capture, viewport);
  const results = {};
  for (const { file, src, size, ...crops } of sources) {
    const original = await decode(file, src, size);
    for (const [name, reference] of Object.entries(crops)) {
      const rendered = boxes[name];
      results[name] = {
        reference,
        rendered,
        ...compare(
          crop(image, rendered),
          crop(original, reference),
          /^(tab|button)/.test(name)
        )
      };
    }
  }
  return results;
}

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function png(bytes) {
  return 'data:image/png;base64,' + bytes.toString('base64');
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chrome' }
);
try {
  for (const archive of archives) {
    using temp = mkdtempDisposableSync(join(tmpdir(), 'controls-'));
    const kit = unpackKit(temp.path, archive);
    const hashes = {};
    const sources = Object.entries(samples[kit]).map(([file, spec]) => {
      const bytes = readFileSync(join(references, file + '.png'));
      hashes[file] = digest(bytes);
      return { file: file + '.png', src: png(bytes), ...spec };
    });
    const local = createRequire(join(temp.path, 'controls.js'));
    const css = ['themes/original', 'controls']
      .map(slug =>
        readFileSync(local.resolve(kit + '/' + slug + '.css'), 'utf8')
      )
      .join('\n');
    const viewport = { width: 404, height: 360 };
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html data-${kit}-theme="original">
      <meta charset="utf-8"><style>${css}
      body{margin:16px;background:var(--${kit}-material);font:12px Arial,sans-serif}
      #slider{margin:12px 0 0 16px}
      #commands{display:flex;gap:6px;margin-top:12px}
      #commands button{width:75px}
      </style><body></body></html>`);
    await page.addScriptTag({ content: await adapters(temp.path, kit) });
    await page.evaluate(mount, kit);
    const capture = await page.screenshot();
    const results = await page.evaluate(measure, {
      kit,
      capture: png(capture),
      sources,
      viewport: [viewport.width, viewport.height]
    });
    await page.close();
    console.log(
      JSON.stringify({
        kit,
        browser: browser.version(),
        archive: digest(readFileSync(archive)),
        references: hashes,
        results
      })
    );
  }
} finally {
  await browser.close();
}
