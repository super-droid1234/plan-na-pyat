import { expect, test } from '@playwright/test';

const ROUTES = ['#/', '#/mama', '#/plan?r=CHE&s=b6&f=b&v=j', '#/plan?r=PSK&s=p7&f=b&v=h', '#/kurator',
  '#/kurator/list?r=NVS&s=p9&f=b&v=j', '#/fond', '#/istochniki', '#/o-proekte', '#/tur'];

for (const width of [320, 1920]) {
  test('нет горизонтальной прокрутки на ширине ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const r of ROUTES) {
      await page.goto('./' + r);
      await expect(page.locator('h1')).toBeVisible();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, r).toBeLessThanOrEqual(0);
    }
  });
}
