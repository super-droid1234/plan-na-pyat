import { expect, test } from '@playwright/test';
import { open, watchConsole } from './helpers';

test('мама: три вопроса, план месяца, галочки, «уже есть дома», календарь', async ({ page }) => {
  const errors = watchConsole(page);
  await open(page, '#/mama');
  await page.getByText('Малыш родился').click();
  await page.getByRole('radio', { name: '6 мес.' }).check({ force: true });
  await page.getByText('Грудью', { exact: true }).click();
  await page.getByLabel('Регион').selectOption('TUL');
  await page.getByRole('button', { name: 'Показать план' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('План на этот месяц');
  await expect(page.getByText('малышу 6 месяцев, Тульская область')).toBeVisible();
  const sheet = page.locator('.sheet');
  await expect(sheet.getByText('На сертификат 5 000 ₽')).toBeVisible();
  await expect(sheet.locator('.item', { hasText: 'Подгузники' }).first()).toBeVisible();

  // галочка сохраняется после перезагрузки
  const box = sheet.getByRole('checkbox').first();
  await box.check();
  await page.reload();
  await expect(page.locator('.sheet').getByRole('checkbox').first()).toBeChecked();

  // «уже есть дома» убирает подгузники и уменьшает сумму
  const needBefore = await page.locator('.verdict .big').innerText();
  await page.getByRole('button', { name: 'Что-то уже есть дома?' }).click();
  await page.getByRole('button', { name: 'Уже есть дома: убрать «Подгузники» из плана' }).click();
  await expect(page.getByRole('button', { name: 'Вернуть «Подгузники» в план' })).toBeVisible();
  await expect(page.locator('.verdict .big')).not.toHaveText(needBefore);

  // совет про домашний прикорм переключает расчёт
  await page.getByRole('button', { name: 'Посчитать с домашним прикормом' }).click();
  await expect(page.locator('.sheet').getByText('Замороженные овощи для пюре').first()).toBeVisible();

  // второй месяц календаря
  await page.getByRole('link', { name: /Месяц 2/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('План на месяц 2 из 6');
  await expect(page.getByText('малышу 7 месяцев, Тульская область')).toBeVisible();

  // напоминания: файл календаря на 6 месяцев
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Напоминания в календарь' }).click(),
  ]);
  const ics = await (await download.createReadStream()).toArray();
  const text = Buffer.concat(ics).toString('utf8');
  expect(text).toContain('BEGIN:VCALENDAR');
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(6);
  expect(errors).toEqual([]);
});

test('мама: беременность, соль в первом месяце, памятка «когда к врачу»', async ({ page }) => {
  const errors = watchConsole(page);
  await open(page, '#/plan?r=MOS&s=p6&f=b&v=j');
  await expect(page.getByText('6-й месяц беременности, Московская область')).toBeVisible();
  await expect(page.getByText(/Всё помещается/)).toBeVisible();
  await expect(page.locator('.sheet').getByText('Соль йодированная')).toBeVisible();
  await page.getByText('Когда срочно к врачу').click();
  await expect(page.getByText('рвота больше 5 раз в сутки;')).toBeVisible();
  await expect(page.getByText('Скорая помощь: 103.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('битая ссылка на план ведёт к вопросам', async ({ page }) => {
  await open(page, '#/plan?r=XXX');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('План не найден');
  await page.getByRole('link', { name: 'Ответить на три вопроса' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ваш план на месяц');
});
