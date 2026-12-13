import {test} from 'node:test';
import {chromium, expect} from '@playwright/test';
import {Pool} from 'pg';

const address = process.env.HUR_TEST_SERVER_URL;
const connection = process.env.HUR_TEST_DATABASE_URL;
if (!address || !/^http:\/\/127\.0\.0\.1:\d+$/.test(address)) throw new Error('HUR_TEST_SERVER_URL must identify a local test server.');
if (!connection || connection !== process.env.HUR_DATABASE_URL) throw new Error('HUR_TEST_DATABASE_URL must match the test server database.');

test('real opt-in browser embeddings are stored and queried in pgvector', {timeout: 180_000}, async () => {
  const inspector = new Pool({connectionString: connection});
  const browser = await chromium.launch({headless: true});
  try {
    const database = await inspector.query<{name: string}>('SELECT current_database() AS name');
    const existing = await inspector.query<{present: boolean}>(
      "SELECT to_regclass('hur_workspace') IS NOT NULL OR to_regclass('hur_events') IS NOT NULL OR to_regclass('hur_policy_vectors') IS NOT NULL AS present");
    if (database.rows[0]?.name !== 'hur_test' || existing.rows[0]?.present !== false) {
      throw new Error('Model integration tests require an empty database named hur_test.');
    }
    const page = await browser.newPage();
    const failures: string[] = [];
    page.on('requestfailed', request => failures.push(`${new URL(request.url()).hostname}: ${request.failure()?.errorText ?? 'failed'}`));
    await page.goto(address + '/#knowledge');
    await page.getByLabel('Search method').selectOption('semantic');
    await page.getByRole('button', {name: 'Search policies'}).click();
    try {
      await expect(page.locator('#results article')).toHaveCount(3, {timeout: 60_000});
    } catch (error) {
      throw new Error(`Real-model retrieval failed: ${await page.locator('#results').innerText()}; network: ${failures.join(', ')}`, {cause: error});
    }
    await expect(page.locator('#results article').first()).toContainText('P01-EN');
    const stored = await inspector.query<{count: string}>('SELECT count(*) FROM hur_policy_vectors');
    if (Number(stored.rows[0]?.count) < 3) throw new Error('Policy vectors were not persisted.');
  } finally {
    await browser.close();
    await inspector.end();
  }
});
