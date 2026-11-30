// Ролик 40–60 с: запись экрана по сценарию с титрами. Нужен запущенный «npm run preview» и ffmpeg.
// Запуск: node scripts/video.mjs .submission/rolik.mp4
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2] ?? 'rolik.mp4';
const base = process.env.BASE ?? 'http://localhost:4173/';
const dir = mkdtempSync(join(tmpdir(), 'pnp-video-'));
const size = { width: 1280, height: 720 };

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: size, recordVideo: { dir, size }, locale: 'ru-RU' });
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

async function caption(text) {
  await page.evaluate((t) => {
    let el = document.getElementById('vcap');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vcap';
      el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:1040px;z-index:99;' +
        'background:#1e1b2e;color:#fff;font:600 26px/1.3 Geologica,sans-serif;padding:14px 22px;border-radius:14px;' +
        'box-shadow:0 12px 30px -10px rgba(0,0,0,.5);text-align:center;transition:opacity .25s';
      document.body.appendChild(el);
    }
    el.style.opacity = '0';
    setTimeout(() => { el.textContent = t; el.style.opacity = '1'; }, 200);
  }, text);
  await wait(350);
}

async function tap(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.evaluate(({ x, y }) => {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;width:44px;height:44px;border-radius:50%;border:4px solid #4b2a8a;background:rgba(75,42,138,.18);' +
        'z-index:98;pointer-events:none;transform:translate(-50%,-50%) scale(.6);transition:transform .35s,opacity .35s;left:' + x + 'px;top:' + y + 'px';
      document.body.appendChild(d);
      requestAnimationFrame(() => { d.style.transform = 'translate(-50%,-50%) scale(1.2)'; });
      setTimeout(() => { d.style.opacity = '0'; }, 450);
      setTimeout(() => d.remove(), 900);
    }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await wait(350);
  }
  await locator.click({ force: true });
}

async function scrollTo(y, ms = 900) {
  await page.evaluate(({ y }) => window.scrollTo({ top: y, behavior: 'smooth' }), { y });
  await wait(ms);
}

await page.goto(base + '#/');
await page.addStyleTag({ content: 'html{scroll-behavior:auto}' });
await wait(600);
await caption('«План на пять»: что купить на сертификат 5 000 ₽ маме и малышу');
await wait(2200);
await caption('Выбираем возраст малыша: план справа пересчитывается сразу');
for (const m of ['3 мес.', '9 мес.', '6 мес.']) { await tap(page.getByRole('radio', { name: m })); await wait(1300); }
await caption('План на месяц по ценам Росстата: что помещается в 5 000 ₽ и сколько не хватает');
await tap(page.getByRole('button', { name: 'Открыть мой план' }));
await wait(3400);
await scrollTo(380, 1600);
await caption('Список с галочками для магазина, «уже есть дома», печать и ссылка');
await tap(page.locator('.sheet input[type=checkbox]').first());
await wait(1600);
await scrollTo(0, 800);
await caption('Совет: прикорм из обычных продуктов дешевле баночек');
await tap(page.getByRole('button', { name: 'Посчитать с домашним прикормом' }));
await wait(2600);
const cal = await page.locator('#cal-h').boundingBox();
await scrollTo((cal?.y ?? 1400) + (await page.evaluate(() => window.scrollY)) - 120, 1200);
await caption('Календарь на полгода: нужды меняются каждый месяц');
await wait(2800);
await caption('Куратор печатает лист A4: крупный шрифт, QR-код со списком для мамы');
await page.goto(base + '#/kurator/list?r=NVS&s=p9&f=b&v=j');
await caption('Куратор печатает лист A4: крупный шрифт, QR-код со списком для мамы');
await wait(2600);
await scrollTo(1150, 1800);
await caption('Памятка: что изменится в следующем месяце и когда к врачу, дословно ВОЗ и Минздрав');
await wait(2600);
await page.goto(base + '#/fond');
await page.waitForSelector('table');
await caption('Фонд: 5 000 ₽ закрывают 84 % корзины у беременных и 44 % у мам малышей');
await wait(3000);
await scrollTo(560, 1600);
await caption('По каждому из 13 регионов: сколько стоит корзина и какой номинал нужен');
await wait(2800);
const ch = await page.locator('.chart').first().boundingBox();
await scrollTo((ch?.y ?? 1500) + (await page.evaluate(() => window.scrollY)) - 160, 1400);
await caption('Номинал по нужде: беременным хватает, мамам малышей нужно больше');
await wait(3000);
await page.goto(base + '#/istochniki');
await caption('Каждая цифра со ссылкой на источник. Работает без интернета. Код открыт, MIT');
await wait(3200);

await context.close();
await browser.close();
const webm = join(dir, readdirSync(dir).find((f) => f.endsWith('.webm')));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.6', '-i', webm, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out]);
console.log('ролик:', out);
