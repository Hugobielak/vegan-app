/**
 * Bannières des stores : pose le titre sur les décors de banniere.py et sort des PNG sans transparence.
 *
 *   node scripts/captures/banniere.js <décors> <sortie> [entete recherche play]
 *
 * App Store : en-tête 3840 × 1646 et résultats de recherche 3840 × 2560. Google Play : 1024 × 500.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const [decor, out, ...choix] = process.argv.slice(2);
if (!out) throw new Error('Usage : node scripts/captures/banniere.js <décors> <sortie> [scènes]');
const SCENES = {
  entete: ['app-store-en-tete-3840x1646', 3840, 1646, 1],
  recherche: ['app-store-recherche-3840x2560', 3840, 2560, 1],
  play: ['google-play-1024x500', 2048, 1000, 0.5],
};
const repo = path.resolve(path.dirname(process.argv[1]), '../..');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = url.startsWith('/decor/') ? path.join(path.resolve(decor), path.basename(url)) : path.join(repo, url);
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch();
  try {
    fs.mkdirSync(out, { recursive: true });
    for (const scene of choix.length ? choix : Object.keys(SCENES)) {
      const [nom, width, height, deviceScaleFactor] = SCENES[scene];
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
      await page.goto(`http://127.0.0.1:${server.address().port}/scripts/captures/banniere.html?scene=${scene}`);
      await page.waitForFunction(() => /^(pret|erreur)/.test(document.title));
      if ((await page.title()) !== 'pret') throw new Error(await page.title());
      // Premier passage à blanc : sinon une très grande image peut être photographiée avant d'être peinte.
      await page.screenshot();
      await page.screenshot({ path: path.join(out, `${nom}.png`) });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
})();
