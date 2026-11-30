import { expect, test } from '@playwright/test';
import { open } from './helpers';

test('тур за 2 минуты проходит все шесть шагов', async ({ page }) => {
  await open(page, '#/tur');
  await page.getByRole('link', { name: 'Начать тур' }).click();
  for (let step = 1; step <= 6; step++) {
    const bar = page.getByRole('region', { name: 'Тур по сайту' });
    await expect(bar).toContainText('Шаг ' + step + ' из 6');
    await expect(page.locator('h1')).toBeVisible();
    await bar.getByRole('link', { name: step < 6 ? 'Дальше' : 'Готово' }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Для фонда и жюри');
});

test('подпись-источник ведёт на строку в «Источниках»', async ({ page }) => {
  await open(page, '#/');
  await page.locator('.fact').first().getByRole('link', { name: 'NHS' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Источники и методика');
  await expect(page.locator('#src-nhs-nappies')).toBeFocused();
});
