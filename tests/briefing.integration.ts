import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium, expect} from '@playwright/test';
import {Pool} from 'pg';

const address = process.env.HUR_TEST_SERVER_URL;
if (!address || !/^http:\/\/127\.0\.0\.1:\d+$/.test(address)) throw new Error('Use a loopback HUR_TEST_SERVER_URL.');
const connection = process.env.HUR_TEST_DATABASE_URL;
if (!connection || connection !== process.env.HUR_DATABASE_URL) throw new Error('Use the dedicated test database for the server.');

test('a real briefing reaches the reviewer and changes nothing in PostgreSQL', async () => {
  const inspector = new Pool({connectionString: connection});
  const browser = await chromium.launch();
  try {
    const database = await inspector.query<{name: string}>('SELECT current_database() AS name');
    assert.equal(database.rows[0]?.name, 'hur_test', 'A database named hur_test is required.');
    const page = await browser.newPage();
    await page.route(url => url.origin !== address, route => route.abort());
    await page.goto(address + '/#lifecycle/W02');
    const button = page.getByRole('button', {name: 'Draft case briefing'});
    await expect(button).toBeVisible();
    const snapshot = async () => (await inspector.query(
      'SELECT (SELECT to_jsonb(w) FROM hur_workspace w) AS workspace, (SELECT count(*) FROM hur_events) AS events')).rows[0];
    const before = await snapshot();
    await button.click();
    await expect(page.getByRole('heading', {name: 'AI draft, not evidence'})).toBeVisible({timeout: 35_000});
    assert.ok(await page.locator('.briefing-sources strong').count() > 0, 'each sentence shows a task status');
    assert.deepEqual(await snapshot(), before);
    await page.reload();
    await expect(button).toBeVisible();
    await expect(page.getByRole('heading', {name: 'AI draft, not evidence'})).toHaveCount(0);
    for (const role of ['Task owner', 'Auditor']) {
      await page.getByRole('button', {name: role, exact: true}).click();
      await expect(button).toHaveCount(0);
    }
  } finally {
    await Promise.all([browser.close(), inspector.end()]);
  }
});
