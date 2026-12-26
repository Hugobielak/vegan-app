# Prix des recettes

Le prix affiché est ce que coûtent, par personne, les quantités utilisées dans la recette, aux prix moyens des supermarchés français en 2026. Ce n'est pas le ticket de caisse : une bouteille d'huile entamée ne compte que pour les cuillères versées.

- Prix et poids de chaque aliment : `scripts/prix/aliments.ts` (produit courant, ni bio ni en promotion). Un aliment marqué `est` n'a pas été trouvé dans un relevé : son prix est estimé d'après un produit proche. Ils pèsent 8 % du coût total des 155 recettes. Le poids d'une pièce, d'une cuillère ou d'une poignée est un poids usuel, estimé lui aussi.
- Calcul : `node --experimental-strip-types scripts/prix/calcule.mjs` écrit le prix de chaque recette dans `src/data/catalogue.ts`, arrondi à 10 centimes, et l'étiquette « Petit budget » (1,50 € par personne au plus). Il s'arrête si un aliment n'a pas de prix. `--verifie` contrôle sans écrire.
- Les prix sont livrés avec l'app et ne se mettent pas à jour tout seuls. À relever de nouveau une à deux fois par an.

## Sources (relevés lus en décembre 2026)

- Fruits et légumes : [observatoire Familles Rurales, juin 2026](https://www.famillesrurales.org/sites/multisite.famillesrurales.org._www/files/ckeditor/actualites/fichiers/observatoire-fruits-legumes-2026-07.pdf) (118 relevés) ; FranceAgriMer RNM en grandes surfaces, semaines [39](https://aronews.fr/aie-le-raisin-blanc-prend-40-en-rayon-cette-semaine) et [40](https://aronews.fr/prix-des-fruits-et-legumes-semaine-40-ce-qui-monte-ce-qui-baisse).
- Moyennes INSEE et marques de distributeur : [Le Frugalisme, 2026](https://www.lefrugalisme.com/liste-de-courses-type-semaine/).
- Épicerie : [ekip, janvier 2026](https://blog.ekip.app/prix-des-aliments-en-2026-etat-des-lieux-dun-panier-qui-pese-lourd/) ; [iambeezy, mars 2026](https://blog.iambeezy.app/fr/aliments-moins-chers-au-kilo-supermarche-2026/) (Aldi, Lidl, Leclerc, Carrefour).
- Épicerie, frais végétal, fruits secs, herbes et condiments : rayons de carrefour.fr ([légumes](https://www.carrefour.fr/r/fruits-et-legumes/legumes), [légumes secs](https://www.carrefour.fr/r/epicerie-salee/pates-riz-feculents/ble-semoule-et-legumes-secs/legumes-secs), [tofu](https://www.carrefour.fr/r/vegetal-vegetarien/traiteur-vegetal/tofu)). Relus le 26 décembre 2026, produit par produit, pour 14 aliments jusque-là estimés (épinards, petits pois, artichauts, fenouil, chocolat noir, framboises, betteraves, pistaches…) ; avocat, kiwi, mangue et ananas confirmés à quelques centimes. Fruits rouges surgelés : aussi [Aukilo](https://aukilo.com/prix/surgeles/fruits-surgeles). Une seule enseigne : c'est un prix courant, pas une moyenne nationale.
