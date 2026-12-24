/**
 * Dans l'ordre : ecrans.js, puis decors.py pour chaque scène (finale : 2868 18 1 ios, puis 2160 18 1 android ; banniere : 1000 24 4), dans un dossier par format, puis ce script.
 * Assemble les captures des stores : décor 3D (decors.py), vrai écran de l'app (ecrans.js), titre (stores.html).
 *
 *   node scripts/captures/stores.js <écrans> <décors> <sortie> [ios|android] [caprasimo]
 *
 * ios : 6 images 1320 × 2868 (iPhone 6,9 pouces). android : 6 images 1080 × 2160 et la bannière 1024 × 500.
 * Planche de contrôle : planche.jpg dans la sortie.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const [ecrans, decors, out, format = 'ios', police = ''] = process.argv.slice(2);
if (!ecrans || !decors || !out) throw new Error('Usage : node scripts/captures/stores.js <écrans> <décors> <sortie> [ios|android]');
const SCENES = ['scan', 'melange', 'recettes', 'idees', 'cuisine', 'courses'];
const android = format === 'android';
const repo = path.resolve(path.dirname(process.argv[1]), '../..');
const TYPES = { '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const dossier = url.startsWith('/ecrans/') ? ecrans : url.startsWith('/decors/') ? decors : null;
  const file = dossier ? path.join(path.resolve(dossier), path.basename(url)) : path.join(repo, url);
  if (!fs.existsSync(file)) { console.error('absent', url); res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/scripts/captures/stores.html`;
  const browser = await chromium.launch();
  const photo = async (scene, file, viewport, deviceScaleFactor) => {
    const page = await browser.newPage({ viewport, deviceScaleFactor });
    await page.goto(`${base}?scene=${scene}&format=${format}&police=${police}`);
    await page.waitForFunction(() => /^(pret|erreur)/.test(document.title));
    if ((await page.title()) !== 'pret') throw new Error(`${scene} : ${await page.title()}`);
    await page.screenshot({ path: path.join(out, file) });
    await page.close();
  };
  try {
    const files = SCENES.map((s, i) => `${i + 1}-${s}.png`);
    for (const [i, s] of SCENES.entries()) await photo(s, files[i], { width: android ? 1434 : 1320, height: 2868 }, android ? 1080 / 1434 : 1);
    if (android) await photo('banniere', 'banniere.png', { width: 2048, height: 1000 }, 0.5);
    const planche = await browser.newPage({ viewport: { width: 1960, height: android ? 700 : 760 }, deviceScaleFactor: 2 });
    const images = files.map((f) => `<img src="data:image/png;base64,${fs.readFileSync(path.join(out, f)).toString('base64')}" style="width:296px;border-radius:34px">`);
    await planche.setContent(`<body style="margin:0;padding:52px 0;background:#fff;display:flex;gap:18px;justify-content:center;align-items:flex-start">${images.join('')}`);
    await planche.screenshot({ path: path.join(out, 'planche.jpg'), quality: 92 });
  } finally {
    await browser.close();
    server.close();
  }
})();
