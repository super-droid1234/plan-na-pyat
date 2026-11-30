import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, watchConsole } from './helpers';

const PAGES = ['#/', '#/mama', '#/plan?r=CHE&s=b9&f=m&v=j', '#/plan?r=PSK&s=p7&f=b&v=h', '#/kurator', '#/kurator/list?r=CHE&s=b2&f=f&v=j',
  '#/fond', '#/istochniki', '#/o-proekte', '#/tur', '#/nety-takoy'];

for (const hash of PAGES) {
  test('доступность WCAG 2.1 AA и чистая консоль: ' + hash, async ({ page }) => {
    const errors = watchConsole(page);
    await open(page, hash);
    await page.waitForTimeout(300);
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(res.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).join(', '))).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('с клавиатуры: ссылка «К содержанию» и видимый фокус', async ({ page }) => {
  await open(page, '#/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'К содержанию' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('крупный текст включается и запоминается', async ({ page }) => {
  await open(page, '#/');
  const before = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  await page.getByRole('button', { name: 'Крупный текст' }).click();
  await expect(page.getByRole('button', { name: 'Крупный текст' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/big/);
  const after = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  expect(after).toBeGreaterThan(before);
});
