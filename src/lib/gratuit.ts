import type { Recipe } from './recipes';

/** Les 30 recettes de la version gratuite : des soirs de semaine surtout, et de quoi manger sans gluten, sans soja ou sans fruits à coque. */
export const FREE_RECIPES = new Set([
  'curry-chou-fleur', 'tacos-pois-chiches', 'penne-lentilles', 'nouilles-tofu', 'riz-saute', 'curry-pois-chiches', 'spaghettis-tomate', 'falafels', 'risotto-champignons', 'dal-courge',
  'burger-pois-chiches', 'pizza-rossa', 'veloute-courge', 'veloute-tomate', 'pois-chiches-tomate', 'aloo-gobi', 'spaghettis-courgette', 'wok-chou-fleur', 'bowl-proteine', 'taboule',
  'salade-lentilles', 'pancakes', 'tartines-avocat', 'porridge-fruits', 'brownie', 'mousse-chocolat', 'cookies', 'banana-bread', 'crumble-pommes', 'houmous',
]);

/** Les recettes de la personne sont toujours à elle. `offered` : celles que Brocco lui a offertes. */
export const isFree = (r: Recipe, offered: string[]) => r.source === 'manuel' || FREE_RECIPES.has(r.id) || offered.includes(r.id);
