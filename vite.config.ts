/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Офлайн: service worker со всеми файлами сборки (после записи на диск) и предзагрузка кириллического шрифта */
function offline(): Plugin {
  return {
    name: 'plan-offline',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const font = Object.keys(ctx.bundle ?? {}).find((f) => /geologica-cyrillic.*\.woff2$/.test(f));
        return font ? html.replace('</head>', '  <link rel="preload" href="./' + font + '" as="font" type="font/woff2" crossorigin />\n  </head>') : html;
      },
    },
    writeBundle(options) {
      const dir = options.dir!;
      const skip = new Set(['sw.js', 'robots.txt', 'og.png', 'index.html', '404.html']);
      const files = walk(dir).map((p) => relative(dir, p).split('\\').join('/')).filter((f) => !skip.has(f) && !f.endsWith('.map')).sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(dir, f)));
      hash.update(readFileSync(join(dir, 'index.html')));
      const version = hash.digest('hex').slice(0, 12);
      const list = ['./', ...files.map((f) => './' + f)];
      const sw = [
        '// Офлайн-режим «План на пять»: всё приложение кладётся в кэш при первом открытии.',
        "const CACHE = 'pnp-" + version + "';",
        'const FILES = ' + JSON.stringify(list) + ';',
        "self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });",
        "self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pnp-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });",
        "self.addEventListener('fetch', (e) => {",
        "  const req = e.request;",
        "  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;",
        "  if (req.mode === 'navigate') {",
        "    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); return r; }).catch(() => caches.match('./')));",
        "    return;",
        "  }",
        "  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; })));",
        "});",
        '',
      ].join('\n');
      writeFileSync(join(dir, 'sw.js'), sw);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [preact(), offline()],
  build: { target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 0 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
