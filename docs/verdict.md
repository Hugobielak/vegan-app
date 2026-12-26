# Verdict du scan

Code : `src/lib/verdict.ts` (règles), appelé par `src/lib/openFoodFacts.ts`. La justesse passe avant la simplicité.

| Cas | Réponse |
| --- | --- |
| Ingrédient animal reconnu, ou mot animal dans un ingrédient non reconnu | Végétarien ou Pas vegan |
| Rien d’animal, ou label vegan | 100 % vegan |
| Rien d’animal, mais des arômes sans origine | « Vegan », avec une petite précision sous le résultat |
| E471 et voisins, vitamine D, arôme au goût animal, E631… | À vérifier, avec l’ingrédient nommé |
| Lait, œuf ou poisson dans les allergènes mais pas dans la liste (hors traces) | À vérifier |
| Pas de liste | À vérifier, sauf familles à un seul ingrédient (sucre, eau, sel, riz…) |

## Pourquoi

- **Sucre** : les fournisseurs européens interrogés en 2023 par le Vegetarian Resource Group disent ne plus utiliser de charbon d’os. https://www.vrg.org/blog/2023/06/06/is-organic-sugar-in-england-and-throughout-europe-always-vegan/
- **Lécithines** : surtout soja, tournesol, colza ; celle d’œuf doit être signalée comme allergène (règlement UE 1169/2011).
- **Arômes** : l’origine n’est pas toujours écrite, mais le lait, l’œuf et le poisson doivent l’être (même règlement). D’où une précision plutôt qu’un blocage.
- **E471 et voisins** : graisses végétales ou animales, sans obligation de le préciser.
- **Vitamine D** : la D3 vient souvent de la lanoline (graisse de laine), y compris dans des céréales. Open Food Facts la classe « vegan », nous non. https://plantbasednews.org/?p=312497

## Mesures (24 décembre 2026)

| Produits français d’Open Food Facts | Avant | Après |
| --- | --- | --- |
| 470 produits ayant servi à régler les règles | 202 « à vérifier » (43 %) | 48 (10 %) |
| 275 autres produits | 101 (37 %) | 34 (12 %) au premier passage, 21 (8 %) après retouches |

## Textes affichés

`src/lib/label.ts` nettoie les noms avant affichage : guillemets perdus, codes HTML, pourcentages, phrases de l’emballage, autres alphabets.
Un nom illisible n’est jamais affiché, mais il compte : sans preuve du contraire, le produit reste « à vérifier ». Un ingrédient animal a toujours un nom visible.
Ce qui suit « peut contenir » ou « may contain » ne compte pas dans le verdict ; ce qui précède, si.
Mesure du 24 décembre 2026 sur 949 fiches : 113 avaient au moins un texte bizarre, il en reste 18, toutes avec un nom un peu long.

## Ingrédient que la base ne reconnaît pas

Un ingrédient inconnu ne passe que si tous ses mots sont dans `src/data/plantWords.ts`. « Jus de moules » ou « huile de foie de morue » ne passent donc plus grâce à « jus » ou « huile ».
Quand la base a découpé la liste dans une autre langue, on lit aussi l’étiquette française. Un ingrédient animal vu dans l’une des deux listes suffit pour dire non.
Sur les 949 fiches : « à vérifier » passe de 113 à 101, et une sauce au parmesan classée vegan à tort est corrigée.

## Produit sans liste d’ingrédients

Des œufs, du miel ou du lait n’ont souvent pas de liste. Leur rayon dans Open Food Facts, ou le début de leur nom pour les œufs et le miel, donne alors le verdict (`ANIMAL_AISLES`, `TITLES`). Les substituts végétaux en sont exclus.

## Texte selon l’ingrédient en cause

`src/lib/origins.ts` lit d’où vient chaque ingrédient animal (lait, œuf, abeilles, insectes…) et donne l’étiquette de la fiche. Si l’origine n’est pas sûre, l’étiquette reste « Origine animale ».
`src/lib/alternatives.ts` propose un produit d’après le rayon. Un conseil qui parle d’un ingrédient précis (`about`) n’est montré que si c’est bien lui, et lui seul, qui écarte le produit ; sinon le conseil nomme les vrais ingrédients.
