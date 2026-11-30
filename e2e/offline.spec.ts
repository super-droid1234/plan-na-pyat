import { expect, test } from '@playwright/test';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

/*
 * Настоящий офлайн: свой маленький сервер со сборкой, который мы выключаем посреди теста.
 * Эмуляция context.setOffline в Chromium ломает динамический import даже из кэша service worker,
 * поэтому проверяем так, как это происходит у мамы в магазине без связи.
 */
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
};

test('после первого открытия сайт работает без интернета', async ({ page }) => {
  const root = join(process.cwd(), 'dist');
  const server = http.createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    try {
      const body = await readFile(join(root, path.endsWith('/') ? path + 'index.html' : path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html; charset=utf-8' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as { port: number }).port;
  const base = 'http://localhost:' + port + '/';

  await page.goto(base + '#/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller != null);

  server.closeAllConnections();
  await new Promise((r) => server.close(r));

  await page.evaluate(() => { location.hash = '#/plan?r=VGG&s=b4&f=f&v=j'; });
  await expect(page.getByText('малышу 4 месяца, Волгоградская область')).toBeVisible();
  await page.evaluate(() => { location.hash = '#/fond'; });
  await expect(page.locator('table').first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Хватает ли 5 000 ₽: расчёт для фонда');
});
