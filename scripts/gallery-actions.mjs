import assert from 'node:assert/strict';

export async function checkActions(page, rtl) {
  page.setDefaultTimeout(4000);
  const family = name => page.locator('[data-family="' + name + '"]');
  const role = (name, role) => family(name).getByRole(role);
  const focus = locator => locator.and(page.locator(':focus')).waitFor();

  await role('anchor', 'link').press('Enter');
  await page.locator('main[data-destination="#instructions"]').waitFor();
  await role('button', 'button').press('Space');
  await page.locator('main[data-pressed=true]').waitFor();

  const text = role('text-input', 'textbox');
  assert.equal(await text.inputValue(), 'Notes');
  await text.press('End');
  await text.press('Enter');
  await text.press('x');
  assert.equal(await text.inputValue(), 'Notes\nx');
  const check = role('checkbox', 'checkbox');
  await check.press('Space');
  assert.ok(!(await check.isChecked()));
  const radio = role('radio', 'radio');
  await radio.press('Space');
  assert.ok(await radio.isChecked());

  const select = role('select', 'button');
  await select.press('Space');
  await page.keyboard.press('End');
  const april = page.getByRole('option', { name: 'April' });
  await focus(april);
  await page.keyboard.press('Escape');
  await focus(select);
  await select.press('Space');
  await page.keyboard.press('a');
  await focus(april);
  await page.keyboard.press('Enter');
  await focus(select);
  assert.equal(
    await family('select').locator('input[name=month]').inputValue(),
    '4'
  );

  const items = role('menu-list', 'menuitem');
  await items.first().press('ArrowRight');
  await focus(items.last());
  await page.keyboard.press('o');
  await focus(items.first());

  const slider = role('slider', 'slider');
  await slider.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  assert.equal(await slider.inputValue(), '26');
  await slider.press('Home');
  assert.equal(await slider.inputValue(), '0');

  const color = family('color-input').locator('input[type=color]');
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
      .locator('.kit95-color-input__preview')
      .evaluate(node => getComputedStyle(node).backgroundColor),
    'rgb(255, 0, 0)'
  );

  const day = date => family('date-picker').getByRole('button', { name: date });
  await day('Thursday, August 24, 1995').press(
    rtl ? 'ArrowLeft' : 'ArrowRight'
  );
  await focus(day('Friday, August 25, 1995'));
  await page.keyboard.press('PageDown');
  await focus(day('Monday, September 25, 1995'));

  const tree = role('tree-view', 'treeitem');
  const files = tree.first();
  await files.press(rtl ? 'ArrowRight' : 'ArrowLeft');
  assert.equal(await files.getAttribute('aria-expanded'), 'false');
  await files.press(rtl ? 'ArrowLeft' : 'ArrowRight');
  await page.keyboard.press('ArrowDown');
  await focus(tree.nth(1));
  await page.keyboard.press('Enter');
  assert.equal(await tree.nth(1).getAttribute('aria-selected'), 'true');

  const trigger = family('tooltip').locator('.kit95-tooltip-trigger');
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
