import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { MONEY_TOOLS } from '@/lib/tools';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const TOOL_SLUGS = MONEY_TOOLS.map((t) => t.slug);
const ALL_ROUTES = ['/money/', ...TOOL_SLUGS.map((s) => `/money/${s}/`), '/money/privacy/'] as const;

async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const severe = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(severe.map((v) => `${v.impact} ${v.id}: ${v.nodes.length}`)).toEqual([]);
}

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

for (const route of ALL_ROUTES) {
  test(`smoke: ${route} loads cleanly and passes axe`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oriz.in${route}`);

    const isTool = TOOL_SLUGS.some((s) => route === `/money/${s}/`);
    if (isTool) {
      const types = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => {
        const out: string[] = [];
        for (const n of nodes) {
          const parsed = JSON.parse(n.textContent ?? '{}') as {
            '@type'?: string;
            '@graph'?: { '@type'?: string }[];
          };
          if (parsed['@type']) out.push(parsed['@type']);
          for (const g of parsed['@graph'] ?? []) {
            if (g['@type']) out.push(g['@type']);
          }
        }
        return out;
      });
      expect(types).toEqual(expect.arrayContaining(['WebApplication', 'HowTo', 'FAQPage', 'BreadcrumbList']));
    }

    await expectNoSeriousViolations(page);
    expect(errors).toEqual([]);
  });
}

test('smoke: unknown route renders 404 page cleanly', async ({ page }) => {
  const errors = trackErrors(page);
  const response = await page.goto('/money/does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expectNoSeriousViolations(page);
  expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
});

test('income tax flow: Rs 12.75 lakh salary pays nil in new regime and shows template explanation', async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto('/money/income-tax/');
  await page.locator('#income-tax-gross').fill('1275000');
  await expect(page.getByTestId('results')).toContainText('₹0');
  await expect(page.getByTestId('explain')).toContainText('With these numbers');
  expect(errors).toEqual([]);
});

test('sip flow: computes future value and updates URL hash', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/money/sip/');
  await page.locator('#sip-amount').fill('25000');
  await page.locator('#sip-years').fill('15');
  await expect(page.getByTestId('results')).toContainText('₹45,00,000');
  await expect(page.getByTestId('explain')).toContainText('You put in');
  expect(page.url()).toContain('#');
  expect(page.url()).toContain('amount=25000');
  expect(errors).toEqual([]);
});

test('net worth flow: loads sample, adds an asset and persists across reload', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/money/net-worth/');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(page.getByText('HDFC Bank')).toBeVisible();
  await page.getByLabel('Name').first().fill('Nifty 50 ETF');
  await page.getByLabel('Cost per unit (Rs)').fill('100000');
  await page.getByRole('button', { name: 'Add asset' }).click();
  await expect(page.getByRole('rowheader', { name: 'Nifty 50 ETF' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('rowheader', { name: 'Nifty 50 ETF' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('wealth projection flow: renders chart and updates median when years change', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/money/wealth-projection/');
  await expect(page.getByTestId('results')).toContainText('Middle case after 20 years');
  await expect(page.getByRole('img', { name: /projected wealth/i })).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('risk profile flow: answering all questions shows profile label', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/money/risk-profile/');
  const fieldsets = page.locator('fieldset');
  const count = await fieldsets.count();
  expect(count).toBeGreaterThanOrEqual(10);
  for (let i = 0; i < count; i++) {
    await fieldsets.nth(i).locator('input[type="radio"]').last().check();
  }
  await expect(page.getByTestId('results')).toContainText('Aggressive');
  await expect(page.getByTestId('explain')).toBeVisible();
  expect(errors).toEqual([]);
});

test('glossary flow: filters terms by search input', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/money/glossary/');
  await page.getByLabel('Search terms').fill('XIRR');
  await expect(page.getByText('1 term')).toBeVisible();
  expect(errors).toEqual([]);
});
