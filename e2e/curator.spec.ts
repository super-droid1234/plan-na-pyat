import { expect, test } from '@playwright/test';
import { open, watchConsole } from './helpers';

test('куратор: форма, лист A4 с QR и памятка', async ({ page }) => {
  const errors = watchConsole(page);
  await open(page, '#/kurator');
  await expect(page.getByRole('heading', { name: 'Что спросить у мамы' })).toBeVisible();
  await page.getByText('Жду малыша').click();
  await page.getByRole('radio', { name: '9-й месяц беременности' }).check({ force: true });
  await page.getByLabel('Регион').selectOption('NVS');
  await page.getByRole('button', { name: 'Подготовить лист A4' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Список покупок на сертификат 5 000 ₽');
  await expect(page.getByText('9-й месяц беременности', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('img', { name: 'QR-код: список в телефоне' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Памятка на месяц' })).toBeVisible();
  await expect(page.getByText('Ожидаются роды: в плане появятся подгузники для новорождённых.')).toBeVisible();
  await expect(page.getByText('отёк лица, рук или ног;')).toBeVisible();

  // при печати меню и кнопки скрыты
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header.top')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Распечатать' })).toBeHidden();
  expect(errors).toEqual([]);
});
