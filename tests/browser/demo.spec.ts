import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

const views = [
  ['Overview', 'Your operations at a glance'],
  ['Lifecycle & assurance', 'Employee lifecycle'],
  ['Policy retrieval', 'Ask the fictional policy library'],
  ['Business analysis', 'Business analysis'],
  ['Engineering', 'Project 0x4852'],
] as const;

test.beforeEach(async ({context, baseURL}) => {
  // Keep the suite entirely local, even if a future regression opts into the model.
  await context.route(url => url.origin !== baseURL, route => route.abort());
});

for (const [label, title] of views) {
  test(`${label} renders and passes the WCAG 2.2 AA axe checks`, async ({page}) => {
    await page.goto('/');
    const navigation = page.getByRole('navigation', {name: 'Main navigation'});
    const link = navigation.getByRole('link', {name: label, exact: true});
    await link.click();
    await expect(page.getByRole('main').getByRole('heading', {level: 1, name: title})).toBeVisible();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(navigation.locator('[aria-current="page"]')).toHaveCount(1);

    const {violations} = await new AxeBuilder({page})
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations).toEqual([]);
  });
}

test('offboarding requires evidence, persists after reload, and resets to the seed', async ({page}) => {
  await page.goto('/#lifecycle');
  const workflow = page.locator('section').filter({has: page.getByText(/^W02 · employee /)});
  const it = workflow.locator('.task').filter({has: page.getByRole('heading', {name: 'Revoke account access'})});
  const operations = workflow.locator('.task').filter({has: page.getByRole('heading', {name: 'Confirm asset return'})});
  const review = workflow.getByText('review', {exact: true});
  const complete = workflow.getByText('complete', {exact: true});
  const history = page.getByRole('table');

  await expect(review).toBeVisible();
  await expect(it.getByText('reported', {exact: true})).toBeVisible();
  const verifyIT = it.getByRole('button', {name: 'Verify demo evidence'});
  for (const reference of ['', '   ']) {
    page.once('dialog', dialog => dialog.accept(reference));
    await verifyIT.click();
    await expect(page.getByRole('status')).toHaveText('Evidence reference required');
    await expect(it.getByText('reported', {exact: true})).toBeVisible();
    await expect(review).toBeVisible();
  }
  await expect(history.getByText('No changes yet.')).toBeVisible();

  page.once('dialog', dialog => dialog.accept('DEMO-IT-007'));
  await verifyIT.click();
  await expect(it.getByText('evidence DEMO-IT-007')).toBeVisible();
  await expect(review).toBeVisible();

  await operations.getByRole('button', {name: 'Report done'}).click();
  await expect(operations.getByText('reported', {exact: true})).toBeVisible();
  await expect(review).toBeVisible();

  page.once('dialog', dialog => dialog.accept('DEMO-OPS-003'));
  await operations.getByRole('button', {name: 'Verify demo evidence'}).click();
  await expect(operations.getByText('evidence DEMO-OPS-003')).toBeVisible();
  await expect(complete).toBeVisible();
  await expect(history.getByRole('row')).toHaveCount(4);
  await expect(history.getByRole('cell', {name: 'reported → verified'})).toHaveCount(2);
  await expect(history.getByRole('cell', {name: 'pending → reported'})).toHaveCount(1);

  await page.reload();
  await expect(complete).toBeVisible();
  await expect(history.getByRole('row')).toHaveCount(4);

  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name: 'Reset synthetic workspace'}).click();
  await expect(page.getByRole('status')).toHaveText('Synthetic workspace restored.');
  await expect(review).toBeVisible();
  await expect(it.getByText('reported', {exact: true})).toBeVisible();
  await expect(operations.getByText('pending', {exact: true})).toBeVisible();
  await expect(history.getByText('No changes yet.')).toBeVisible();
  await page.reload();
  await expect(review).toBeVisible();
  await expect(history.getByText('No changes yet.')).toBeVisible();
});

for (const [scenario, saved] of [
  ['invalid JSON', '{'],
  ['an incomplete workflow snapshot', JSON.stringify({workflows: [{id: 'W02', tasks: []}]})],
] as const) {
  test(`recovers from ${scenario} in browser storage`, async ({page}) => {
    await page.addInitScript(value => localStorage.setItem('hur-demo-v1', value), saved);
    await page.goto('/#lifecycle');
    await expect(page.getByRole('status').filter({hasText: 'synthetic workspace was restored'})).toBeVisible();
    const workflow = page.locator('section').filter({has: page.getByText(/^W02 · employee /)});
    await expect(workflow.getByText('review', {exact: true})).toBeVisible();
    await expect(workflow.getByRole('heading', {name: 'Revoke account access'})).toBeVisible();
    await expect(workflow.getByRole('button', {name: 'Verify demo evidence'})).toBeVisible();
    await expect(page.getByRole('table').getByText('No changes yet.')).toBeVisible();
  });
}

test('keyword search returns English and Swedish policy passages', async ({page}) => {
  await page.goto('/#knowledge');
  await expect(page.getByLabel('Search method')).toHaveValue('lexical');
  const query = page.getByRole('searchbox', {name: 'Example policy question'});
  const results = page.getByRole('status').getByRole('article');

  for (const [phrase, id] of [['annual leave', 'P01-EN'], ['semester', 'P01-SV']] as const) {
    await query.fill(phrase);
    await page.getByRole('button', {name: 'Search policies'}).click();
    await expect(results).toHaveCount(1);
    await expect(results.getByRole('heading')).toContainText(id);
    await expect(results).toContainText('Keyword overlap:');
  }
});

test('the first Tab reaches the skip link and Enter focuses the current view', async ({page}) => {
  await page.goto('/#engineering');
  const main = page.getByRole('main');
  const heading = main.getByRole('heading', {level: 1, name: 'Project 0x4852'});
  await expect(heading).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {name: 'Skip to content'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();
  await expect(heading).toBeVisible();
  await expect(page).toHaveURL(/#engineering$/);
});
