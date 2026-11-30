import { expect, type Page } from '@playwright/test';

/** Собирает ошибки консоли и страницы: в конце теста их должно быть ноль */
export function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

export async function open(page: Page, hash: string): Promise<void> {
  await page.goto('./' + hash);
  await expect(page.locator('h1')).toBeVisible();
}
