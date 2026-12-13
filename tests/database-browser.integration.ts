import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium, expect} from '@playwright/test';
import {Pool} from 'pg';

const address = process.env.HUR_TEST_SERVER_URL;
if (!address || !/^http:\/\/127\.0\.0\.1:\d+$/.test(address)) throw new Error('HUR_TEST_SERVER_URL must identify a local test server.');
const connection = process.env.HUR_TEST_DATABASE_URL;
if (!connection || connection !== process.env.HUR_DATABASE_URL) throw new Error('HUR_TEST_DATABASE_URL must match the test server database.');

test('database mode saves through the local server and rejects cross-origin requests', async () => {
  const inspector = new Pool({connectionString: connection});
  try {
    const database = await inspector.query<{name: string}>('SELECT current_database() AS name');
    const existing = await inspector.query<{present: boolean}>(
      "SELECT to_regclass('hur_workspace') IS NOT NULL OR to_regclass('hur_events') IS NOT NULL OR to_regclass('hur_policy_vectors') IS NOT NULL AS present");
    if (database.rows[0]?.name !== 'hur_test' || existing.rows[0]?.present !== false) {
      throw new Error('Browser integration tests require an empty database named hur_test.');
    }
  } finally {
    await inspector.end();
  }
  const foreign = await fetch(address + '/api/workspace', {
    method: 'POST', headers: {'Content-Type': 'application/json', Origin: 'http://example.com'},
    body: JSON.stringify({type: 'load'}),
  });
  assert.equal(foreign.status, 403);
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage();
    await page.route(url => url.origin !== address, route => route.abort());
    await page.addInitScript(() => {
      Object.defineProperty(window, 'Worker', {value: class {
        onmessage?: (event: {data: unknown}) => void;
        postMessage(request: {id: number; policies: Array<{id: string}>}) {
          const vectors = request.policies.map((policy, index) => ({
            id: policy.id, vector: Array.from({length: 384}, (_, i) => i === index ? 1 : 0),
          }));
          queueMicrotask(() => this.onmessage?.({data: {id: request.id, matches: [], vectors, queryVector: vectors[0]?.vector}}));
        }
      }});
    });
    await page.goto(address + '/#lifecycle/W02');
    await expect(page.getByText('Changes are saved in the local database.')).toBeVisible();
    await page.getByRole('button', {name: 'Task owner', exact: true}).click();
    await page.getByRole('button', {name: 'Submit evidence for Revoke account access'}).click();
    await page.getByLabel('Synthetic evidence reference').fill('DEMO-IT-007');
    await page.getByRole('button', {name: 'Submit for review'}).click();
    await expect(page.locator('#status')).toHaveText('Evidence submitted for HR review.');
    await page.reload();
    await expect(page.getByText('DEMO-IT-007', {exact: true})).toBeVisible();
    await page.getByRole('button', {name: 'Review evidence for Revoke account access'}).click();
    await page.getByRole('button', {name: 'Verify evidence', exact: true}).click();
    await expect(page.locator('#status')).toHaveText('Evidence verified.');
    await page.reload();
    await expect(page.getByText('DEMO-IT-007', {exact: true})).toBeVisible();
    const failRequest = (route: import('@playwright/test').Route) => route.abort();
    await page.route('**/api/workspace', failRequest);
    await page.getByRole('button', {name: 'Reopen for Revoke account access'}).click();
    await page.getByLabel('Reason').selectOption('Evidence disputed');
    await page.getByRole('button', {name: 'Reopen task'}).click();
    await expect(page.getByRole('dialog').getByRole('alert')).not.toBeEmpty();
    await page.keyboard.press('Escape');
    await page.unroute('**/api/workspace', failRequest);
    await page.getByRole('link', {name: 'Policies', exact: true}).click();
    await page.getByLabel('Search method').selectOption('semantic');
    await page.getByRole('button', {name: 'Search policies'}).click();
    await expect(page.locator('#results article')).toHaveCount(3);
    await expect(page.locator('#results article').first()).toContainText('P01-EN');
  } finally {
    await browser.close();
  }
});
