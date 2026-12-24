/**
 * Compose les captures des stores à partir des vrais écrans photographiés par ecrans.js.
 *
 *   node scripts/captures/stores.js <dossier des écrans> <sortie> [clair|couleurs] [ios|android]
 *
 * ios : 8 images 1320 × 2868 (iPhone 6,9 pouces). android : 8 images 1080 × 2160 et la bannière 1024 × 500.
 * Textes et mise en page : stores.html et banniere.html. Planche de contrôle : planche.jpg dans la sortie.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const [ecrans, out, style = 'clair', format = 'ios'] = process.argv.slice(2);
if (!ecrans || !out) throw new Error('Usage : node scripts/captures/stores.js <écrans> <sortie> [clair|couleurs] [ios|android]');
const repo = path.resolve(path.dirname(process.argv[1]), '../..');
const TYPES = { '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = url.startsWith('/ecrans/') ? path.join(path.resolve(ecrans), path.basename(url)) : path.join(repo, url);
  if (!fs.existsSync(file)) { console.error('absent', url); res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}/scripts/captures`;
  const url = `${base}/stores.html?style=${style}&format=${format}&ecrans=/ecrans`;
  const W = format === 'android' ? 1434 : 1320, H = 2868, scale = format === 'android' ? 1080 / 1434 : 1;
  const browser = await chromium.launch();
  const open = async (address, options) => {
    const page = await browser.newPage(options);
    await page.goto(address);
    await page.waitForFunction(() => /^(pret|erreur)/.test(document.title));
    if ((await page.title()) !== 'pret') throw new Error(await page.title());
    return page;
  };
  try {
    const page = await open(url, { viewport: { width: W, height: H }, deviceScaleFactor: scale });
    for (let i = 0; i < 8; i++) {
      await page.evaluate((x) => { document.getElementById('scene').style.marginLeft = `${-x}px`; }, i * W);
      await page.screenshot({ path: path.join(out, `${i + 1}.png`) });
    }
    if (format === 'android') {
      const banniere = await open(`${base}/banniere.html`, { viewport: { width: 1024, height: 500 } });
      await banniere.screenshot({ path: path.join(out, 'banniere.png') });
    }
    const planche = await browser.newPage({ viewport: { width: 2160, height: 640 }, deviceScaleFactor: 2 });
    const images = [...Array(8)].map((_, i) => `<img src="data:image/png;base64,${fs.readFileSync(path.join(out, `${i + 1}.png`)).toString('base64')}" style="width:${format === 'android' ? 262 : 240}px;border-radius:26px">`);
    await planche.setContent(`<body style="margin:0;padding:44px;background:#fff;display:flex;gap:16px;justify-content:center;zoom:${format === 'android' ? 0.94 : 1}">${images.join('')}`);
    await planche.screenshot({ path: path.join(out, 'planche.jpg'), quality: 92 });
  } finally {
    await browser.close();
    server.close();
  }
})();
