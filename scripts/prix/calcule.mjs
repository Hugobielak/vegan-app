// Recalcule le prix par personne et l'étiquette « Petit budget » des recettes du catalogue, d'après aliments.ts.
// node --experimental-strip-types scripts/prix/calcule.mjs           écrit src/data/catalogue.ts
// node --experimental-strip-types scripts/prix/calcule.mjs --verifie  échoue si un prix n'est plus à jour
import { readFileSync, writeFileSync } from 'node:fs';
import { parseIngredient } from '../../src/lib/quantities.ts';
import { costOf, pricePerServing, priceEntry } from './aliments.ts';

/** Au plus ce prix par personne : la recette porte l'étiquette « Petit budget ». */
const BUDGET = 1.5;
const file = new URL('../../src/data/catalogue.ts', import.meta.url);
const before = readFileSync(file, 'utf8');
const field = (block, re) => { const m = block.match(re); if (!m) throw new Error(`Champ introuvable (${re}) dans : ${block.slice(0, 80)}`); return m[1]; };
const missing = new Set();
let total = 0, estimated = 0, count = 0, sum = 0, cheap = 0;

const after = before.split(/(?=^    id: ')/m).map((block, i) => {
  if (i === 0) return block;
  const list = [...field(block, /ingredients: \[([\s\S]*?)\],/).matchAll(/'([^']*)'/g)].map((m) => parseIngredient(m[1]));
  for (const item of list) {
    const cost = costOf(item);
    if (cost === null) missing.add(item.name);
    total += cost ?? 0;
    if (priceEntry(item.name)?.est) estimated += cost ?? 0;
  }
  const price = pricePerServing(list, Number(field(block, /servings: (\d+)/)));
  const tags = [...field(block, /tags: \[([^\]]*)\]/).matchAll(/'([^']*)'/g)].map((m) => m[1]).filter((t) => t !== 'budget');
  if (price <= BUDGET) { tags.push('budget'); cheap++; }
  count++; sum += price;
  return block.replace(/price: [\d.]+/, `price: ${price}`).replace(/tags: \[[^\]]*\]/, `tags: [${tags.map((t) => `'${t}'`).join(', ')}]`);
}).join('');

if (missing.size) { console.error('Aliments sans prix :', [...missing].join(', ')); process.exit(1); }
console.log(`${count} recettes, ${(sum / count).toFixed(2)} € par personne en moyenne, ${cheap} « Petit budget », ${Math.round((estimated / total) * 100)} % du coût vient d'aliments estimés.`);
if (process.argv.includes('--verifie')) { if (after !== before) { console.error('Des prix ne sont plus à jour : relancer sans --verifie.'); process.exit(1); } } else writeFileSync(file, after);
