/**
 * Captures des stores, version claire : clair.html, découpée en sept images.
 *
 *   node scripts/captures/clair.js etiquette <etiquette.png>          puis cuisine.py, qui rend le décor
 *   node scripts/captures/clair.js <écrans> <cuisine> <sortie> [ios|android]
 *
 * Sept images. ios : 1320 × 2868. android : 1080 × 2160. Planche de contrôle : planche.jpg.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const [ecrans, decor, out, format = 'ios'] = process.argv.slice(2);
const etiquette = ecrans === 'etiquette';
if (!decor || (!etiquette && !out)) throw new Error('Usage : node scripts/captures/clair.js <écrans> <cuisine> <sortie> [ios|android]');
const NOMS = ['accueil', 'scan', 'aliments', 'recettes', 'menu', 'courses', 'cuisine'];
const android = format === 'android', L = android ? 1434 : 1320;
const repo = path.resolve(path.dirname(process.argv[1]), '../..');
const TYPES = { '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = url.startsWith('/cuisine/') ? path.join(path.resolve(decor), path.basename(url)) : url.startsWith('/ecrans/') ? path.join(path.resolve(ecrans), path.basename(url)) : path.join(repo, url);
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/scripts/captures`;
  const browser = await chromium.launch();
  try {
    if (etiquette) {
      const page = await browser.newPage({ viewport: { width: 1290, height: 1960 } });
      await page.goto(`${base}/etiquette.html`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: decor });
      return;
    }
    fs.mkdirSync(out, { recursive: true });
    const page = await browser.newPage({ viewport: { width: L * NOMS.length, height: 2868 }, deviceScaleFactor: android ? 1080 / 1434 : 1 });
    await page.goto(`${base}/clair.html?format=${format}`);
    await page.waitForFunction(() => /^(pret|erreur)/.test(document.title));
    if ((await page.title()) !== 'pret') throw new Error(await page.title());
    const files = NOMS.map((n, i) => path.join(out, `${i + 1}-${n}.png`));
    // Un premier passage à blanc : sinon Chromium photographie la première image avant d'avoir fini de peindre le grand décor.
    await page.screenshot();
    for (const [i, f] of files.entries()) await page.screenshot({ path: f, clip: { x: i * L, y: 0, width: L, height: 2868 } });
    const planche = await browser.newPage({ viewport: { width: 1960, height: android ? 600 : 640 }, deviceScaleFactor: 2 });
    await planche.setContent(`<body style="margin:0;padding:48px 0;background:#fff;display:flex;gap:22px;justify-content:center;align-items:flex-start">${files.map((f) => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="width:250px;border-radius:26px">`).join('')}`);
    await planche.screenshot({ path: path.join(out, 'planche.jpg'), quality: 92 });
  } finally {
    await browser.close();
    server.close();
  }
})();
