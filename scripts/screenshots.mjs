// Снимки экранов для README и заявки. Нужен запущенный «npm run preview».
// Запуск: node scripts/screenshots.mjs [папка] [ширина картинки]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'docs/img';
const base = process.env.BASE ?? 'http://localhost:4173/';
mkdirSync(out, { recursive: true });

const SHOTS = [
  { name: 'glavnaya', hash: '#/', w: 1440, h: 900 },
  { name: 'plan-telefon', hash: '#/plan?r=CHE&s=b6&f=b&v=j', w: 390, h: 844, scale: 2 },
  { name: 'plan', hash: '#/plan?r=TUL&s=b9&f=m&v=h', w: 1440, h: 900 },
  { name: 'kurator-list', hash: '#/kurator/list?r=NVS&s=p9&f=b&v=j', w: 1100, h: 1400 },
  { name: 'fond', hash: '#/fond', w: 1440, h: 1500 },
];

const browser = await chromium.launch();
for (const s of SHOTS) {
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.scale ?? 1 });
  await page.goto(base + s.hash, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: out + '/' + s.name + '.png' });
  await page.close();
}
await browser.close();
console.log('готово:', SHOTS.map((s) => s.name).join(', '));
