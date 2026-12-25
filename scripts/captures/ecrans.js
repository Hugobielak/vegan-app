/**
 * Photographie les vrais écrans de l'app, à la taille demandée par l'App Store (iPhone 6,9 pouces, 1320 × 2868).
 *
 *   npx expo export -p web --output-dir /tmp/web
 *   node scripts/captures/ecrans.js /tmp/web dossier-de-sortie [accueil recette ...]
 *
 * Il faut Playwright (`NODE_PATH=$(npm root -g)` s'il est installé globalement).
 * Rien ne part sur internet : Supabase est coupé et le produit scanné est une fiche de démonstration sans marque.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const [web, out, ...only] = process.argv.slice(2);
if (!web || !out) throw new Error('Usage : node scripts/captures/ecrans.js <export web> <sortie> [écrans]');

const EAN = '3560000000014';
const PRODUCT = {
  code: EAN, product_name_fr: 'Boisson à l’avoine', quantity: '1 L', labels_tags: ['en:vegan'],
  ingredients_analysis_tags: ['en:vegan', 'en:vegetarian'], ingredients_lc: 'fr',
  ingredients_text_fr: 'Eau, avoine 10 %, huile de tournesol, sel marin',
  ingredients: ['Eau', 'Avoine', 'Huile de tournesol', 'Sel marin'].map((text) => ({ text, vegan: 'yes', vegetarian: 'yes' })),
};

/** Date et heure fixes : mêmes captures à toute heure, et accord avec la barre d'état dessinée par stores.html (19:41). */
const NOW = new Date('2027-05-13T19:41:00+02:00').getTime();
const day = (n) => { const d = new Date(NOW); d.setDate(d.getDate() - n); return new Intl.DateTimeFormat('fr-CA').format(d); };
const item = (name, quantity, aisle, checked = false) => ({ id: name, name, quantity, aisle, checked });
const STORAGE = {
  'habitudes.v1': { onboarded: true, days: [3, 2, 1, 0].map(day), lastQuiz: null, quizPlayed: 6, quizRight: 5, listsDone: 1, badges: { scan1: day(3), quiz1: day(3), liste1: day(1), serie3: day(0) }, reminder: null, reminderAsked: true },
  'carnet.v1': { mine: [], saved: ['curry-chou-fleur', 'tacos-pois-chiches'], cooked: [] },
  'semaine.v1': Object.fromEntries(['penne-lentilles', 'curry-chou-fleur', 'nouilles-tofu', 'chili-patate-douce', 'spaghettis-tomate', 'dal-courge', 'salade-grenade-avocat'].map((id, i) => [day(-i), id])),
  'courses.v1': [
    item('Citrons', '2', 'Fruits et légumes', true), item('Épinards', '200 g', 'Fruits et légumes'), item('Tomates', '4', 'Fruits et légumes', true),
    item('Tofu', '200 g', 'Frais végétal'), item('Lait de coco', '400 ml', 'Épicerie'), item('Riz', '300 g', 'Épicerie'),
  ],
};

/** Nom, adresse, et attente avant la photo (fin des animations), textes à toucher l'un après l'autre. */
const SCREENS = [
  ['accueil', '/', 3500], ['verdict', `/produit/${EAN}`, 3500], ['idees', '/idees', 2500], ['melange', '/melange', 3000, ['Tomate', 'Carotte', 'Oignon', 'Ail']],
  ['carnet', '/carnet', 2500], ['recette', '/recette/curry-chou-fleur', 2500], ['cuisine', '/recette/curry-chou-fleur', 2500, ['Cuisiner']], ['courses', '/courses', 2500],
  ['semaine', '/semaine', 3500],
];

const INSETS = { top: 62, right: 0, bottom: 34, left: 0 };
let patched = false;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.json': 'application/json' };
const root = path.resolve(web);
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  // Expo Router met les marges de l'encoche à zéro sur le web : on remet celles de l'iPhone.
  if (file.endsWith('.js')) {
    const code = fs.readFileSync(file, 'utf8').replace('Object.freeze({top:0,right:0,bottom:0,left:0})', () => { patched = true; return JSON.stringify(INSETS); });
    res.writeHead(200, { 'content-type': TYPES['.js'] });
    return res.end(code);
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function shoot(browser, base, [name, url, wait, presses = []]) {
  const context = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  await context.route((u) => u.origin !== base, (route) =>
    route.request().url().includes(`/product/${EAN}`)
      ? route.fulfill({ json: { status: 1, code: EAN, product: PRODUCT }, headers: { 'access-control-allow-origin': '*' } })
      : route.abort());
  await context.addInitScript((data) => { for (const [k, v] of Object.entries(data)) localStorage.setItem(k, JSON.stringify(v)); }, STORAGE);
  await context.addInitScript((now) => {
    const Real = Date, shift = now - Real.now();
    window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
  }, NOW);
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error(name, e.message));
  await page.goto(base + url);
  await page.waitForTimeout(wait);
  for (const text of presses) {
    await page.getByText(text, { exact: true }).last().click();
    await page.waitForTimeout(1200);
  }
  if (presses.length) await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  await context.close();
  console.log(name);
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    for (const s of SCREENS) if (!only.length || only.includes(s[0])) await shoot(browser, base, s);
    if (!patched) throw new Error('Marges de l’encoche introuvables dans l’export : les captures sont fausses.');
  } finally {
    await browser.close();
    server.close();
  }
})();
