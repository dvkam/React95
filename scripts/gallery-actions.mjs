import assert from 'node:assert/strict';

export async function checkActions(page, rtl, kit) {
  page.setDefaultTimeout(4000);
  const family = name => page.locator('[data-family="' + name + '"]');
  const role = (name, role) => family(name).getByRole(role);
  function hasMark(locator) {
    return locator.evaluate(element => {
      const mark = getComputedStyle(element, '::before');
      return (
        mark.content !== 'none' &&
        mark.borderInlineStartStyle === 'solid' &&
        mark.borderInlineStartWidth === '2px' &&
        mark.borderInlineStartColor === getComputedStyle(element).color
      );
    });
  }
  const focus = locator => locator.and(page.locator(':focus')).waitFor();

  await role('anchor', 'link').press('Enter');
  await page.locator('main[data-destination="#instructions"]').waitFor();
  await role('button', 'button').press('Space');
  await page.locator('main[data-pressed=true]').waitFor();

  const text = family('text-input').getByRole('textbox', { name: 'Comments' });
  await family('number-input')
    .getByRole('spinbutton', { name: 'Copies' })
    .waitFor();
  assert.equal(await text.inputValue(), 'Notes');
  await text.press('End');
  await text.press('Enter');
  await text.press('x');
  assert.equal(await text.inputValue(), 'Notes\nx');
  const check = role('checkbox', 'checkbox');
  await check.press('Space');
  assert.ok(!(await check.isChecked()));
  const events = async name =>
    JSON.parse(await page.locator('main').getAttribute('data-' + name));
  const radio = role('radio', 'radio');
  await radio.press('Space');
  assert.ok(!(await radio.isChecked()));
  assert.equal(await events('radio'), null);
  await radio.press('Space');
  assert.ok(await radio.isChecked());
  await radio.press('Space');
  assert.deepEqual((await events('radio')).sort(), ['change', 'input']);

  const select = family('select').getByRole('combobox', { name: 'Month' });
  const list = family('select').getByRole('listbox', { name: 'Month' });
  const april = list.getByRole('option', { name: 'April' });
  async function checkActiveMonth() {
    await focus(select);
    await april.waitFor();
    assert.equal(await select.getAttribute('aria-expanded'), 'true');
    const activeId = await april.getAttribute('id');
    assert.ok(activeId);
    assert.equal(await select.getAttribute('aria-activedescendant'), activeId);
    assert.equal(
      await select.getAttribute('aria-controls'),
      await list.getAttribute('id')
    );
  }
  await select.press('Enter');
  await page.keyboard.press('End');
  await checkActiveMonth();
  assert.ok(await hasMark(list.getByRole('option', { name: 'March' })));
  assert.ok(!(await hasMark(april)));
  await page.keyboard.press('Escape');
  await focus(select);
  assert.equal(await select.textContent(), 'March');
  await select.press('a');
  await checkActiveMonth();
  await page.keyboard.press('Enter');
  await focus(select);
  assert.equal(await select.getAttribute('aria-expanded'), 'false');
  assert.equal(await select.getAttribute('aria-controls'), null);
  assert.equal(await select.getAttribute('aria-activedescendant'), null);
  assert.equal(
    await family('select').locator('input[name=month]').inputValue(),
    '4'
  );

  const items = role('menu-list', 'menuitem');
  await items.first().press('ArrowRight');
  await focus(items.last());
  await page.keyboard.press('o');
  await focus(items.first());

  const slider = family('slider').getByRole('slider', { name: 'Volume' });
  await slider.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  assert.equal(await slider.inputValue(), '26');
  await slider.press('Home');
  assert.equal(await slider.inputValue(), '0');

  const color = family('color-input').getByLabel('Accent color');
  await color.evaluate(input => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    ).set.call(input, '#ff0000');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(
    await family('color-input')
      .locator(`.${kit}-color-input__preview`)
      .evaluate(node => getComputedStyle(node).backgroundColor),
    'rgb(255, 0, 0)'
  );

  const steppers = page.locator(`.${kit}-number-input__button`);
  assert.equal(await steppers.count(), 4);
  for (const stepper of await steppers.all()) {
    // Firefox reports 24px directly. Subtracting fractional viewport
    // coordinates in Playwright can report 23.999996px for the same box.
    const [width, height] = await stepper.evaluate(node => {
      const rect = node.getBoundingClientRect();
      return [rect.width, rect.height];
    });
    assert.ok(
      width >= 24 && height >= 24,
      `Number stepper is ${width} by ${height}px. Expected at least 24px per side.`
    );
  }
  const day = date => family('date-picker').getByRole('button', { name: date });
  await day('Thursday, August 24, 1995').press(
    rtl ? 'ArrowLeft' : 'ArrowRight'
  );
  await focus(day('Friday, August 25, 1995'));
  await page.keyboard.press('PageDown');
  await focus(day('Monday, September 25, 1995'));

  const picker = family('file-drop-field');
  const input = picker.locator('input[type=file]');
  const letter = {
    name: 'Letter.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Hello')
  };
  await input.setInputFiles([
    letter,
    { ...letter, name: 'Wrong.csv', mimeType: 'text/csv' }
  ]);
  const firstPick = { accepted: ['Letter.txt'], rejected: ['Wrong.csv'] };
  assert.deepEqual(await events('files'), [firstPick]);
  assert.equal(await input.inputValue(), '');
  await picker
    .getByRole('button', { name: 'Dismiss Wrong.csv' })
    .press('Enter');
  await focus(input);
  await picker.locator(`.${kit}-file-drop-field__well`).evaluate(well => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(['Hello'], 'Drop.txt', { type: 'text/plain' })
    );
    for (const type of ['dragenter', 'dragover', 'drop']) {
      well.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer })
      );
    }
  });
  assert.deepEqual(await events('files'), [
    firstPick,
    { accepted: ['Drop.txt'], rejected: [] }
  ]);
  const remove = family('transfer-queue').getByRole('button', {
    name: 'Remove Letter.txt'
  });
  await remove.press('Space');
  assert.deepEqual(await events('transfer'), [{ id: 'a', action: 'remove' }]);
  await focus(remove);

  const table = family('table').getByRole('table', { name: 'Documents' });
  assert.equal(await table.locator('thead tr').count(), 2);
  assert.equal(await table.locator('tbody').count(), 2);
  const pages = table.getByRole('columnheader', { name: 'Pages' });
  assert.equal(await pages.getAttribute('scope'), 'colgroup');
  assert.equal(await pages.getAttribute('colspan'), '2');
  await table
    .locator('tfoot')
    .getByRole('rowheader', { name: 'All' })
    .waitFor();
  const heading = table.getByRole('columnheader', { name: 'Name' });
  assert.equal(await heading.getAttribute('rowspan'), '2');
  assert.equal(await heading.getAttribute('aria-sort'), 'ascending');
  const sort = heading.getByRole('button', { name: 'Name' });
  await sort.press('Enter');
  assert.deepEqual(await events('sort'), [
    { column: 'name', direction: 'desc' }
  ]);
  await focus(sort);

  const files = family('tree-view').getByRole('treeitem', {
    name: 'Files',
    exact: true
  });
  const treeFile = files.getByRole('group').getByRole('treeitem', {
    name: 'Letter.txt',
    exact: true
  });
  const collapse = rtl ? 'ArrowRight' : 'ArrowLeft';
  const expand = rtl ? 'ArrowLeft' : 'ArrowRight';
  assert.equal(await files.getAttribute('aria-expanded'), 'true');
  assert.equal(await treeFile.count(), 1);
  await files.press(collapse);
  assert.equal(await files.getAttribute('aria-expanded'), 'false');
  assert.equal(await treeFile.count(), 0);
  await focus(files);
  await page.keyboard.press(expand);
  assert.equal(await files.getAttribute('aria-expanded'), 'true');
  await focus(files);
  await page.keyboard.press(expand);
  await focus(treeFile);
  await page.keyboard.press(collapse);
  await focus(files);
  await page.keyboard.press('ArrowDown');
  await focus(treeFile);
  await page.keyboard.press('Enter');
  assert.equal(await treeFile.getAttribute('aria-selected'), 'true');
  await page.keyboard.press(collapse);
  await focus(files);
  assert.ok(await hasMark(treeFile.locator(`.${kit}-tree-text`)));
  assert.ok(!(await hasMark(files.locator(`.${kit}-tree-text`).first())));

  const settings = family('tabs');
  const tray = settings.getByRole('tab', { name: 'Tray 1' });
  const paper = settings.getByRole('tab', { name: 'Paper' });
  const copies = settings.getByRole('textbox', { name: 'Copies per sheet' });
  await tray.press('Tab');
  await focus(copies);
  await copies.fill('0');
  await paper.click();
  await paper.press('Enter');
  await paper.press('Space');
  assert.equal(await tray.getAttribute('aria-selected'), 'true');
  assert.equal(new URL(page.url()).hash, '');
  await copies.fill('12');
  await paper.evaluate(tab =>
    tab.addEventListener('click', event => event.preventDefault(), {
      once: true,
      capture: true
    })
  );
  await paper.click();
  assert.equal(await tray.getAttribute('aria-selected'), 'true');
  assert.equal(new URL(page.url()).hash, '');
  await tray.press('End');
  await page.waitForURL('**/#paper-settings');
  await focus(paper);
  await page.keyboard.press('Tab');
  await focus(settings.getByRole('tabpanel', { name: 'Paper' }));
  await paper.press('Home');
  await focus(tray);
  assert.equal(await copies.inputValue(), '12');

  const trigger = family('tooltip').locator(`.${kit}-tooltip-trigger`);
  await trigger.focus();
  const tip = page.getByRole('tooltip');
  await tip.waitFor();
  assert.equal(
    await trigger.getAttribute('aria-describedby'),
    await tip.getAttribute('id')
  );
  await page.keyboard.press('Escape');
  await tip.waitFor({ state: 'hidden' });
  await focus(trigger);
}
