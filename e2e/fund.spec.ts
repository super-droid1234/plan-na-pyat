import { expect, test } from '@playwright/test';
import { open, watchConsole } from './helpers';

test('фонд: таблица регионов, номинал, сценарии, CSV', async ({ page }) => {
  const errors = watchConsole(page);
  await open(page, '#/fond');
  const table = page.locator('table').first();
  await expect(table.locator('tbody tr')).toHaveCount(14);
  await expect(table.getByText('Россия в среднем')).toBeVisible();

  const firstCover = await table.locator('tbody tr').first().locator('td').nth(4).innerText();
  await page.getByLabel('Номинал сейчас, ₽ в месяц').fill('10000');
  await page.getByLabel('Номинал сейчас, ₽ в месяц').press('Tab');
  await expect(table.locator('tbody tr').first().locator('td').nth(4)).not.toHaveText(firstCover);

  await page.getByLabel('Вошла в программу').selectOption('b6');
  await expect(page.getByRole('img', { name: /Корзина по месяцам/ })).toContainText('6 мес.');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Скачать таблицу CSV' }).click(),
  ]);
  const csv = Buffer.concat(await (await download.createReadStream()).toArray()).toString('utf8');
  const rows = csv.trim().split(/\r?\n/);
  expect(rows).toHaveLength(15);
  expect(rows[0]).toContain('Регион');
  expect(errors).toEqual([]);
});
