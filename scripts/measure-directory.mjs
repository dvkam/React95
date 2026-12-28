import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

import { endpoint, people } from '../examples/directory/people.mjs';
import { serve } from '../examples/html/benchmark/http.mjs';
import { buildDirectory } from './build-directory.mjs';

assert.ok(
  process.argv[2],
  'Pass a directory created by verify:package --examples.'
);
const examples = resolve(process.argv[2], 'examples');
const { chromium } = createRequire(join(examples, 'html/package.json'))(
  'playwright-core'
);
const allApps = ['html', 'react', 'angular', 'vue', 'solid', 'svelte'];
const requested = process.argv.slice(3).filter(a => !a.startsWith('--'));
const apps = requested.length ? requested : allApps;
assert.ok(
  apps.every(app => allApps.includes(app)),
  'Unknown example'
);
const strategies = ['each', 'pause', 'lookup'];
const report = {};
const progressive = process.argv.includes('--progressive');

async function run(browser, assets, encoding, delay) {
  const server = await serve(assets, encoding, endpoint);
  const page = await browser.newPage();
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto(server.url);
    const field = page.getByRole('combobox', { name: 'Find a person' });
    await field.waitFor();
    const initial = server.snapshot();
    const timings = [];
    const choices = page.getByRole('option');
    await field.evaluate(input => {
      let revision = 0;
      input.addEventListener(
        'input',
        () => {
          const now = performance.now();
          const sample = ++revision;
          window.readyIn = null;
          function check() {
            if (sample !== revision) return;
            if (
              input.getAttribute('aria-busy') !== 'true' &&
              document.querySelector('[role=option]')
            ) {
              window.readyIn = Math.round(performance.now() - now);
            } else requestAnimationFrame(check);
          }
          requestAnimationFrame(check);
        },
        true
      );
    });
    async function type(text) {
      await field.pressSequentially(text, { delay });
      await page.waitForFunction(() => window.readyIn != null);
      timings.push(await page.evaluate(() => window.readyIn));
      const term = (await field.inputValue()).trim().toLowerCase();
      const expected = people(term).people;
      assert.equal(await choices.count(), expected.length, term);
      for (const [index, person] of expected.entries()) {
        const label = await choices.nth(index).innerText();
        for (const value of [person.name, person.email, person.team])
          assert.ok(label.includes(value), term + ' missing ' + value);
      }
    }
    async function pick(name, team) {
      await page.getByRole('option', { name: new RegExp(team) }).click();
      await page.getByRole('button', { name: 'Remove ' + name }).waitFor();
      assert.equal(await field.inputValue(), '');
    }
    await type('Sam');
    await type(' Lee');
    await pick('Sam Lee', 'Legal');
    await type('Ada');
    await type(' Perez');
    await pick('Ada Perez', 'Design');
    await page.getByRole('button', { name: 'Remove Sam Lee' }).click();
    await type('Sam');
    await pick('Sam Lee', 'Design');
    const total = server.snapshot();
    const api = Object.fromEntries(
      Object.entries(total).map(([k, v]) => [k, v - initial[k]])
    );
    const calls = server.requests.slice(initial.requests);
    assert.ok(
      calls.every(r => r.url.startsWith('/people?') && r[encoding] > 0)
    );
    assert.deepEqual(errors, []);
    return {
      initial,
      api,
      total,
      timings,
      queries: calls.map(r => new URL(r.url, server.url).searchParams.get('q'))
    };
  } catch (e) {
    console.error(errors, server.requests);
    throw e;
  } finally {
    await page.close();
    server.close();
  }
}

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
);
try {
  // All six apps can serve this same HTML document on a separate route.
  // Run the shared page once per workload, without any framework runtime.
  const reference = {};
  if (progressive) {
    const form = await buildDirectory(examples, 'html', 'progressive');
    for (const encoding of ['gzip', 'br']) {
      for (const delay of [45, 155]) {
        const sample = await run(browser, form, encoding, delay);
        assert.equal(sample.initial.requests, 1);
        reference[encoding + '-' + delay] = sample;
        console.log(
          'shared form',
          encoding,
          delay,
          sample.initial.total,
          sample.api.total,
          sample.total.total
        );
      }
    }
  }
  for (const app of apps) {
    const assets = {};
    for (const mode of strategies)
      assets[mode] = await buildDirectory(examples, app, mode);
    report[app] = {};
    for (const encoding of ['gzip', 'br']) {
      for (const delay of [45, 155]) {
        const key = encoding + '-' + delay;
        const each = await run(browser, assets.each, encoding, delay);
        const pause = await run(browser, assets.pause, encoding, delay);
        const lookup = await run(browser, assets.lookup, encoding, delay);
        const percent = (base, part) =>
          Math.round((1 - lookup[part].total / base[part].total) * 1000) / 10;
        report[app][key] = {
          each,
          pause,
          lookup,
          apiSaving: percent(each, 'api'),
          vsPause: percent(pause, 'api'),
          totalSaving: percent(each, 'total')
        };
        console.log(
          app,
          key,
          each.api.requests,
          pause.api.requests,
          lookup.api.requests,
          each.api.total,
          pause.api.total,
          lookup.api.total,
          percent(each, 'api'),
          percent(pause, 'api'),
          percent(each, 'total')
        );
        if (progressive) {
          const form = reference[key];
          const saving = base =>
            Math.round((1 - form.total.total / base.total.total) * 1000) / 10;
          const comparison = {
            form,
            vsEach: saving(each),
            vsPause: saving(pause),
            vsLookup: saving(lookup)
          };
          report[app][key].progressive = comparison;
          console.log(
            app,
            key,
            'shared form savings',
            comparison.vsEach,
            comparison.vsPause,
            comparison.vsLookup
          );
        }
        if (process.argv.includes('--check')) {
          if (progressive)
            assert.ok(
              reference[key].total.total * 2 <= each.total.total,
              app + ' shared form exceeded half the every-input visit'
            );
          assert.equal(
            each.api.requests,
            19,
            'Every input must reach the reference server'
          );
          assert.ok(
            lookup.api.total * 2 <= each.api.total,
            app + ' exceeded the API budget'
          );
        }
      }
    }
  }
  const output = process.argv.find(arg => arg.startsWith('--output='));
  if (output)
    writeFileSync(output.slice(9), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
