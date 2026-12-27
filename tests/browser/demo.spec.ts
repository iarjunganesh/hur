import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';
import type {Page} from '@playwright/test';
import packageInfo from '../../package.json' with {type: 'json'};
import {newWorkspace, actOnTask} from '../../src/web/lib/workspace.ts';
import seed from '../../public/data/seed.json' with {type: 'json'};
import type {Seed} from '../../src/web/lib/domain.ts';
import {MODEL, REVISION} from '../../src/web/lib/ai-model.ts';

const views = [
  ['Workforce', 'Workforce overview'],
  ['Lifecycle', 'Lifecycle workspace'],
  ['Policies', 'Policy library'],
  ['Business analysis', 'Business analysis'],
  ['Engineering', 'Project 0x4852'],
] as const;

const panel = (page: Page) => page.locator('.case-panel');
const task = (page: Page, name: string) => panel(page).getByRole('listitem')
  .filter({has: page.getByRole('heading', {name, exact: true})});
const button = (page: Page, name: string) => page.getByRole('button', {name, exact: true});
const checkAccessibility = async (page: Page): Promise<void> => {
  const {violations} = await new AxeBuilder({page})
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations).toEqual([]);
};

test.beforeEach(async ({context, baseURL}) => {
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
    await checkAccessibility(page);
  });
}

test('the static export offers no agents and no AI briefings', async ({page}) => {
  await page.goto('/#lifecycle/W02');
  await expect(button(page, 'Download JSON packet')).toBeVisible();
  await expect(button(page, 'Draft case briefing')).toHaveCount(0);
  await expect(button(page, 'Run department orchestrator')).toHaveCount(0);
});

test('the Engineering diagram distinguishes the embedding worker and local department agents', async ({page}) => {
  await page.goto('/');
  await page.getByRole('link', {name: 'Engineering', exact: true}).click();
  await button(page, 'Hugging Face').click();
  await expect(page.getByText('Hugging Face serves model files and tokenizer metadata at the same pinned revision.')).toBeVisible();
  await button(page, 'Department agents').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('IT, Payroll, Operations, Security and Finance run as separate loopback A2A 1.0 processes alongside an Orchestrator agent and return synthetic evidence using fixed rules.')).toBeVisible();
  await button(page, 'Simulated HR reviewer').click();
  await expect(page.getByText('The reviewer can request a simulated agent report. Verification is a separate HR action.')).toBeVisible();
});

test('the theme follows the system, can be pinned, survives a reload and passes axe in dark', async ({page}) => {
  await page.emulateMedia({colorScheme: 'dark'});
  await page.goto('/');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  const theme = page.getByRole('group', {name: 'Colour theme'});
  await expect(theme.getByRole('radio', {name: 'Dark'})).toBeChecked();
  await expect(page.locator('header img.theme-dark-only')).toBeVisible();
  await expect(page.locator('header img.theme-light-only')).toBeHidden();
  await page.getByRole('link', {name: 'Engineering', exact: true}).click();
  await expect(page.locator('.diagram img.theme-dark-only').first()).toBeVisible();
  await checkAccessibility(page);

  await theme.getByRole('radio', {name: 'Light'}).check();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('group', {name: 'Colour theme'}).getByRole('radio', {name: 'Light'})).toBeChecked();
  await expect(page.locator('header img.theme-light-only')).toBeVisible();
  await checkAccessibility(page);

  const palette = page.getByRole('combobox', {name: 'Colour palette'});
  await expect(palette).toHaveValue('charcoal');
  await palette.selectOption('frost');
  await expect(root).toHaveAttribute('data-palette', 'frost');
  await page.reload();
  await expect(root).toHaveAttribute('data-palette', 'frost');
  await expect(page.getByRole('combobox', {name: 'Colour palette'})).toHaveValue('frost');
  await checkAccessibility(page);
  await page.getByRole('combobox', {name: 'Colour palette'}).selectOption('charcoal');
  await expect(root).not.toHaveAttribute('data-palette');
});

test('clicking the HuR brand link resets to the root URL and main Lifecycle view', async ({page, baseURL}) => {
  await page.goto('/#engineering');
  await expect(page.getByRole('heading', {level: 1, name: 'Project 0x4852'})).toBeVisible();
  await page.locator('header a.brand').click();
  await expect(page).toHaveURL(baseURL + '/');
  await expect(page.getByRole('heading', {level: 1, name: 'Lifecycle workspace'})).toBeVisible();

  await page.getByRole('link', {name: /Gun Andersson/}).click();
  await expect(page).toHaveURL(/#lifecycle\/W01$/);
  await page.locator('header a.brand').click();
  await expect(page).toHaveURL(baseURL + '/');
  await expect(page.getByRole('heading', {level: 2, name: 'Simon Nilsson'})).toBeVisible();
});

async function submit(page: Page, owner: string, label: string, reference: string): Promise<void> {
  await button(page, 'Task owner').click();
  await page.getByLabel('Team', {exact: true}).selectOption(owner);
  await button(page, `Submit evidence for ${label}`).click();
  await page.getByLabel('Synthetic evidence reference').fill(reference);
  await button(page, 'Submit for review').click();
  await expect(task(page, label)).toContainText('Awaiting review');
  await expect(task(page, label)).toContainText(reference);
  await button(page, 'HR reviewer').click();
}

async function verify(page: Page, label: string, reference?: string): Promise<void> {
  await button(page, `Review evidence for ${label}`).click();
  if (reference) await page.getByLabel('Synthetic evidence reference').fill(reference);
  await button(page, 'Verify evidence').click();
  await expect(task(page, label)).toContainText('Verified reference');
}

test('offboarding returns incomplete evidence, verifies required tasks, and reopens a closed case', async ({page}) => {
  await page.goto('/#lifecycle/W02');
  const it = 'Revoke account access';
  await button(page, 'Review next task').click();
  await expect(page.getByRole('dialog')).toContainText('Transfer work and ownership');
  await page.keyboard.press('Escape');
  await button(page, `Review evidence for ${it}`).click();
  for (const reference of ['', '   ']) {
    await page.getByLabel('Synthetic evidence reference').fill(reference);
    await button(page, 'Verify evidence').click();
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('Evidence reference required.');
  }
  await page.keyboard.press('Escape');
  await expect(task(page, it)).toContainText('Awaiting review');
  await button(page, `Return to owner for ${it}`).click();
  await page.getByLabel('Reason').selectOption('Evidence incomplete');
  await button(page, 'Return task').click();
  await expect(task(page, it)).toContainText('Review reason: Evidence incomplete');
  await expect(panel(page).locator('#case-heading')).toBeFocused();
  await page.reload();
  await expect(task(page, it)).toContainText('Review reason: Evidence incomplete');

  await submit(page, 'IT', it, 'DEMO-IT-007');
  await verify(page, it);
  await submit(page, 'Operations', 'Confirm asset return', 'DEMO-OPS-003');
  await verify(page, 'Confirm asset return');
  await expect(panel(page).getByText('In progress', {exact: true})).toBeVisible();
  await verify(page, 'Transfer work and ownership', 'DEMO-MGR-002');
  await expect(task(page, 'Offer exit interview')).toContainText('To do');
  await expect(panel(page).getByText('Closed', {exact: true})).toBeVisible();
  await page.getByRole('link', {name: 'Workforce', exact: true}).click();
  await expect(page.getByText('1 / 2')).toBeVisible();
  await page.getByRole('link', {name: 'Lifecycle', exact: true}).click();
  await page.reload();
  await expect(panel(page).getByText('Closed', {exact: true})).toBeVisible();
  await button(page, `Reopen for ${it}`).click();
  await page.getByLabel('Reason').selectOption('Evidence disputed');
  await button(page, 'Reopen task').click();
  await expect(task(page, it)).toContainText('Review reason: Evidence disputed');
  await expect(task(page, it)).not.toContainText('DEMO-IT-007');
  await expect(panel(page).getByText('In progress', {exact: true})).toBeVisible();
  await page.getByText('Case activity', {exact: true}).click();
  await expect(page.getByRole('cell', {name: 'verified → pending'})).toBeVisible();
  await expect(page.getByRole('cell', {name: /Evidence disputed/})).toBeVisible();
  await page.getByRole('link', {name: 'Workforce', exact: true}).click();
  await expect(page.getByText('0 / 2')).toBeVisible();
  await page.getByRole('link', {name: 'Lifecycle', exact: true}).click();
  page.once('dialog', dialog => dialog.accept());
  await button(page, 'Reset synthetic workspace').click();
  await expect(page.locator('#status')).toHaveText('Synthetic workspace restored.');
  await expect(task(page, it)).toContainText('Awaiting review');
});

test('onboarding closes with first-month follow-up pending', async ({page}) => {
  await page.goto('/#lifecycle/W01');
  await verify(page, 'Provision account', 'DEMO-IT-001');
  await submit(page, 'Payroll', 'Confirm payroll setup', 'DEMO-PAY-001');
  await verify(page, 'Confirm payroll setup');
  await expect(panel(page).getByText('In progress', {exact: true})).toBeVisible();
  await submit(page, 'Line manager', 'Complete role and workplace induction', 'DEMO-MGR-001');
  await verify(page, 'Complete role and workplace induction');
  await expect(panel(page).getByText('Closed', {exact: true})).toBeVisible();
  await expect(task(page, 'Hold onboarding follow-up')).toContainText('To do');
});

test('new synthetic cases persist and can be found with the queue filters', async ({page}) => {
  await page.goto('/');
  await button(page, 'New case').click();
  await checkAccessibility(page);
  await page.getByLabel('Effective date').fill('2026-12-15');
  await button(page, 'Create case').click();
  await expect(page.locator('#status')).toHaveText('Case W03 created.');
  await expect(panel(page)).toContainText('2026-12-15');
  await expect(panel(page)).toContainText('0 of 5 required verified');
  await page.reload();
  await expect(panel(page)).toContainText('W03');
  await page.getByLabel('Filter cases').selectOption('Closed');
  await expect(page.getByText('No cases match this filter.')).toBeVisible();
  await page.getByLabel('Filter cases').selectOption('Open');
  await expect(page.getByRole('link', {name: /^W03/})).toBeVisible();

  await button(page, 'New case').click();
  await page.getByLabel('Effective date').fill('2026-12-16');
  await button(page, 'Create case').click();
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveText('This person already has a case of that type.');
});

test('the mobile workspace keeps the task-owner actions in the viewport', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/#lifecycle/W02');
  await button(page, 'Task owner').click();
  await expect(task(page, 'Revoke account access')).toBeVisible();
  await expect(task(page, 'Confirm asset return')).toHaveCount(0);
  await expect(button(page, 'Review evidence for Revoke account access')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await checkAccessibility(page);
});

for (const [scenario, saved] of [
  ['invalid JSON', '{'],
  ['an incomplete workflow snapshot', JSON.stringify({workflows: [{id: 'W02', tasks: []}]})],
] as const) {
  test(`recovers from ${scenario} in browser storage`, async ({page}) => {
    await page.addInitScript(value => localStorage.setItem('hur-demo-v1', value), saved);
    await page.goto('/#lifecycle/W02');
    await expect(page.getByRole('status').filter({hasText: 'synthetic workspace was restored'})).toBeVisible();
    await expect(panel(page).getByText('In progress', {exact: true})).toBeVisible();
    await expect(task(page, 'Revoke account access')).toContainText('Awaiting review');
    await page.getByText('Case activity', {exact: true}).click();
    await expect(page.getByRole('cell', {name: 'No changes yet.'})).toBeVisible();
  });
}

test('keyword search returns English and Swedish policy passages', async ({page}) => {
  await page.goto('/#knowledge');
  await expect(page.getByLabel('Search method')).toHaveValue('lexical');
  const query = page.getByRole('searchbox', {name: 'Example policy question'});
  const results = page.getByRole('status').getByRole('article');
  for (const [phrase, id] of [
    ['annual leave', 'P01-EN'], ['semester', 'P01-SV'],
    ['offboarding', 'P03-EN'], ['introduktion', 'P02-SV'],
  ] as const) {
    await query.fill(phrase);
    await button(page, 'Search policies').click();
    await expect(results).toHaveCount(1);
    await expect(results.getByRole('heading')).toContainText(id);
    await expect(results).toContainText('Keyword overlap:');
  }
});

test('malformed seed data is rejected before rendering the workspace', async ({page}) => {
  await page.route('**/data/seed.json', route => route.fulfill({
    contentType: 'application/json', body: JSON.stringify({...seed, synthetic: false}),
  }));
  await page.goto('/');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('synthetic demo data could not be loaded');
  await expect(page.locator('.case-panel')).toHaveCount(0);
});

test('search validation blocks overlong questions and unknown modes even when HTML constraints are bypassed', async ({page}) => {
  await page.goto('/#knowledge');
  const query = page.getByRole('searchbox', {name: 'Example policy question'});
  await expect(query).toBeVisible();
  await query.evaluate((element: HTMLInputElement) => { element.value = 'z'.repeat(251); });
  await button(page, 'Search policies').click();
  await expect(page.locator('#results')).toHaveText('Search questions must be at most 250 characters.');
  await expect(page.locator('#results article')).toHaveCount(0);
  await query.fill('semester');
  await page.getByLabel('Search method').evaluate((element: HTMLSelectElement) => {
    element.add(new Option('Unknown', 'unknown', true, true));
  });
  await button(page, 'Search policies').click();
  await expect(page.locator('#results')).toHaveText('Choose a valid search method.');
  await expect(page.locator('#results article')).toHaveCount(0);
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

test('the production export hydrates under its policy and blocks an unlisted inline script', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => {
      document.documentElement.dataset.lastCspViolation = event.effectiveDirective + ':' + event.blockedURI;
    });
  });
  const response = await page.goto('/');
  const policy = response?.headers()['content-security-policy'] ?? '';
  expect(policy).toContain("'sha256-");
  expect(policy).not.toContain("'unsafe-inline'");
  await expect(page.locator('[data-version]')).toHaveText(packageInfo.version);
  await button(page, 'New case').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('link', {name: 'Engineering', exact: true}).click();
  await button(page, 'Verify with a reference').click();
  await expect(button(page, 'Verify with a reference')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).not.toHaveAttribute('data-last-csp-violation', /.+/);
  expect(errors).toEqual([]);
  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = "document.documentElement.dataset.inlineFixture = 'ran'";
    document.body.append(script);
  });
  await expect(page.locator('html')).toHaveAttribute('data-last-csp-violation', 'script-src-elem:inline');
  await expect(page.locator('html')).not.toHaveAttribute('data-inline-fixture', 'ran');

  const fallback = await page.goto('/missing-page');
  expect(fallback?.status()).toBe(404);
  expect(fallback?.headers()['content-security-policy']).toContain("'sha256-");
  expect(fallback?.headers()['content-security-policy']).not.toBe(policy);
  await expect(page.getByRole('heading', {name: 'This page does not exist'})).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-last-csp-violation', /.+/);
});

test('the framework reloads the pre-migration workspace from the same storage key', async ({page}) => {
  const workspace = newWorkspace(seed as Seed);
  actOnTask(workspace, 'W02', 'T1', 'verify', 'DEMO-IT-007');
  await page.addInitScript(value => localStorage.setItem('hur-demo-v1', value), JSON.stringify(workspace));
  await page.goto('/#lifecycle/W02');
  await expect(task(page, 'Revoke account access')).toContainText('Verified reference DEMO-IT-007');
  await page.getByText('Case activity', {exact: true}).click();
  await expect(page.getByRole('cell', {name: 'reported → verified'})).toBeVisible();
});

test('the optional worker starts only after semantic search is submitted', async ({page}) => {
  await page.addInitScript(() => {
    let starts = 0;
    Object.defineProperty(window, 'workerStarts', {get: () => starts});
    Object.defineProperty(window, 'Worker', {value: class {
      onmessage?: (event: {data: unknown}) => void;
      constructor() { starts++; }
      postMessage(request: {id: number; policies: Array<Record<string, unknown>>}) {
        this.onmessage?.({data: {id: request.id, matches: request.policies.slice(0, 3).map(policy => ({...policy, score: 1}))}});
      }
    }});
  });
  await page.goto('/#knowledge');
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status')).toContainText('Keyword overlap:');
  expect(await page.evaluate(() => Reflect.get(window, 'workerStarts'))).toBe(0);
  await page.getByLabel('Search method').selectOption('semantic');
  expect(await page.evaluate(() => Reflect.get(window, 'workerStarts'))).toBe(0);
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status').getByRole('article')).toHaveCount(3);
  await expect(page.getByRole('status')).toContainText('Cosine similarity:');
  expect(await page.evaluate(() => Reflect.get(window, 'workerStarts'))).toBe(1);
});

test('a failed model download reports an error and keyword search remains usable', async ({page}) => {
  await page.goto('/#knowledge');
  await page.getByLabel('Search method').selectOption('semantic');
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status')).toContainText('Model unavailable', {timeout: 30000});
  await page.getByLabel('Search method').selectOption('lexical');
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status')).toContainText('Keyword overlap:');
});

test('tokenizer metadata is requested at the pinned revision', async ({page, context}) => {
  const requests: Array<{url: string; range: string | undefined}> = [];
  await context.route(url => url.origin === 'https://huggingface.co', async route => {
    const request = route.request();
    requests.push({url: request.url(), range: request.headers().range});
    await route.abort();
  });
  await page.goto('/#knowledge');
  await page.getByLabel('Search method').selectOption('semantic');
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status')).toContainText('Model unavailable', {timeout: 30000});
  await expect.poll(() => requests.some(request => request.url.endsWith('/tokenizer_config.json'))).toBe(true);
  expect(requests.filter(request => request.url.endsWith('/tokenizer_config.json'))).toEqual([
    {url: `https://huggingface.co/${MODEL}/resolve/${REVISION}/tokenizer_config.json`, range: 'bytes=0-0'},
  ]);
  expect(requests.every(request => !request.url.includes('/resolve/main/'))).toBe(true);
});

test('a crashed embedding worker is restarted on retry', async ({page}) => {
  await page.addInitScript(() => {
    let starts = 0;
    Object.defineProperty(window, 'Worker', {value: class {
      onmessage?: (event: {data: unknown}) => void;
      onerror?: () => void;
      private readonly first = ++starts === 1;
      terminate() {}
      postMessage(request: {id: number; policies: Array<Record<string, unknown>>}) {
        if (this.first) this.onerror?.();
        else this.onmessage?.({data: {id: request.id, matches: request.policies.slice(0, 3).map(policy => ({...policy, score: 1}))}});
      }
    }});
  });
  await page.goto('/#knowledge');
  await page.getByLabel('Search method').selectOption('semantic');
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status')).toContainText('Model unavailable');
  await button(page, 'Search policies').click();
  await expect(page.getByRole('status').getByRole('article')).toHaveCount(3);
});

test('conditional playbooks, prerequisite blocking, stakeholder inbox, bottlenecks and evidence packet export work end to end', async ({page}) => {
  await page.goto('/');
  await button(page, 'New case').click();
  await page.getByLabel('Case type').selectOption('Onboarding');
  await page.getByLabel('Synthetic employee').selectOption('E02');
  await page.getByLabel('Work mode').selectOption('Remote');
  await page.getByLabel('Effective date').fill('2026-12-20');
  await expect(page.getByRole('dialog')).toContainText('Playbook preview: 7 required, 3 optional task(s).');
  await button(page, 'Create case').click();
  await expect(page.locator('#status')).toHaveText('Case W03 created.');
  await expect(panel(page)).toContainText('Remote');
  await expect(task(page, 'Confirm home-office kit delivery')).toBeVisible();
  await expect(task(page, 'Record fixed-term review date')).toBeVisible();
  await expect(task(page, 'Provision account')).toContainText('Waiting on: Confirm start date');

  await submit(page, 'IT', 'Provision account', 'DEMO-IT-301');
  await expect(button(page, 'Review evidence for Provision account')).toBeDisabled();

  await submit(page, 'HR', 'Confirm start date', 'DEMO-HR-301');
  await verify(page, 'Confirm start date');
  await expect(button(page, 'Review evidence for Provision account')).toBeEnabled();
  await verify(page, 'Provision account');

  await button(page, 'Task owner').click();
  await page.getByLabel('Team', {exact: true}).selectOption('Operations');
  const inbox = page.getByRole('region', {name: 'Assigned tasks across cases (Operations)'});
  await expect(inbox).toBeVisible();
  await expect(inbox).toContainText('W03');
  await expect(inbox).toContainText('Confirm home-office kit delivery');
  await checkAccessibility(page);

  await button(page, 'HR reviewer').click();
  const downloadPromise = page.waitForEvent('download');
  await button(page, 'Download JSON packet').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('W03-evidence-packet.json');

  await page.getByRole('link', {name: 'Workforce', exact: true}).click();
  await expect(page.getByRole('heading', {name: 'Handoff bottlenecks by team'})).toBeVisible();
  await checkAccessibility(page);
});

test('Auditor role is read-only across viewports and Offboarding includes Security and Finance tasks', async ({page}) => {
  await page.goto('/');
  await button(page, 'New case').click();
  await page.getByLabel('Case type').selectOption('Offboarding');
  await page.getByLabel('Synthetic employee').selectOption('E01');
  await page.getByLabel('Effective date').fill('2026-12-22');
  await button(page, 'Create case').click();
  await expect(task(page, 'Verify VPN, MFA and endpoint token revocation')).toBeVisible();
  await expect(task(page, 'Confirm corporate card and expense clearance')).toBeVisible();

  await button(page, 'Auditor').click();
  await expect(page.getByText('Read-only audit view · Synthetic evidence')).toBeVisible();
  await expect(button(page, 'New case')).toHaveCount(0);
  await expect(button(page, 'Reset synthetic workspace')).toHaveCount(0);
  await expect(page.getByRole('button', {name: /Review evidence|Submit evidence|Return to owner|Reopen/})).toHaveCount(0);
  await expect(button(page, 'Download JSON packet')).toBeVisible();
  await checkAccessibility(page);

  await page.setViewportSize({width: 390, height: 844});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('Load dispute scenario preloads preserved reopen history, escalations and operational summary', async ({page}) => {
  await page.goto('/');
  await button(page, 'Load dispute scenario').click();
  await expect(page.locator('#status')).toHaveText('Loaded illustrative dispute and escalation scenario (W03).');
  await expect(panel(page)).toContainText('Preserved disputes: 2');
  await expect(task(page, 'Confirm asset return')).toContainText('Returned');
  await page.getByText('Case activity', {exact: true}).click();
  await expect(panel(page).locator('.case-history')).toContainText('Superseded: DEMO-IT-401');
  await expect(panel(page).locator('.case-history')).toContainText('Disputed by: Security');

  const downloadPromise = page.waitForEvent('download');
  await button(page, 'Download JSON packet').click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();

  await page.getByRole('link', {name: 'Workforce', exact: true}).click();
  await expect(page.getByRole('heading', {name: 'Escalations and reminders'})).toBeVisible();
  await expect(page.getByRole('cell', {name: 'Overdue past escalation threshold'}).first()).toBeVisible();
  await checkAccessibility(page);

  await page.getByRole('link', {name: 'Lifecycle', exact: true}).click();
  await page.setViewportSize({width: 390, height: 844});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
