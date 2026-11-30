/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';

/** Офлайн: service worker с полным списком файлов сборки и предзагрузка кириллического шрифта */
function offline(): Plugin {
  return {
    name: 'plan-offline',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const font = Object.keys(ctx.bundle ?? {}).find((f) => /geologica-cyrillic.*\.woff2$/.test(f));
        return font ? html.replace('</head>', '  <link rel="preload" href="./' + font + '" as="font" type="font/woff2" crossorigin />\n  </head>') : html;
      },
    },
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html');
      const pub = readdirSync(resolve(__dirname, 'public')).filter((f) => !['robots.txt', 'og.png'].includes(f));
      const files = ['./', ...built, ...pub].map((f) => (f === './' ? f : './' + f));
      const version = createHash('sha256').update(files.sort().join('|') + Date.now()).digest('hex').slice(0, 10);
      const sw = [
        "const CACHE = 'pnp-" + version + "';",
        'const FILES = ' + JSON.stringify(files) + ';',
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
      ].join('\n');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [preact(), offline()],
  build: { target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 0, reportCompressedSize: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
